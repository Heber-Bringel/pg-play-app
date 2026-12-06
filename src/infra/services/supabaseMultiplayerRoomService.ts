import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';
import type {
  AdedonhaConfig,
  AdedonhaPack,
  AdedonhaPhase,
  AdedonhaPlayer,
  AdedonhaRoom,
  AdedonhaRoundDuration,
  AdedonhaSubmission,
  AdedonhaSubmissionStatus,
  AdedonhaTallyVerdict,
  AdedonhaTotalRounds,
  CidadeDormeActionKind,
  CidadeDormeConfig,
  CidadeDormeDetectiveVerdict,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  DesenhoConfig,
  DesenhoGuess,
  DesenhoPhase,
  DesenhoPlayer,
  DesenhoRoom,
  DesenhoTurnDuration,
} from '@/model/entities/multiplayerSession';
import { AuthError, ConflictError, DataSourceError, ValidationError } from '@/model/errors';
import type {
  IMultiplayerRoomService,
  StartDesenhoTurnInput,
  SubmitDesenhoGuessResult,
} from '@/model/services/iMultiplayerRoomService';
import type { IRealtimeChannelService } from '@/model/services/iRealtimeChannelService';

export type SupabaseServiceConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

type StoredRoomConfig = {
  columns?: string[];
  selectedPacks?: AdedonhaPack[];
  roundDurationSeconds?: AdedonhaRoundDuration;
  totalRounds?: AdedonhaTotalRounds;
  excludeHardLetters?: boolean;
  usedLetters?: string[];
  currentTallyColumnIndex?: number;
  stopTriggeredBy?: string | null;
  stopCountsByUserId?: Record<string, number>;
};

type DbRoomRow = {
  id: string;
  code: string;
  game_type: string;
  host_id: string;
  status: string;
  phase: string;
  version?: number;
  phase_ends_at?: string | null;
  config: StoredRoomConfig | null;
  current_round: number;
  current_letter: string | null;
};

type DbRoomPlayerRow = {
  id: string;
  room_id: string;
  user_id: string;
  nickname: string;
  is_host: boolean;
  is_alive?: boolean;
  is_ready?: boolean;
  has_voted?: boolean;
  score: number;
};

type DbCidadeDormeSecretRow = {
  room_id: string;
  user_id: string;
  secret_role: CidadeDormeRole;
  detective_verdict: CidadeDormeDetectiveVerdict | null;
};

type DbCidadeDormeActionRow = {
  id?: string;
  room_id: string;
  round_number: number;
  user_id: string;
  kind: CidadeDormeActionKind;
  target_id: string | null;
  created_at?: string;
};

type DbSubmissionRow = {
  id: string;
  room_id: string;
  round_number: number;
  user_id: string;
  column_name: string;
  answer_text: string;
  status: string;
  doubt_count: number;
  doubt_user_ids?: unknown;
  points: number;
};

type WebSessionStorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

type SupabaseAuthStorageAdapter = {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
};

// TODO (temporário): isolar sessão anônima por aba no Web usando sessionStorage
// para facilitar testes com múltiplos jogadores em abas do mesmo navegador.
// No mobile (Android/iOS), mantém AsyncStorage normalmente.
function resolveTemporaryAuthStorage(): SupabaseAuthStorageAdapter {
  const globalScope = globalThis as {
    sessionStorage?: WebSessionStorageLike;
  };
  const webSessionStorage = globalScope.sessionStorage;

  if (
    webSessionStorage &&
    typeof webSessionStorage.getItem === 'function' &&
    typeof webSessionStorage.setItem === 'function' &&
    typeof webSessionStorage.removeItem === 'function'
  ) {
    return {
      getItem: (key: string) => webSessionStorage.getItem(key),
      setItem: (key: string, value: string) => {
        webSessionStorage.setItem(key, value);
      },
      removeItem: (key: string) => {
        webSessionStorage.removeItem(key);
      },
    };
  }

  return AsyncStorage;
}

const DEFAULT_COLUMNS: string[] = [
  'Personagem Bíblico',
  'Livro da Bíblia',
  'Cidade, Monte ou Rio Bíblico',
];

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generatePinCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * ROOM_CODE_CHARS.length);
    code += ROOM_CODE_CHARS[idx];
  }
  return code;
}

type DesenhoCanvasDeltaPayload = {
  roomId: string;
  senderId: string;
  op: 'append' | 'undo' | 'clear';
  element?: DrawingElement;
  version?: number;
};

export class SupabaseMultiplayerRoomService implements IMultiplayerRoomService {
  private readonly delegateService?: IMultiplayerRoomService;
  private readonly supabaseUrl: string;
  private readonly supabaseAnonKey: string;
  private readonly realtimeClient?: IRealtimeChannelService;
  private client?: SupabaseClient;
  private activeRoomId: string | null = null;
  private cachedUserId: string | null = null;
  private activeChannels: Map<string, ReturnType<SupabaseClient['channel']>> =
    new Map();
  private adedonhaRoomCache: Map<string, AdedonhaRoom> = new Map();
  private cidadeDormeRoomCache: Map<string, CidadeDormeRoom> = new Map();
  private desenhoRoomCache: Map<string, DesenhoRoom> = new Map();

  constructor(
    config: SupabaseServiceConfig = {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    },
    delegateService?: IMultiplayerRoomService,
    customClient?: SupabaseClient,
    realtimeClient?: IRealtimeChannelService
  ) {
    this.supabaseUrl = config.supabaseUrl.trim();
    this.supabaseAnonKey = config.supabaseAnonKey.trim();
    this.delegateService = delegateService;
    this.client = customClient;
    this.realtimeClient = realtimeClient;
  }

  private ensureCredentials(): void {
    if (!this.supabaseUrl || !this.supabaseAnonKey) {
      throw new AuthError(
        'O modo multiplayer online não está disponível no momento. Tente novamente ou jogue em prática local.',
        { code: 'AUTH' }
      );
    }
  }

  private getClient(): SupabaseClient {
    this.ensureCredentials();
    if (!this.client) {
      this.client = createClient(this.supabaseUrl, this.supabaseAnonKey, {
        auth: {
          storage: resolveTemporaryAuthStorage(),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      });
    }
    return this.client;
  }

  private async ensureAuthenticatedUserId(): Promise<string> {
    if (this.cachedUserId) {
      return this.cachedUserId;
    }

    const client = this.getClient();
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();
    if (sessionError) {
      throw new AuthError(
        'Não foi possível conectar ao modo online. Verifique sua internet e tente novamente.',
        { code: 'AUTH', cause: sessionError }
      );
    }
    if (sessionData.session?.user?.id) {
      const userId = sessionData.session.user.id;
      this.cachedUserId = userId;
      return userId;
    }

    const { data: anonData, error: anonError } =
      await client.auth.signInAnonymously();
    if (anonError || !anonData.user?.id) {
      throw new AuthError(
        'Não foi possível iniciar sua participação online. Verifique sua conexão e tente novamente.',
        { code: 'AUTH', cause: anonError }
      );
    }

    const userId = anonData.user.id;
    this.cachedUserId = userId;
    return userId;
  }

  private async rotateAnonymousUserId(): Promise<string> {
    const client = this.getClient();
    const { data: anonData, error: anonError } =
      await client.auth.signInAnonymously();
    if (anonError || !anonData.user?.id) {
      throw new AuthError(
        'Não foi possível conectar este participante à sala. Tente novamente.',
        { code: 'AUTH', cause: anonError }
      );
    }
    this.cachedUserId = anonData.user.id;
    return this.cachedUserId;
  }

  private wrapError(err: unknown, fallbackMessage: string): never {
    if (
      err instanceof AuthError ||
      err instanceof ConflictError ||
      err instanceof DataSourceError ||
      err instanceof ValidationError
    ) {
      throw err;
    }
    if (err instanceof Error && err.message.trim()) {
      throw new DataSourceError(err.message);
    }
    throw new DataSourceError(fallbackMessage);
  }

  private mapToDomainRoom(
    row: DbRoomRow,
    playerRows: DbRoomPlayerRow[],
    submissionRows: DbSubmissionRow[]
  ): AdedonhaRoom {
    const rawConfig = row.config ?? {};
    const nicknameByUserId = new Map<string, string>();
    for (const p of playerRows) {
      nicknameByUserId.set(p.user_id, p.nickname);
    }

    const submissions: AdedonhaSubmission[] = submissionRows.map((sub) => ({
      id: sub.id,
      roomId: sub.room_id,
      roundNumber: sub.round_number,
      playerId: sub.user_id,
      playerNickname: nicknameByUserId.get(sub.user_id) ?? 'Jogador',
      columnName: sub.column_name,
      answerText: sub.answer_text,
      status: sub.status as AdedonhaSubmissionStatus,
      doubtCount: sub.doubt_count,
      doubtPlayerIds: Array.isArray(sub.doubt_user_ids)
        ? sub.doubt_user_ids.filter((id): id is string => typeof id === 'string')
        : [],
      points: sub.points,
    }));

    const stopCounts = rawConfig.stopCountsByUserId ?? {};
    const players: AdedonhaPlayer[] = playerRows.map((p) => {
      const playerSubs = submissions.filter((s) => s.playerId === p.user_id);
      const uniqueAnswersCount = playerSubs.filter(
        (s) => s.status === 'unique'
      ).length;
      return {
        id: p.user_id,
        nickname: p.nickname,
        isHost: p.is_host,
        score: p.score,
        stopCount: stopCounts[p.user_id] ?? 0,
        uniqueAnswersCount,
      };
    });

    const trimmedLetter = row.current_letter ? row.current_letter.trim() : null;

    return {
      id: row.id,
      code: row.code,
      gameType: 'adedonha',
      hostId: row.host_id,
      phase: (row.phase || 'lobby') as AdedonhaPhase,
      version: row.version ?? 0,
      phaseEndsAt: row.phase_ends_at ?? null,
      config: {
        columns: rawConfig.columns ?? [...DEFAULT_COLUMNS],
        selectedPacks:
          rawConfig.selectedPacks && rawConfig.selectedPacks.length > 0
            ? rawConfig.selectedPacks
            : ['Bíblico'],
        roundDurationSeconds: rawConfig.roundDurationSeconds ?? 90,
        totalRounds: rawConfig.totalRounds ?? 5,
        excludeHardLetters: rawConfig.excludeHardLetters ?? true,
      },
      currentRound: row.current_round,
      currentLetter: trimmedLetter && trimmedLetter.length > 0 ? trimmedLetter : null,
      usedLetters: rawConfig.usedLetters ?? [],
      currentTallyColumnIndex: rawConfig.currentTallyColumnIndex ?? 0,
      stopTriggeredBy: rawConfig.stopTriggeredBy ?? null,
      players,
      submissions,
    };
  }

  private async fetchRawRoomState(roomId: string): Promise<{
    roomRow: DbRoomRow;
    playerRows: DbRoomPlayerRow[];
    submissionRows: DbSubmissionRow[];
  }> {
    const client = this.getClient();

    const [
      { data: roomData, error: roomError },
      { data: playersData, error: playersError },
      { data: submissionsData, error: submissionsError },
    ] = await Promise.all([
      client
        .from('rooms')
        .select(
          'id, code, game_type, host_id, status, phase, version, phase_ends_at, config, current_round, current_letter'
        )
        .eq('id', roomId)
        .single(),
      client
        .from('room_players')
        .select('id, room_id, user_id, nickname, is_host, score')
        .eq('room_id', roomId),
      client
        .from('adedonha_submissions')
        .select(
          'id, room_id, round_number, user_id, column_name, answer_text, status, doubt_count, doubt_user_ids, points'
        )
        .eq('room_id', roomId),
    ]);

    if (roomError || !roomData) {
      throw new DataSourceError(
        'Sala não encontrada. Confira o código com quem criou a partida.',
        { code: 'NOT_FOUND', cause: roomError }
      );
    }

    if (playersError) {
      throw new DataSourceError('Erro ao carregar jogadores da sala.');
    }

    let resolvedSubmissions: DbSubmissionRow[] = (submissionsData ??
      []) as DbSubmissionRow[];
    if (submissionsError) {
      const msg = submissionsError.message ?? '';
      if (submissionsError.code === '42703' || msg.includes('doubt_user_ids')) {
        const fallback = await client
          .from('adedonha_submissions')
          .select(
            'id, room_id, round_number, user_id, column_name, answer_text, status, doubt_count, points'
          )
          .eq('room_id', roomId);
        if (fallback.error) {
          throw new DataSourceError('Erro ao carregar respostas da rodada.');
        }
        resolvedSubmissions = (fallback.data ?? []) as DbSubmissionRow[];
      } else {
        throw new DataSourceError('Erro ao carregar respostas da rodada.');
      }
    }

    return {
      roomRow: roomData as DbRoomRow,
      playerRows: (playersData ?? []) as DbRoomPlayerRow[],
      submissionRows: resolvedSubmissions,
    };
  }

  private isMissingRpcError(
    error: { code?: string; message?: string } | null | undefined
  ): boolean {
    if (!error) return false;
    const code = error.code ?? '';
    const msg = error.message ?? '';
    return (
      code === '42883' ||
      code === 'PGRST202' ||
      msg.includes('Could not find the function') ||
      msg.includes('does not exist')
    );
  }

  private parseAdedonhaSnapshotPayload(payload: unknown): AdedonhaRoom | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }
    const raw = payload as {
      room?: DbRoomRow | null;
      players?: DbRoomPlayerRow[] | null;
      submissions?: DbSubmissionRow[] | null;
    };
    if (!raw.room || typeof raw.room.id !== 'string') {
      return null;
    }
    const mapped = this.mapToDomainRoom(
      raw.room,
      Array.isArray(raw.players) ? raw.players : [],
      Array.isArray(raw.submissions) ? raw.submissions : []
    );
    this.adedonhaRoomCache.set(mapped.id, mapped);
    return mapped;
  }

  private broadcastAdedonhaUpdate(
    roomId: string,
    version: number,
    phase: AdedonhaPhase
  ): void {
    this.realtimeClient?.publishRoomUpdated(
      roomId,
      'adedonha',
      this.cachedUserId ?? undefined,
      { event: 'room_updated', payload: { roomId, version, phase } }
    );
    try {
      const channel = this.activeChannels.get(`adedonha-room-${roomId}`) as
        | {
            send?: (payload: {
              type: 'broadcast';
              event: string;
              payload: Record<string, unknown>;
            }) => unknown;
          }
        | undefined;
      if (channel && typeof channel.send === 'function') {
        void channel.send({
          type: 'broadcast',
          event: 'room_updated',
          payload: { roomId, version, phase },
        });
      }
    } catch {
      // Falha transitória no broadcast não bloqueia a persistência via Postgres Changes.
    }
  }

  private async tryAdedonhaSnapshotRpc(
    fnName: string,
    params: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<AdedonhaRoom | null> {
    const client = this.getClient();
    if (typeof client.rpc !== 'function') {
      return null;
    }
    const { data, error } = await client.rpc(fnName, params);
    if (error) {
      if (this.isMissingRpcError(error)) {
        return null;
      }
      if (error.code === 'P0001') {
        const cleanMsg = (error.message ?? '').replace(
          /^(CONFLICT_PHASE|VALIDATION_[A-Z_]+):\s*/,
          ''
        );
        if (error.message?.includes('CONFLICT_PHASE')) {
          throw new ConflictError(cleanMsg || fallbackMessage, { cause: error });
        }
        throw new ValidationError(cleanMsg || fallbackMessage, { cause: error });
      }
      throw new DataSourceError(fallbackMessage, { cause: error });
    }
    return this.parseAdedonhaSnapshotPayload(data);
  }

  private async loadRoomSnapshot(roomId: string): Promise<AdedonhaRoom> {
    const rpcRoom = await this.tryAdedonhaSnapshotRpc(
      'adedonha_get_snapshot',
      { p_room_id: roomId },
      'Sala não encontrada. Confira o código com quem criou a partida.'
    );
    if (rpcRoom) {
      return rpcRoom;
    }

    const { roomRow, playerRows, submissionRows } =
      await this.fetchRawRoomState(roomId);
    const mapped = this.mapToDomainRoom(roomRow, playerRows, submissionRows);
    this.adedonhaRoomCache.set(mapped.id, mapped);
    return mapped;
  }

  private async recalculateAndPersistScores(roomId: string): Promise<void> {
    const client = this.getClient();
    const { playerRows, submissionRows } = await this.fetchRawRoomState(roomId);

    const results = await Promise.all(
      playerRows.map((player) => {
        const totalScore = submissionRows
          .filter((s) => s.user_id === player.user_id)
          .reduce((acc, s) => acc + s.points, 0);

        return client
          .from('room_players')
          .update({ score: totalScore })
          .eq('room_id', roomId)
          .eq('user_id', player.user_id);
      })
    );

    if (results.some((res) => Boolean(res.error))) {
      throw new DataSourceError('Falha ao atualizar pontuação dos jogadores.');
    }
  }

  async getLocalPlayerId(roomId?: string): Promise<string | null> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.getLocalPlayerId(roomId);
    }
    try {
      return await this.ensureAuthenticatedUserId();
    } catch {
      return null;
    }
  }

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void
  ): () => void {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.subscribeToRoom(roomId, onRoomUpdated);
    }

    const client = this.getClient();
    const channelName = `adedonha-room-${roomId}`;
    const previousChannel = this.activeChannels.get(channelName);
    if (previousChannel) {
      this.activeChannels.delete(channelName);
      void client.removeChannel(previousChannel);
    }

    let latestSeq = 0;
    let lastRefreshAt = 0;
    let trailingTimer: ReturnType<typeof setTimeout> | null = null;
    const COALESCE_WINDOW_MS = 150;

    const executeRefresh = () => {
      lastRefreshAt = Date.now();
      const seq = ++latestSeq;
      void this.loadRoomSnapshot(roomId)
        .then((snapshot) => {
          if (seq === latestSeq) {
            onRoomUpdated(snapshot);
          }
        })
        .catch(() => {
          // Atualizações em segundo plano ignoram falhas transitórias de rede.
        });
    };

    const refresh = () => {
      const elapsed = Date.now() - lastRefreshAt;
      if (elapsed >= COALESCE_WINDOW_MS) {
        if (trailingTimer !== null) {
          clearTimeout(trailingTimer);
          trailingTimer = null;
        }
        executeRefresh();
        return;
      }
      if (trailingTimer === null) {
        trailingTimer = setTimeout(() => {
          trailingTimer = null;
          executeRefresh();
        }, COALESCE_WINDOW_MS - elapsed);
      }
    };

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        refresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${roomId}`,
        },
        refresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'adedonha_submissions',
          filter: `room_id=eq.${roomId}`,
        },
        refresh
      )
      .on(
        'broadcast',
        { event: 'room_updated' },
        (message?: { payload?: { version?: number } }) => {
          const incomingVersion = message?.payload?.version;
          const cached = this.adedonhaRoomCache.get(roomId);
          if (
            typeof incomingVersion === 'number' &&
            cached &&
            incomingVersion <= cached.version
          ) {
            return;
          }
          refresh();
        }
      )
      .subscribe();

    this.activeChannels.set(channelName, channel);

    const cloudflareUnsubscribe = this.realtimeClient?.isSupported()
      ? this.realtimeClient.subscribeRoom(
          roomId,
          'adedonha',
          this.cachedUserId ?? 'anon',
          (event) => {
            const payload = event.payload as
              | { version?: number }
              | undefined;
            const incomingVersion = payload?.version;
            const cached = this.adedonhaRoomCache.get(roomId);
            if (
              typeof incomingVersion === 'number' &&
              cached &&
              incomingVersion <= cached.version
            ) {
              return;
            }
            refresh();
          }
        )
      : undefined;

    return () => {
      cloudflareUnsubscribe?.();
      if (trailingTimer !== null) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
      if (this.activeChannels.get(channelName) === channel) {
        this.activeChannels.delete(channelName);
      }
      void client.removeChannel(channel);
    };
  }

  async getAdedonhaRoom(roomId?: string): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.getAdedonhaRoom(roomId);
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
        );
      }
    }

    const targetId = roomId ?? this.activeRoomId;
    if (!targetId) {
      throw new DataSourceError(
        'Nenhuma sala ativa selecionada. Crie uma sala ou informe o código PIN.'
      );
    }

    try {
      await this.ensureAuthenticatedUserId();
      this.activeRoomId = targetId;
      return await this.loadRoomSnapshot(targetId);
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async createAdedonhaRoom(
    hostNickname: string,
    initialColumns: string[] = DEFAULT_COLUMNS
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.createAdedonhaRoom(
          hostNickname,
          initialColumns
        );
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
        );
      }
    }

    try {
      const client = this.getClient();
      const userId = await this.ensureAuthenticatedUserId();
      const code = generatePinCode();
      const storedConfig: StoredRoomConfig = {
        columns: [...initialColumns],
        selectedPacks: ['Bíblico'],
        roundDurationSeconds: 90,
        totalRounds: 5,
        excludeHardLetters: true,
        usedLetters: [],
        currentTallyColumnIndex: 0,
        stopTriggeredBy: null,
        stopCountsByUserId: {},
      };

      const { data: createdRoom, error: roomError } = await client
        .from('rooms')
        .insert({
          code,
          game_type: 'adedonha',
          host_id: userId,
          status: 'lobby',
          phase: 'lobby',
          config: storedConfig,
          current_round: 1,
          current_letter: null,
        })
        .select('id')
        .single();

      if (roomError || !createdRoom) {
        throw new DataSourceError(
          'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.',
          { cause: roomError }
        );
      }

      const roomId = (createdRoom as { id: string }).id;
      const { error: playerError } = await client.from('room_players').insert({
        room_id: roomId,
        user_id: userId,
        nickname: hostNickname.trim(),
        is_host: true,
        is_ready: true,
        score: 0,
      });

      if (playerError) {
        throw new DataSourceError(
          'Sala criada, mas não foi possível registrar o Moderador. Tente novamente.',
          { cause: playerError }
        );
      }

      this.activeRoomId = roomId;
      return await this.loadRoomSnapshot(roomId);
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async joinAdedonhaRoom(code: string, nickname: string): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.joinAdedonhaRoom(code, nickname);
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível entrar na sala agora. Confira o código e tente novamente.'
        );
      }
    }

    try {
      const client = this.getClient();
      let userId = await this.ensureAuthenticatedUserId();
      const normalizedCode = code.trim().toUpperCase();

      const { data: roomData, error: roomError } = await client
        .from('rooms')
        .select('id, host_id, phase')
        .eq('code', normalizedCode)
        .eq('game_type', 'adedonha')
        .single();

      if (roomError || !roomData) {
        throw new DataSourceError(
          'Código de sala não encontrado. Confira o PIN com o Moderador.'
        );
      }

      const targetRoom = roomData as { id: string; host_id: string; phase: string };
      const cleanNickname = nickname.trim();

      const { data: existingPlayersData, error: existingPlayersError } =
        await client
          .from('room_players')
          .select('id, room_id, user_id, nickname, is_host, score')
          .eq('room_id', targetRoom.id);

      if (existingPlayersError) {
        throw new DataSourceError('Erro ao verificar participantes da sala.');
      }

      const existingPlayers = (existingPlayersData ?? []) as DbRoomPlayerRow[];
      let sameUserRow = existingPlayers.find((p) => p.user_id === userId);
      const duplicateNickRow = existingPlayers.find(
        (p) =>
          p.user_id !== userId &&
          p.nickname.trim().toLowerCase() === cleanNickname.toLowerCase()
      );

      if (duplicateNickRow) {
        throw new ValidationError(
          'Já existe um participante com este apelido na sala. Escolha outro nome.'
        );
      }

      if (
        sameUserRow &&
        sameUserRow.nickname.trim().toLowerCase() !==
          cleanNickname.toLowerCase()
      ) {
        // Aba duplicada no navegador Web herda sessionStorage do líder/outro jogador;
        // cria novo usuário anônimo sem invalidar a sessão original.
        userId = await this.rotateAnonymousUserId();
        sameUserRow = undefined;
      }

      if (sameUserRow) {
        if (
          sameUserRow.nickname.trim().toLowerCase() !==
          cleanNickname.toLowerCase()
        ) {
          const { error: updateError } = await client
            .from('room_players')
            .update({ nickname: cleanNickname })
            .eq('room_id', targetRoom.id)
            .eq('user_id', userId);

          if (updateError) {
            throw new DataSourceError(
              'Não foi possível atualizar seu apelido na sala.'
            );
          }
        }
      } else {
        if (targetRoom.phase !== 'lobby') {
          throw new ValidationError(
            'A partida já começou. Novos jogadores só podem entrar na Sala de Espera.'
          );
        }
        const { error: insertError } = await client.from('room_players').insert({
          room_id: targetRoom.id,
          user_id: userId,
          nickname: cleanNickname,
          is_host: targetRoom.host_id === userId,
          is_ready: true,
          score: 0,
        });

        if (insertError) {
          throw new DataSourceError(
            'Não foi possível entrar na sala agora. Tente novamente.'
          );
        }
      }

      this.activeRoomId = targetRoom.id;
      return await this.loadRoomSnapshot(targetRoom.id);
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível entrar na sala agora. Confira o código e tente novamente.'
      );
    }
  }

  async leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.leaveAdedonhaRoom(roomId, playerId);
    }

    if (this.activeRoomId === roomId) {
      this.activeRoomId = null;
    }
    this.adedonhaRoomCache.delete(roomId);

    try {
      const client = this.getClient();
      const { data: roomData } = await client
        .from('rooms')
        .select('id, host_id, phase')
        .eq('id', roomId)
        .single();

      const row = roomData as
        | { id: string; host_id: string; phase: string }
        | null;
      if (row && row.phase === 'lobby' && row.host_id !== playerId) {
        await client
          .from('room_players')
          .delete()
          .eq('room_id', roomId)
          .eq('user_id', playerId);
      }
    } catch {
      // Saída em best-effort: não bloqueia o retorno do jogador ao Hub.
    }
  }

  async removeAdedonhaPlayer(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.removeAdedonhaPlayer(roomId, playerId);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_remove_player',
        { p_room_id: roomId, p_player_id: playerId },
        'Não foi possível remover participante da sala.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      if (roomRow.host_id === playerId) {
        throw new ValidationError(
          'O Moderador não pode ser removido da sala.'
        );
      }
      const { error } = await client
        .from('room_players')
        .delete()
        .eq('room_id', roomId)
        .eq('user_id', playerId);

      if (error) {
        throw new DataSourceError('Falha ao remover participante da sala.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao remover participante da sala.');
    }
  }

  async updateAdedonhaColumns(
    roomId: string,
    columns: string[]
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.updateAdedonhaColumns(roomId, columns);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_update_config',
        { p_room_id: roomId, p_columns: columns },
        'Falha ao atualizar colunas da sala.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const nextConfig: StoredRoomConfig = {
        ...(roomRow.config ?? {}),
        columns: [...columns],
      };

      const { error } = await client
        .from('rooms')
        .update({ config: nextConfig })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao atualizar colunas da sala.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao atualizar colunas da sala.');
    }
  }

  async updateAdedonhaConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.updateAdedonhaConfig(roomId, partialConfig);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_update_config',
        { p_room_id: roomId, p_partial_config: partialConfig },
        'Falha ao atualizar configurações da sala.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const nextConfig: StoredRoomConfig = {
        ...(roomRow.config ?? {}),
        ...partialConfig,
      };

      const { error } = await client
        .from('rooms')
        .update({ config: nextConfig })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao atualizar configurações da sala.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao atualizar configurações da sala.');
    }
  }

  async spinAlphabetRoulette(
    roomId: string,
    drawnLetter: string
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.spinAlphabetRoulette(roomId, drawnLetter);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_spin_and_open',
        { p_room_id: roomId, p_letter: drawnLetter },
        'Falha ao registrar letra sorteada.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const upper = drawnLetter.trim().toUpperCase();
      const prevConfig = roomRow.config ?? {};
      const prevUsed = prevConfig.usedLetters ?? [];
      const updatedUsed = prevUsed.includes(upper)
        ? [...prevUsed]
        : [...prevUsed, upper];

      const nextConfig: StoredRoomConfig = {
        ...prevConfig,
        usedLetters: updatedUsed,
        currentTallyColumnIndex: 0,
        stopTriggeredBy: null,
      };

      const { error } = await client
        .from('rooms')
        .update({
          phase: 'roulette',
          status: 'playing',
          current_letter: upper,
          config: nextConfig,
        })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao registrar letra sorteada.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao registrar letra sorteada.');
    }
  }

  async openRoundFilling(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.openRoundFilling(roomId, expectedPhase);
    }

    try {
      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const duration = roomRow.config?.roundDurationSeconds ?? 90;
      const phaseEndsAt = new Date(Date.now() + duration * 1000).toISOString();

      let query = client
        .from('rooms')
        .update({ phase: 'filling', status: 'playing', phase_ends_at: phaseEndsAt })
        .eq('id', roomId);
      if (expectedPhase) {
        query = query.eq('phase', expectedPhase);
      }
      const { error } = await query;

      if (error) {
        throw new DataSourceError('Falha ao iniciar preenchimento da rodada.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao iniciar preenchimento da rodada.');
    }
  }

  async submitPlayerAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.submitPlayerAnswers(
        roomId,
        playerId,
        answers
      );
    }

    try {
      const client = this.getClient();
      if (typeof client.rpc === 'function') {
        const { error: rpcError } = await client.rpc(
          'adedonha_submit_answers',
          { p_room_id: roomId, p_answers: answers }
        );
        if (!rpcError) {
          const snapshot = await this.loadRoomSnapshot(roomId);
          this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
          return snapshot;
        }
        if (!this.isMissingRpcError(rpcError)) {
          if (rpcError.code === 'P0001') {
            throw new ConflictError(
              rpcError.message || 'Envio de respostas encerrado para esta rodada.',
              { cause: rpcError }
            );
          }
          throw new DataSourceError(
            'Não foi possível enviar suas respostas. Verifique sua conexão e tente novamente.',
            { cause: rpcError }
          );
        }
      }

      const { roomRow } = await this.fetchRawRoomState(roomId);
      const columns = roomRow.config?.columns ?? [...DEFAULT_COLUMNS];

      const { error: deleteError } = await client
        .from('adedonha_submissions')
        .delete()
        .eq('room_id', roomId)
        .eq('round_number', roomRow.current_round)
        .eq('user_id', playerId);

      if (deleteError) {
        throw new DataSourceError('Falha ao limpar respostas anteriores.');
      }

      const rowsToInsert = columns.map((columnName) => ({
        room_id: roomId,
        round_number: roomRow.current_round,
        user_id: playerId,
        column_name: columnName,
        answer_text: (answers[columnName] ?? '').trim(),
        status: 'pending',
        doubt_count: 0,
        points: 0,
      }));

      if (rowsToInsert.length > 0) {
        const { error: insertError } = await client
          .from('adedonha_submissions')
          .insert(rowsToInsert);

        if (insertError) {
          throw new DataSourceError('Falha ao enviar respostas da rodada.');
        }
      }

      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao enviar respostas da rodada.');
    }
  }

  async triggerAdedonhaStop(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.triggerAdedonhaStop(roomId, playerId);
    }

    try {
      const client = this.getClient();
      if (typeof client.rpc === 'function') {
        const { data: rpcData, error: rpcError } = await client.rpc(
          'adedonha_trigger_stop',
          { p_room_id: roomId }
        );
        if (!rpcError && rpcData) {
          const snapshot = await this.loadRoomSnapshot(roomId);
          this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
          return snapshot;
        }
        if (rpcError && !this.isMissingRpcError(rpcError)) {
          if (rpcError.code === 'P0001') {
            throw new ConflictError(
              rpcError.message || 'Outro jogador já encerrou esta rodada.',
              { cause: rpcError }
            );
          }
          throw new DataSourceError(
            'Não foi possível encerrar a rodada agora. Tente novamente.',
            { cause: rpcError }
          );
        }
      }

      const { roomRow, playerRows } = await this.fetchRawRoomState(roomId);
      const player = playerRows.find((p) => p.user_id === playerId);
      if (!player) {
        throw new DataSourceError(
          'Jogador não encontrado para acionar ADEDONHA.'
        );
      }

      const prevConfig = roomRow.config ?? {};
      const prevCounts = prevConfig.stopCountsByUserId ?? {};
      const nextConfig: StoredRoomConfig = {
        ...prevConfig,
        stopTriggeredBy: player.nickname,
        stopCountsByUserId: {
          ...prevCounts,
          [playerId]: (prevCounts[playerId] ?? 0) + 1,
        },
      };

      const { error } = await client
        .from('rooms')
        .update({ phase: 'stop_countdown', config: nextConfig })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao registrar pedido de ADEDONHA.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao registrar pedido de ADEDONHA.');
    }
  }

  async startTallyPhase(
    roomId: string,
    classifiedSubmissions: AdedonhaSubmission[],
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.startTallyPhase(
        roomId,
        classifiedSubmissions,
        expectedPhase
      );
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_start_tally',
        {
          p_room_id: roomId,
          p_classified: classifiedSubmissions.map((s) => ({
            id: s.id,
            status: s.status,
            points: s.points,
          })),
        },
        'Falha ao iniciar fase de apuração.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);

      const roundClassified = classifiedSubmissions.filter(
        (sub) => sub.roundNumber === roomRow.current_round
      );
      if (roundClassified.length > 0) {
        const results = await Promise.all(
          roundClassified.map((sub) =>
            client
              .from('adedonha_submissions')
              .update({ status: sub.status, points: sub.points })
              .eq('id', sub.id)
          )
        );
        if (results.some((res) => Boolean(res.error))) {
          throw new DataSourceError(
            'Falha ao salvar pré-classificação da rodada.'
          );
        }
      }

      await this.recalculateAndPersistScores(roomId);

      const nextConfig: StoredRoomConfig = {
        ...(roomRow.config ?? {}),
        currentTallyColumnIndex: 0,
      };

      const { error: roomError } = await client
        .from('rooms')
        .update({ phase: 'tally', config: nextConfig })
        .eq('id', roomId);

      if (roomError) {
        throw new DataSourceError('Falha ao iniciar fase de apuração.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao iniciar fase de apuração.');
    }
  }

  async raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.raiseDoubt(roomId, submissionId, playerId);
    }

    try {
      const client = this.getClient();
      if (typeof client.rpc === 'function') {
        const { error: rpcError } = await client.rpc('adedonha_raise_doubt', {
          p_room_id: roomId,
          p_submission_id: submissionId,
        });
        if (!rpcError) {
          const snapshot = await this.loadRoomSnapshot(roomId);
          this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
          return snapshot;
        }
        if (!this.isMissingRpcError(rpcError)) {
          if (rpcError.code === 'P0001') {
            if (rpcError.message.startsWith('VALIDATION_')) {
              throw new ValidationError(
                rpcError.message.replace(/^VALIDATION_[A-Z_]+:\s*/, '')
              );
            }
            throw new ConflictError(
              rpcError.message || 'Não foi possível levantar dúvida nesta resposta.',
              { cause: rpcError }
            );
          }
          throw new DataSourceError(
            'Não foi possível registrar a dúvida agora. Tente novamente.',
            { cause: rpcError }
          );
        }
      }

      const { submissionRows } = await this.fetchRawRoomState(roomId);
      const target = submissionRows.find((s) => s.id === submissionId);
      if (!target) {
        throw new DataSourceError(
          'Resposta não encontrada para levantar dúvida.'
        );
      }
      if (target.user_id === playerId) {
        throw new ValidationError(
          'Você não pode levantar dúvida sobre a própria resposta.'
        );
      }
      const existingDoubters = Array.isArray(target.doubt_user_ids)
        ? target.doubt_user_ids.filter((id): id is string => typeof id === 'string')
        : [];
      if (existingDoubters.includes(playerId)) {
        throw new ValidationError(
          'Você já levantou dúvida sobre esta resposta.'
        );
      }

      const { error } = await client
        .from('adedonha_submissions')
        .update({
          doubt_count: target.doubt_count + 1,
          doubt_user_ids: [...existingDoubters, playerId],
        })
        .eq('id', submissionId);

      if (error) {
        const msg = error.message ?? '';
        if (error.code === '42703' || msg.includes('doubt_user_ids')) {
          const { error: fallbackError } = await client
            .from('adedonha_submissions')
            .update({ doubt_count: target.doubt_count + 1 })
            .eq('id', submissionId);
          if (fallbackError) {
            throw new DataSourceError('Falha ao registrar dúvida na resposta.');
          }
        } else {
          throw new DataSourceError('Falha ao registrar dúvida na resposta.');
        }
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao registrar dúvida na resposta.');
    }
  }

  async judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    points: number
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.judgeSubmission(
        roomId,
        submissionId,
        verdict,
        points
      );
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_judge_submission',
        {
          p_room_id: roomId,
          p_submission_id: submissionId,
          p_status: verdict,
          p_points: points,
        },
        'Falha ao registrar veredito do Moderador.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { error } = await client
        .from('adedonha_submissions')
        .update({ status: verdict, points })
        .eq('id', submissionId);

      if (error) {
        throw new DataSourceError('Falha ao registrar veredito do Moderador.');
      }

      await this.recalculateAndPersistScores(roomId);
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao registrar veredito do Moderador.');
    }
  }

  async advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.advanceTallyColumn(roomId);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_advance_tally',
        { p_room_id: roomId },
        'Falha ao avançar para a próxima coluna.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const prevConfig = roomRow.config ?? {};
      const columns = prevConfig.columns ?? [...DEFAULT_COLUMNS];
      const currentIndex = prevConfig.currentTallyColumnIndex ?? 0;
      const nextIndex = currentIndex + 1;

      if (nextIndex < columns.length) {
        const nextConfig: StoredRoomConfig = {
          ...prevConfig,
          currentTallyColumnIndex: nextIndex,
        };
        const { error } = await client
          .from('rooms')
          .update({ config: nextConfig })
          .eq('id', roomId);

        if (error) {
          throw new DataSourceError('Falha ao avançar para a próxima coluna.');
        }
        const snapshot = await this.loadRoomSnapshot(roomId);
        this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
        return snapshot;
      }

      const totalRounds = prevConfig.totalRounds ?? 5;
      const isLastRound = roomRow.current_round >= totalRounds;
      const { error } = await client
        .from('rooms')
        .update({
          phase: isLastRound ? 'finished' : 'round_summary',
          status: isLastRound ? 'finished' : 'playing',
        })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao encerrar apuração da rodada.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao avançar para a próxima coluna.');
    }
  }

  async advanceToNextRound(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.advanceToNextRound(roomId, expectedPhase);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_advance_round',
        { p_room_id: roomId },
        'Falha ao iniciar próxima rodada.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const prevConfig = roomRow.config ?? {};
      const totalRounds = prevConfig.totalRounds ?? 5;

      if (roomRow.current_round >= totalRounds) {
        const { error } = await client
          .from('rooms')
          .update({ phase: 'finished', status: 'finished' })
          .eq('id', roomId);

        if (error) {
          throw new DataSourceError('Falha ao finalizar partida.');
        }
        const snapshot = await this.loadRoomSnapshot(roomId);
        this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
        return snapshot;
      }

      const nextConfig: StoredRoomConfig = {
        ...prevConfig,
        currentTallyColumnIndex: 0,
        stopTriggeredBy: null,
      };

      const { error } = await client
        .from('rooms')
        .update({
          phase: 'lobby',
          status: 'lobby',
          current_round: roomRow.current_round + 1,
          current_letter: null,
          config: nextConfig,
        })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao iniciar próxima rodada.');
      }
      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao iniciar próxima rodada.');
    }
  }

  async restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.restartAdedonhaMatch(roomId);
    }

    try {
      const rpcRoom = await this.tryAdedonhaSnapshotRpc(
        'adedonha_restart_match',
        { p_room_id: roomId },
        'Falha ao reiniciar partida da Adedonha.'
      );
      if (rpcRoom) {
        this.broadcastAdedonhaUpdate(roomId, rpcRoom.version, rpcRoom.phase);
        return rpcRoom;
      }

      const client = this.getClient();
      const { roomRow, playerRows } = await this.fetchRawRoomState(roomId);

      const { error: deleteError } = await client
        .from('adedonha_submissions')
        .delete()
        .eq('room_id', roomId);
      if (deleteError) {
        throw new DataSourceError('Falha ao limpar respostas anteriores.');
      }

      if (playerRows.length > 0) {
        const resetResults = await Promise.all(
          playerRows.map((p) =>
            client
              .from('room_players')
              .update({ score: 0 })
              .eq('room_id', roomId)
              .eq('user_id', p.user_id)
          )
        );
        if (resetResults.some((res) => Boolean(res.error))) {
          throw new DataSourceError('Falha ao zerar pontuações dos jogadores.');
        }
      }

      const nextConfig: StoredRoomConfig = {
        ...(roomRow.config ?? {}),
        usedLetters: [],
        currentTallyColumnIndex: 0,
        stopTriggeredBy: null,
        stopCountsByUserId: {},
      };

      const { error } = await client
        .from('rooms')
        .update({
          phase: 'lobby',
          status: 'lobby',
          current_round: 1,
          current_letter: null,
          phase_ends_at: null,
          config: nextConfig,
        })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError('Falha ao reiniciar partida.');
      }

      const snapshot = await this.loadRoomSnapshot(roomId);
      this.broadcastAdedonhaUpdate(roomId, snapshot.version, snapshot.phase);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Falha ao reiniciar partida.');
    }
  }

  private mapRowToCidadeDormeRoom(
    row: {
      id: string;
      code: string;
      host_id: string;
      phase: string;
      version?: number;
      current_round: number;
      phase_ends_at?: string | null;
      narrator_caption?: string | null;
      config: Record<string, unknown> | null;
    },
    playerRows: DbRoomPlayerRow[] = [],
    secretRows: DbCidadeDormeSecretRow[] = [],
    actionRows: DbCidadeDormeActionRow[] = [],
    viewerId: string | null = null,
    allyAssassinIdsFromRpc: string[] = []
  ): CidadeDormeRoom {
    const raw = (row.config ?? {}) as Partial<CidadeDormeRoom> & {
      config?: CidadeDormeConfig;
      removedPlayerIds?: unknown;
    };
    const removedPlayerIdSet = new Set(
      Array.isArray(raw.removedPlayerIds)
        ? raw.removedPlayerIds.filter(
            (id): id is string => typeof id === 'string'
          )
        : []
    );
    const activePlayerRows = playerRows.filter(
      (pRow) => !removedPlayerIdSet.has(pRow.user_id)
    );
    const defaultCfg: CidadeDormeConfig = {
      narratorVoice: 'masculina',
      assassinCount: 1,
      dayDebateSeconds: 120,
      nightTurnSeconds: 15,
      revealRoleOnDeath: true,
    };

    const resolvedConfig: CidadeDormeConfig = {
      ...defaultCfg,
      ...(raw.config ?? {}),
    };
    const phase = (row.phase || raw.phase || 'lobby') as CidadeDormeRoom['phase'];
    const currentRound = row.current_round ?? raw.currentRound ?? 1;
    const isFinished = phase === 'finished';

    const secretByUserId = new Map(secretRows.map((s) => [s.user_id, s]));
    const readyUserIds = new Set(
      actionRows
        .filter((a) => a.round_number === currentRound && a.kind === 'ready')
        .map((a) => a.user_id)
    );
    const votedUserIds = new Set(
      actionRows
        .filter((a) => a.round_number === currentRound && a.kind === 'vote')
        .map((a) => a.user_id)
    );

    const revealedDeadRoles = new Map<string, CidadeDormeRole>();
    if (resolvedConfig.revealRoleOnDeath) {
      if (raw.dawnReport?.eliminatedPlayerId && raw.dawnReport.eliminatedRole) {
        revealedDeadRoles.set(
          raw.dawnReport.eliminatedPlayerId,
          raw.dawnReport.eliminatedRole
        );
      }
      if (raw.voteReport?.eliminatedPlayerId && raw.voteReport.eliminatedRole) {
        revealedDeadRoles.set(
          raw.voteReport.eliminatedPlayerId,
          raw.voteReport.eliminatedRole
        );
      }
    }

    const mergedPlayers: CidadeDormeRoom['players'] = activePlayerRows.map(
      (pRow) => {
      const isAlive = pRow.is_alive ?? true;
      const isReady =
        Boolean(pRow.is_ready) ||
        (phase === 'role_reveal' && readyUserIds.has(pRow.user_id));
      const hasVoted =
        Boolean(pRow.has_voted) ||
        (phase === 'day_voting' && votedUserIds.has(pRow.user_id));

      const secret = secretByUserId.get(pRow.user_id);
      const canSeeRole =
        isFinished ||
        (viewerId !== null && pRow.user_id === viewerId) ||
        (!isAlive && resolvedConfig.revealRoleOnDeath);

      const resolvedRole: CidadeDormeRole | null = canSeeRole
        ? secret?.secret_role ?? revealedDeadRoles.get(pRow.user_id) ?? null
        : null;

      return {
        id: pRow.user_id,
        nickname: pRow.nickname,
        isHost: pRow.is_host || pRow.user_id === row.host_id,
        isAlive,
        isReady,
        role: resolvedRole,
        hasVoted,
      };
    });

    const viewerSecret = viewerId ? secretByUserId.get(viewerId) : undefined;
    const isViewerAssassin = viewerSecret?.secret_role === 'assassino';
    const isViewerDetective = viewerSecret?.secret_role === 'detetive';

    const allyAssassinSet = new Set<string>();
    if (isViewerAssassin) {
      for (const allyId of allyAssassinIdsFromRpc) {
        if (allyId !== viewerId) {
          allyAssassinSet.add(allyId);
        }
      }
      for (const secret of secretRows) {
        if (secret.secret_role === 'assassino' && secret.user_id !== viewerId) {
          allyAssassinSet.add(secret.user_id);
        }
      }
    }

    const rawVerdict = isViewerDetective
      ? viewerSecret?.detective_verdict ?? null
      : null;
    const detectiveVerdict =
      rawVerdict && rawVerdict.roundNumber === currentRound
        ? { ...rawVerdict }
        : null;

    return {
      id: row.id,
      code: row.code,
      gameType: 'cidade-dorme',
      hostId: row.host_id,
      phase,
      version: row.version ?? 0,
      config: resolvedConfig,
      currentRound,
      phaseEndsAt:
        row.phase_ends_at ??
        (typeof raw.phaseEndsAt === 'string' ? raw.phaseEndsAt : null),
      narratorCaption:
        row.narrator_caption ??
        raw.narratorCaption ??
        'Sala pronta na Sala de Espera.',
      players: mergedPlayers,
      allyAssassinIds: Array.from(allyAssassinSet),
      nightTargetId: null,
      nightProtectedId: null,
      detectiveVerdict,
      votesByPlayerId: {},
      dawnReport: raw.dawnReport ? { ...raw.dawnReport } : null,
      voteReport: raw.voteReport
        ? {
            ...raw.voteReport,
            voteCounts: { ...raw.voteReport.voteCounts },
          }
        : null,
      winner: raw.winner ?? null,
    };
  }

  private notifyCidadeDormeRoomBroadcast(
    roomId: string,
    snapshot?: CidadeDormeRoom
  ): void {
    this.realtimeClient?.publishRoomUpdated(
      roomId,
      'cidade-dorme',
      this.cachedUserId ?? undefined,
      {
        event: 'room_updated',
        payload: {
          roomId,
          version: snapshot?.version,
          phase: snapshot?.phase,
          senderId: this.cachedUserId,
        },
      }
    );
    try {
      const channel = this.activeChannels.get(`cidade-dorme-room-${roomId}`) as
        | {
            send?: (payload: {
              type: 'broadcast';
              event: string;
              payload: Record<string, unknown>;
            }) => unknown;
          }
        | undefined;
      if (channel && typeof channel.send === 'function') {
        void channel.send({
          type: 'broadcast',
          event: 'room_updated',
          payload: {
            roomId,
            version: snapshot?.version,
            phase: snapshot?.phase,
            senderId: this.cachedUserId,
          },
        });
      }
    } catch {
      // Falha transitória no broadcast não bloqueia a persistência via Postgres Changes.
    }
  }

  private async invokeCidadeDormeRpc(
    fnName: string,
    params: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<void> {
    const client = this.getClient();
    if (typeof client.rpc !== 'function') {
      throw new DataSourceError(
        'O modo multiplayer online não está disponível no momento. Tente novamente.'
      );
    }
    const { error } = await client.rpc(fnName, params);
    if (error) {
      if (error.code === 'P0001') {
        throw new ValidationError(error.message || fallbackMessage, {
          cause: error,
        });
      }
      throw new DataSourceError(fallbackMessage, { cause: error });
    }
  }

  async getCidadeDormeRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.getCidadeDormeRoom(
          roomId,
          viewerPlayerId
        );
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
        );
      }
    }

    const targetId = roomId ?? this.activeRoomId;
    if (!targetId) {
      throw new DataSourceError(
        'Nenhuma sala de Cidade Dorme ativa. Crie uma sala ou informe o PIN.'
      );
    }

    try {
      const client = this.getClient();
      const authenticatedUserId = await this.ensureAuthenticatedUserId();
      const effectiveViewerId = viewerPlayerId ?? authenticatedUserId;

      if (
        effectiveViewerId === authenticatedUserId &&
        typeof client.rpc === 'function'
      ) {
        const { data: snapData, error: snapError } = await client.rpc(
          'cidade_dorme_get_snapshot',
          { p_room_id: targetId }
        );
        const snap = snapData as {
          room?: {
            id: string;
            code: string;
            host_id: string;
            phase: string;
            version?: number;
            current_round: number;
            phase_ends_at?: string | null;
            narrator_caption?: string | null;
            config: Record<string, unknown> | null;
          };
          players?: DbRoomPlayerRow[];
          secrets?: DbCidadeDormeSecretRow[];
          actions?: DbCidadeDormeActionRow[];
          allyAssassins?: string[];
        } | null;

        if (!snapError && snap && snap.room && Array.isArray(snap.players)) {
          this.activeRoomId = targetId;
          const mapped = this.mapRowToCidadeDormeRoom(
            snap.room,
            snap.players,
            Array.isArray(snap.secrets) ? snap.secrets : [],
            Array.isArray(snap.actions) ? snap.actions : [],
            effectiveViewerId,
            Array.isArray(snap.allyAssassins) ? snap.allyAssassins : []
          );
          this.cidadeDormeRoomCache.set(targetId, mapped);
          return mapped;
        }
      }

      const [
        { data, error },
        { data: playersData, error: playersError },
        { data: secretsData },
        { data: actionsData },
      ] = await Promise.all([
        client
          .from('rooms')
          .select(
            'id, code, host_id, phase, version, current_round, phase_ends_at, narrator_caption, config'
          )
          .eq('id', targetId)
          .single(),
        client
          .from('room_players')
          .select(
            'id, room_id, user_id, nickname, is_host, is_alive, is_ready, has_voted, score'
          )
          .eq('room_id', targetId),
        client
          .from('cidade_dorme_secrets')
          .select('room_id, user_id, secret_role, detective_verdict')
          .eq('room_id', targetId),
        client
          .from('cidade_dorme_actions')
          .select('id, room_id, round_number, user_id, kind, target_id, created_at')
          .eq('room_id', targetId),
      ]);

      if (error || !data) {
        throw new DataSourceError(
          'Sala não encontrada. Confira o código com quem criou a partida.',
          { code: 'NOT_FOUND', cause: error }
        );
      }

      if (playersError) {
        throw new DataSourceError(
          'Erro ao carregar jogadores da sala de Cidade Dorme.'
        );
      }

      const secretRows = (secretsData ?? []) as DbCidadeDormeSecretRow[];
      const viewerSecret = secretRows.find((s) => s.user_id === effectiveViewerId);

      let allyAssassinsFromRpc: string[] = [];
      if (
        viewerSecret?.secret_role === 'assassino' &&
        typeof client.rpc === 'function'
      ) {
        const { data: allyData, error: allyError } = await client.rpc(
          'cidade_dorme_get_ally_assassins',
          { p_room_id: targetId }
        );
        if (!allyError && Array.isArray(allyData)) {
          allyAssassinsFromRpc = allyData.filter(
            (item): item is string => typeof item === 'string'
          );
        }
      }

      this.activeRoomId = targetId;
      const mapped = this.mapRowToCidadeDormeRoom(
        data as {
          id: string;
          code: string;
          host_id: string;
          phase: string;
          version?: number;
          current_round: number;
          phase_ends_at?: string | null;
          narrator_caption?: string | null;
          config: Record<string, unknown> | null;
        },
        (playersData ?? []) as DbRoomPlayerRow[],
        secretRows,
        (actionsData ?? []) as DbCidadeDormeActionRow[],
        effectiveViewerId,
        allyAssassinsFromRpc
      );
      this.cidadeDormeRoomCache.set(targetId, mapped);
      return mapped;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.createCidadeDormeRoom(hostNickname);
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
        );
      }
    }

    try {
      const client = this.getClient();
      const userId = await this.ensureAuthenticatedUserId();
      const code = generatePinCode();
      const cleanHost = hostNickname.trim();
      const initialConfig: CidadeDormeConfig = {
        narratorVoice: 'masculina',
        assassinCount: 1,
        dayDebateSeconds: 120,
        nightTurnSeconds: 15,
        revealRoleOnDeath: true,
      };
      const storedPayload = {
        config: initialConfig,
        phaseEndsAt: null,
        narratorCaption:
          'Sala criada! Escolha a voz do Narrador e aguarde os jogadores.',
        dawnReport: null,
        voteReport: null,
        winner: null,
      };

      const { data: created, error } = await client
        .from('rooms')
        .insert({
          code,
          game_type: 'cidade-dorme',
          host_id: userId,
          status: 'lobby',
          phase: 'lobby',
          current_round: 1,
          phase_ends_at: null,
          narrator_caption: storedPayload.narratorCaption,
          config: storedPayload,
        })
        .select('id')
        .single();

      if (error || !created) {
        throw new DataSourceError(
          'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.',
          { cause: error }
        );
      }

      const roomId = (created as { id: string }).id;
      const { error: playerError } = await client.from('room_players').insert({
        room_id: roomId,
        user_id: userId,
        nickname: cleanHost,
        is_host: true,
        is_alive: true,
        is_ready: false,
        has_voted: false,
        score: 0,
      });

      if (playerError) {
        throw new DataSourceError(
          'Sala criada, mas não foi possível registrar o Moderador. Tente novamente.',
          { cause: playerError }
        );
      }

      this.activeRoomId = roomId;
      return await this.getCidadeDormeRoom(roomId);
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async joinCidadeDormeRoom(
    code: string,
    nickname: string
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      try {
        return await this.delegateService.joinCidadeDormeRoom(code, nickname);
      } catch (err: unknown) {
        return this.wrapError(
          err,
          'Não foi possível entrar na sala de Cidade Dorme.'
        );
      }
    }

    try {
      const client = this.getClient();
      let userId = await this.ensureAuthenticatedUserId();
      const normalizedCode = code.trim().toUpperCase();
      const cleanNickname = nickname.trim();

      const { data: roomData, error } = await client
        .from('rooms')
        .select(
          'id, code, host_id, phase, current_round, narrator_caption, config'
        )
        .eq('code', normalizedCode)
        .eq('game_type', 'cidade-dorme')
        .single();

      if (error || !roomData) {
        throw new DataSourceError(
          'Código de sala do Cidade Dorme não encontrado.'
        );
      }

      const targetRoom = roomData as {
        id: string;
        code: string;
        host_id: string;
        phase: string;
        current_round: number;
        narrator_caption?: string | null;
        config: Record<string, unknown> | null;
      };

      const { data: playersData, error: playersError } = await client
        .from('room_players')
        .select('id, room_id, user_id, nickname, is_host, score')
        .eq('room_id', targetRoom.id);

      if (playersError) {
        throw new DataSourceError(
          'Erro ao verificar jogadores da sala de Cidade Dorme.'
        );
      }

      const existingRows = (playersData ?? []) as DbRoomPlayerRow[];
      const rawRoomConfig = (targetRoom.config ?? {}) as Record<string, unknown>;
      const prevRemovedIds = Array.isArray(rawRoomConfig.removedPlayerIds)
        ? rawRoomConfig.removedPlayerIds.filter(
            (id): id is string => typeof id === 'string'
          )
        : [];
      const removedIdSet = new Set(prevRemovedIds);

      let sameUserRow = existingRows.find((p) => p.user_id === userId);
      const duplicateNickRow = existingRows.find(
        (p) =>
          p.user_id !== userId &&
          !removedIdSet.has(p.user_id) &&
          p.nickname.trim().toLowerCase() === cleanNickname.toLowerCase()
      );

      if (duplicateNickRow) {
        throw new ValidationError(
          'Já existe um participante com este apelido na sala. Escolha outro nome.'
        );
      }

      if (
        sameUserRow &&
        !removedIdSet.has(userId) &&
        sameUserRow.nickname.trim().toLowerCase() !==
          cleanNickname.toLowerCase()
      ) {
        // Evita que uma aba duplicada no navegador Web sobrescreva o líder/outro jogador.
        userId = await this.rotateAnonymousUserId();
        sameUserRow = undefined;
      }

      if (sameUserRow) {
        if (removedIdSet.has(userId) && targetRoom.phase !== 'lobby') {
          throw new ValidationError(
            'A partida já começou. Novos jogadores só podem entrar na Sala de Espera.'
          );
        }
        if (
          sameUserRow.nickname.trim().toLowerCase() !==
          cleanNickname.toLowerCase()
        ) {
          const { error: updateError } = await client
            .from('room_players')
            .update({ nickname: cleanNickname })
            .eq('room_id', targetRoom.id)
            .eq('user_id', userId);

          if (updateError) {
            throw new DataSourceError(
              'Não foi possível atualizar seu apelido na sala.'
            );
          }
        }
      } else {
        if (targetRoom.phase !== 'lobby') {
          throw new ValidationError(
            'A partida já começou. Novos jogadores só podem entrar na Sala de Espera.'
          );
        }
        const { error: insertError } = await client.from('room_players').insert({
          room_id: targetRoom.id,
          user_id: userId,
          nickname: cleanNickname,
          is_host: targetRoom.host_id === userId,
          is_alive: true,
          is_ready: false,
          has_voted: false,
          score: 0,
        });

        if (insertError) {
          throw new DataSourceError(
            'Não foi possível entrar na sala de Cidade Dorme.'
          );
        }
      }

      if (removedIdSet.has(userId)) {
        const nextRemovedIds = prevRemovedIds.filter((id) => id !== userId);
        await client
          .from('rooms')
          .update({
            config: {
              ...rawRoomConfig,
              removedPlayerIds: nextRemovedIds,
            },
          })
          .eq('id', targetRoom.id);
      }

      this.activeRoomId = targetRoom.id;
      const snapshot = await this.getCidadeDormeRoom(targetRoom.id);
      this.notifyCidadeDormeRoomBroadcast(targetRoom.id);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível entrar na sala de Cidade Dorme.'
      );
    }
  }

  async leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.leaveCidadeDormeRoom(roomId, playerId);
    }

    if (this.activeRoomId === roomId) {
      this.activeRoomId = null;
    }
    this.adedonhaRoomCache.delete(roomId);

    try {
      const client = this.getClient();
      const { data: roomData } = await client
        .from('rooms')
        .select('id, host_id, phase, config')
        .eq('id', roomId)
        .single();

      const row = roomData as
        | {
            id: string;
            host_id: string;
            phase: string;
            config?: Record<string, unknown> | null;
          }
        | null;
      const prevCfg = row?.config ?? {};
      const prevRemoved = Array.isArray(prevCfg.removedPlayerIds)
        ? prevCfg.removedPlayerIds.filter(
            (id): id is string => typeof id === 'string'
          )
        : [];
      const wasRemovedByHost = prevRemoved.includes(playerId);

      if (
        row &&
        row.host_id !== playerId &&
        (row.phase === 'lobby' || wasRemovedByHost)
      ) {
        if (row.phase === 'lobby' && !wasRemovedByHost) {
          await client
            .from('rooms')
            .update({
              config: {
                ...prevCfg,
                removedPlayerIds: [...prevRemoved, playerId],
              },
            })
            .eq('id', roomId);
        }

        await client
          .from('room_players')
          .delete()
          .eq('room_id', roomId)
          .eq('user_id', playerId);

        this.notifyCidadeDormeRoomBroadcast(roomId);
      }
    } catch {
      // Saída em best-effort: não bloqueia o retorno do jogador ao Hub.
    }
  }

  async updateCidadeDormeConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.updateCidadeDormeConfig(roomId, partialConfig);
    }

    try {
      const client = this.getClient();
      await this.ensureAuthenticatedUserId();

      if (typeof client.rpc === 'function') {
        const { data: rpcData, error: rpcError } = await client.rpc(
          'cidade_dorme_update_config',
          {
            p_room_id: roomId,
            p_partial_config: partialConfig,
          }
        );
        if (!rpcError && rpcData) {
          const snapshot = await this.getCidadeDormeRoom(roomId);
          this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
          return snapshot;
        }
      }

      const current = await this.getCidadeDormeRoom(roomId);
      const nextConfig: CidadeDormeConfig = {
        ...current.config,
        ...partialConfig,
      };
      const { data: existingRoomRow } = await client
        .from('rooms')
        .select('config')
        .eq('id', roomId)
        .single();
      const existingRaw =
        ((existingRoomRow as { config?: Record<string, unknown> | null } | null)
          ?.config ?? {}) as Record<string, unknown>;

      const { error } = await client
        .from('rooms')
        .update({
          config: {
            ...existingRaw,
            config: nextConfig,
          },
        })
        .eq('id', roomId);

      if (error) {
        throw new DataSourceError(
          'Não foi possível atualizar as configurações da sala.'
        );
      }

      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível atualizar as configurações da sala.'
      );
    }
  }

  async saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.saveCidadeDormeRoom(room);
    }

    try {
      const client = this.getClient();
      const nextStatus =
        room.phase === 'lobby'
          ? 'lobby'
          : room.phase === 'finished'
          ? 'finished'
          : 'playing';

      const [{ data: existingRoomRow }, { data: existingPlayerRows }] =
        await Promise.all([
          client.from('rooms').select('config').eq('id', room.id).single(),
          client
            .from('room_players')
            .select('user_id')
            .eq('room_id', room.id),
        ]);

      const keepPlayerIds = new Set(room.players.map((p) => p.id));
      const existingConfig =
        ((existingRoomRow as { config?: Record<string, unknown> | null } | null)
          ?.config ?? {}) as Record<string, unknown>;
      const prevRemovedIds = Array.isArray(existingConfig.removedPlayerIds)
        ? existingConfig.removedPlayerIds.filter(
            (id): id is string =>
              typeof id === 'string' && !keepPlayerIds.has(id)
          )
        : [];
      const removedSet = new Set(prevRemovedIds);

      const playerRowsToDelete: string[] = [];
      for (const existingRow of (existingPlayerRows ?? []) as Array<{
        user_id: string;
      }>) {
        if (!keepPlayerIds.has(existingRow.user_id)) {
          removedSet.add(existingRow.user_id);
          playerRowsToDelete.push(existingRow.user_id);
        }
      }

      // RNF11: Nunca gravar papéis, alvos noturnos, proteção, veredito ou votos individuais em rooms.config
      const storedPayload: Record<string, unknown> = {
        config: room.config,
        phaseEndsAt: room.phaseEndsAt ?? null,
        narratorCaption: room.narratorCaption,
        dawnReport: room.dawnReport,
        voteReport: room.voteReport,
        winner: room.winner,
      };
      if (removedSet.size > 0) {
        storedPayload.removedPlayerIds = Array.from(removedSet);
      }

      const cachedBefore = this.cidadeDormeRoomCache.get(room.id);

      const { error } = await client
        .from('rooms')
        .update({
          phase: room.phase,
          status: nextStatus,
          current_round: room.currentRound,
          phase_ends_at: room.phaseEndsAt ?? null,
          narrator_caption: room.narratorCaption,
          config: storedPayload,
        })
        .eq('id', room.id);

      if (error) {
        throw new DataSourceError(
          'Falha ao salvar o estado da sala de Cidade Dorme.'
        );
      }

      if (playerRowsToDelete.length > 0) {
        await Promise.all(
          playerRowsToDelete.map((removedUserId) =>
            client
              .from('room_players')
              .delete()
              .eq('room_id', room.id)
              .eq('user_id', removedUserId)
          )
        );
      }

      const allVotesCleared =
        room.players.length > 0 && room.players.every((p) => !p.hasVoted);
      const hadVotesBefore = cachedBefore?.players.some((p) => p.hasVoted);

      if (cachedBefore && allVotesCleared && hadVotesBefore) {
        await client
          .from('room_players')
          .update({ has_voted: false })
          .eq('room_id', room.id);
      }

      const changedPlayers = cachedBefore
        ? room.players.filter((player) => {
            const prev = cachedBefore.players.find((p) => p.id === player.id);
            if (!prev) return true;
            return (
              prev.isAlive !== player.isAlive ||
              prev.isReady !== player.isReady ||
              prev.hasVoted !== player.hasVoted
            );
          })
        : [];

      if (changedPlayers.length > 0) {
        await Promise.all(
          changedPlayers.map((player) =>
            client
              .from('room_players')
              .update({
                is_alive: player.isAlive,
                is_ready: player.isReady,
                has_voted: player.hasVoted,
              })
              .eq('room_id', room.id)
              .eq('user_id', player.id)
          )
        );
      }

      this.activeRoomId = room.id;
      const snapshot = await this.getCidadeDormeRoom(room.id);
      this.notifyCidadeDormeRoomBroadcast(room.id, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Falha ao salvar o estado da sala de Cidade Dorme.'
      );
    }
  }

  async startCidadeDormeMatch(
    roomId: string,
    assignedRolesByPlayerId: Record<string, CidadeDormeRole>,
    narratorCaption: string
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.startCidadeDormeMatch(
        roomId,
        assignedRolesByPlayerId,
        narratorCaption
      );
    }

    try {
      await this.ensureAuthenticatedUserId();
      const client = this.getClient();

      const [{ data: roomCfgRow }, { data: currentDbPlayers }] =
        await Promise.all([
          client.from('rooms').select('config').eq('id', roomId).single(),
          client.from('room_players').select('user_id').eq('room_id', roomId),
        ]);

      const rawConfig =
        ((roomCfgRow as { config?: Record<string, unknown> | null } | null)
          ?.config ?? {}) as Record<string, unknown>;
      const prevRemovedIds = Array.isArray(rawConfig.removedPlayerIds)
        ? rawConfig.removedPlayerIds.filter(
            (id): id is string =>
              typeof id === 'string' &&
              !Object.prototype.hasOwnProperty.call(assignedRolesByPlayerId, id)
          )
        : [];
      const removedSet = new Set(prevRemovedIds);

      const safeAssignedRoles: Record<string, CidadeDormeRole> = {
        ...assignedRolesByPlayerId,
      };
      const orphanUserIds: string[] = [];

      for (const row of (currentDbPlayers ?? []) as Array<{ user_id: string }>) {
        if (
          !Object.prototype.hasOwnProperty.call(
            assignedRolesByPlayerId,
            row.user_id
          )
        ) {
          orphanUserIds.push(row.user_id);
          removedSet.add(row.user_id);
        }
      }

      for (const orphanId of orphanUserIds) {
        await client
          .from('room_players')
          .delete()
          .eq('room_id', roomId)
          .eq('user_id', orphanId);
      }

      const { data: remainingDbPlayers } = await client
        .from('room_players')
        .select('user_id')
        .eq('room_id', roomId);
      const remainingRemovedIds: string[] = [];

      for (const row of (remainingDbPlayers ?? []) as Array<{
        user_id: string;
      }>) {
        if (
          !Object.prototype.hasOwnProperty.call(safeAssignedRoles, row.user_id)
        ) {
          safeAssignedRoles[row.user_id] = 'cidadao';
          if (removedSet.has(row.user_id)) {
            remainingRemovedIds.push(row.user_id);
          }
        }
      }

      await this.invokeCidadeDormeRpc(
        'cidade_dorme_start_match',
        {
          p_room_id: roomId,
          p_assigned_roles: safeAssignedRoles,
          p_narrator_caption: narratorCaption,
        },
        'Não foi possível distribuir os papéis da partida.'
      );

      if (remainingRemovedIds.length > 0) {
        const { data: updatedRoomRow } = await client
          .from('rooms')
          .select('config')
          .eq('id', roomId)
          .single();
        const updatedConfig =
          ((
            updatedRoomRow as { config?: Record<string, unknown> | null } | null
          )?.config ?? {}) as Record<string, unknown>;
        await client
          .from('rooms')
          .update({
            config: {
              ...updatedConfig,
              removedPlayerIds: remainingRemovedIds,
            },
          })
          .eq('id', roomId);

        for (const removedId of remainingRemovedIds) {
          await client
            .from('room_players')
            .update({
              is_alive: false,
              is_ready: true,
              has_voted: true,
            })
            .eq('room_id', roomId)
            .eq('user_id', removedId);
        }
      }

      this.activeRoomId = roomId;
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível distribuir os papéis da partida.'
      );
    }
  }

  async markCidadeDormePlayerReady(
    roomId: string,
    playerId: string,
    options?: {
      markCompanionsReady?: boolean;
      nightTurnEndsAt?: string | null;
      nightCaption?: string;
    }
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.markCidadeDormePlayerReady(
        roomId,
        playerId,
        options
      );
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_mark_ready',
        {
          p_room_id: roomId,
          p_mark_all: Boolean(options?.markCompanionsReady),
          p_night_turn_ends_at: options?.nightTurnEndsAt ?? null,
          p_night_caption: options?.nightCaption ?? null,
        },
        'Não foi possível confirmar visualização do papel.'
      );
      this.activeRoomId = roomId;
      let snapshot = await this.getCidadeDormeRoom(roomId, playerId);
      if (
        snapshot.phase === 'role_reveal' &&
        snapshot.players.length > 0 &&
        snapshot.players.every((p) => p.isReady)
      ) {
        await this.invokeCidadeDormeRpc(
          'cidade_dorme_mark_ready',
          {
            p_room_id: roomId,
            p_mark_all: true,
            p_night_turn_ends_at: options?.nightTurnEndsAt ?? null,
            p_night_caption: options?.nightCaption ?? null,
          },
          'Não foi possível confirmar visualização do papel.'
        );
        snapshot = await this.getCidadeDormeRoom(roomId, playerId);
      }
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível confirmar visualização do papel.'
      );
    }
  }

  async submitCidadeDormeNightAction(
    roomId: string,
    actorPlayerId: string,
    kind: 'night_assassin' | 'night_angel' | 'night_detective',
    targetPlayerId: string | null
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.submitCidadeDormeNightAction(
        roomId,
        actorPlayerId,
        kind,
        targetPlayerId
      );
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_submit_night_action',
        {
          p_room_id: roomId,
          p_kind: kind,
          p_target_id: targetPlayerId,
        },
        'Não foi possível registrar a ação noturna.'
      );
      this.activeRoomId = roomId;
      return await this.getCidadeDormeRoom(roomId, actorPlayerId);
    } catch (err: unknown) {
      return this.wrapError(err, 'Não foi possível registrar a ação noturna.');
    }
  }

  async submitCidadeDormeVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.submitCidadeDormeVote(
        roomId,
        voterPlayerId,
        targetPlayerIdOrSkip
      );
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_cast_vote',
        {
          p_room_id: roomId,
          p_target_id: targetPlayerIdOrSkip,
        },
        'Não foi possível registrar seu voto secreto.'
      );
      this.activeRoomId = roomId;
      const snapshot = await this.getCidadeDormeRoom(roomId, voterPlayerId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Não foi possível registrar seu voto secreto.');
    }
  }

  async resolveCidadeDormeDawn(
    roomId: string,
    options?: {
      debateEndsAt?: string | null;
    }
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.resolveCidadeDormeDawn(roomId, options);
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_resolve_dawn',
        {
          p_room_id: roomId,
          p_debate_ends_at: options?.debateEndsAt ?? null,
        },
        'Não foi possível apurar o amanhecer da cidade.'
      );
      this.activeRoomId = roomId;
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(
        err,
        'Não foi possível apurar o amanhecer da cidade.'
      );
    }
  }

  async advanceCidadeDormeNightTurn(
    roomId: string,
    options?: {
      expectedPhase?: CidadeDormePhase;
      expectedRound?: number;
      nowMs?: number;
    }
  ): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.advanceCidadeDormeNightTurn(roomId, options);
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_advance_night_turn',
        {
          p_room_id: roomId,
          p_expected_phase: options?.expectedPhase ?? null,
          p_expected_round: options?.expectedRound ?? null,
          p_now_ms: options?.nowMs ?? null,
        },
        'Não foi possível avançar o turno da noite.'
      );
      this.activeRoomId = roomId;
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Não foi possível avançar o turno da noite.');
    }
  }

  async tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.tallyCidadeDormeVotes(roomId);
    }

    try {
      await this.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_tally_votes',
        {
          p_room_id: roomId,
        },
        'Não foi possível apurar os votos da cidade.'
      );
      this.activeRoomId = roomId;
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.wrapError(err, 'Não foi possível apurar os votos da cidade.');
    }
  }

  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void
  ): () => void {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.subscribeToCidadeDormeRoom(
        roomId,
        onRoomUpdated
      );
    }

    const client = this.getClient();
    const channelName = `cidade-dorme-room-${roomId}`;
    const previousChannel = this.activeChannels.get(channelName);
    if (previousChannel) {
      this.activeChannels.delete(channelName);
      void client.removeChannel(previousChannel);
    }

    let latestSeq = 0;
    let lastRefreshAt = 0;
    let trailingTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const COALESCE_WINDOW_MS = 150;

    const clearReconnectTimer = () => {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };
    const clearTrailingTimer = () => {
      if (trailingTimer !== null) {
        clearTimeout(trailingTimer);
        trailingTimer = null;
      }
    };

    const executeRefresh = () => {
      lastRefreshAt = Date.now();
      const seq = ++latestSeq;
      void this.getCidadeDormeRoom(roomId)
        .then((snapshot) => {
          if (seq === latestSeq) {
            onRoomUpdated(snapshot);
          }
        })
        .catch(() => {
          // Ignora falhas transitórias de rede em background.
        });
    };

    const refresh = () => {
      const elapsed = Date.now() - lastRefreshAt;
      if (elapsed >= COALESCE_WINDOW_MS) {
        clearTrailingTimer();
        executeRefresh();
        return;
      }
      if (trailingTimer === null) {
        trailingTimer = setTimeout(() => {
          trailingTimer = null;
          executeRefresh();
        }, COALESCE_WINDOW_MS - elapsed);
      }
    };

    const handleRoomChange = (payload?: { new?: Record<string, unknown> }) => {
      const cached = this.cidadeDormeRoomCache.get(roomId);
      const nextRow = payload?.new;
      const incomingVersion =
        typeof nextRow?.version === 'number' ? nextRow.version : undefined;
      const incomingPhase =
        typeof nextRow?.phase === 'string' ? nextRow.phase : undefined;
      if (
        cached &&
        typeof incomingVersion === 'number' &&
        incomingVersion <= cached.version &&
        (!incomingPhase || incomingPhase === cached.phase)
      ) {
        return;
      }
      refresh();
    };

    const handleBroadcastUpdate = (message?: { payload?: unknown }) => {
      const msg = message?.payload as
        | { version?: number; phase?: string; senderId?: string | null }
        | undefined;
      if (msg?.senderId && this.cachedUserId && msg.senderId === this.cachedUserId) {
        return;
      }
      const cached = this.cidadeDormeRoomCache.get(roomId);
      if (
        cached &&
        typeof msg?.version === 'number' &&
        msg.version <= cached.version &&
        (!msg.phase || msg.phase === cached.phase)
      ) {
        return;
      }
      refresh();
    };

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        handleRoomChange
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${roomId}`,
        },
        refresh
      )
      .on('broadcast', { event: 'room_updated' }, handleBroadcastUpdate)
      .subscribe((status?: string) => {
        if (status === 'SUBSCRIBED') {
          clearReconnectTimer();
          refresh();
          return;
        }
        if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          if (reconnectTimer === null) {
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              refresh();
            }, 1000);
          }
        }
      });

    this.activeChannels.set(channelName, channel);

    const cloudflareUnsubscribe = this.realtimeClient?.isSupported()
      ? this.realtimeClient.subscribeRoom(
          roomId,
          'cidade-dorme',
          this.cachedUserId ?? 'anon',
          (event) => {
            handleBroadcastUpdate({ payload: event.payload });
          }
        )
      : undefined;

    return () => {
      cloudflareUnsubscribe?.();
      clearReconnectTimer();
      clearTrailingTimer();
      if (this.activeChannels.get(channelName) === channel) {
        this.activeChannels.delete(channelName);
      }
      void client.removeChannel(channel);
    };
  }

  private async broadcastDesenhoUpdate(roomId: string): Promise<void> {
    this.realtimeClient?.publishRoomUpdated(
      roomId,
      'desenho',
      this.cachedUserId ?? undefined,
      { event: 'room_updated', payload: { roomId, updatedAt: Date.now() } }
    );
    const channel = this.activeChannels.get(`desenho-room-${roomId}`);
    if (!channel) return;
    try {
      await channel.send({
        type: 'broadcast',
        event: 'room_updated',
        payload: { roomId, updatedAt: Date.now() },
      });
    } catch {
      // Falha transitória de broadcast não bloqueia a operação persistida.
    }
  }

  private async broadcastDesenhoCanvasDelta(
    payload: DesenhoCanvasDeltaPayload
  ): Promise<void> {
    this.realtimeClient?.publishRoomUpdated(
      payload.roomId,
      'desenho',
      this.cachedUserId ?? undefined,
      { event: 'canvas_delta', payload }
    );
    const channel = this.activeChannels.get(`desenho-room-${payload.roomId}`);
    if (!channel) return;
    try {
      await channel.send({
        type: 'broadcast',
        event: 'canvas_delta',
        payload,
      });
    } catch {
      // Falha transitória de broadcast não bloqueia a operação persistida.
    }
  }

  private mapDesenhoRpcError(message: string, fallbackMessage: string): never {
    if (message.includes('CONFLICT_PHASE')) {
      throw new ConflictError(
        message.replace(/^CONFLICT_PHASE:\s*/, '') || fallbackMessage
      );
    }
    if (message.includes('VALIDATION_ERROR')) {
      throw new ValidationError(
        message.replace(/^VALIDATION_ERROR:\s*/, '') || fallbackMessage
      );
    }
    throw new DataSourceError(fallbackMessage, { cause: message });
  }

  private applyDesenhoCanvasDelta(
    snapshot: DesenhoRoom,
    delta: DesenhoCanvasDeltaPayload
  ): DesenhoRoom {
    let nextElements = snapshot.elements;
    if (delta.op === 'append' && delta.element) {
      const incoming = delta.element;
      nextElements = snapshot.elements.some((el) => el.id === incoming.id)
        ? snapshot.elements
        : [...snapshot.elements, incoming];
    } else if (delta.op === 'undo') {
      nextElements =
        snapshot.elements.length > 0
          ? snapshot.elements.slice(0, -1)
          : snapshot.elements;
    } else if (delta.op === 'clear') {
      nextElements = [];
    }

    const nextVersion =
      typeof delta.version === 'number'
        ? Math.max(snapshot.version, delta.version)
        : snapshot.version + 1;

    return {
      ...snapshot,
      version: nextVersion,
      elements: nextElements,
    };
  }

  private async loadDesenhoSnapshot(
    roomId: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom> {
    const client = this.getClient();
    const uid = viewerPlayerId ?? (await this.ensureAuthenticatedUserId());

    const [
      { data: roomRow, error: roomError },
      { data: playerRows, error: playersError },
      { data: allGuessRows },
      { data: secretRow },
    ] = await Promise.all([
      client
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .eq('game_type', 'desenho')
        .single(),
      client
        .from('room_players')
        .select('id, room_id, user_id, nickname, is_host, score')
        .eq('room_id', roomId)
        .order('is_host', { ascending: false })
        .order('id', { ascending: true }),
      client
        .from('desenho_guesses')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true }),
      client
        .from('desenho_secrets')
        .select('secret_word, category, drawer_id')
        .eq('room_id', roomId)
        .maybeSingle(),
    ]);

    if (roomError || !roomRow) {
      throw new DataSourceError('Sala de Desenho Relâmpago não encontrada.');
    }

    if (playersError) {
      throw new DataSourceError(
        'Não foi possível carregar os jogadores da sala de Desenho Relâmpago.'
      );
    }

    const rawConfig = (roomRow.config ?? {}) as Record<string, unknown>;
    const currentDrawerIndex =
      typeof rawConfig.currentDrawerIndex === 'number'
        ? rawConfig.currentDrawerIndex
        : 0;
    const currentDrawerId =
      typeof rawConfig.currentDrawerId === 'string'
        ? rawConfig.currentDrawerId
        : null;
    const drawerOrder = Array.isArray(rawConfig.drawerOrder)
      ? (rawConfig.drawerOrder as string[])
      : [];
    const usedCardIds = Array.isArray(rawConfig.usedCardIds)
      ? (rawConfig.usedCardIds as string[])
      : [];
    const elements = Array.isArray(rawConfig.elements)
      ? (rawConfig.elements as DrawingElement[])
      : [];
    const guessedPlayerIds = new Set<string>(
      Array.isArray(rawConfig.guessedPlayerIds)
        ? (rawConfig.guessedPlayerIds as string[])
        : []
    );
    const drawingScores =
      (rawConfig.drawingScoresByUserId as Record<string, number> | undefined) ??
      {};
    const firstCounts =
      (rawConfig.firstGuessCountsByUserId as
        | Record<string, number>
        | undefined) ?? {};
    const categories: DesenhoCategory[] = Array.isArray(rawConfig.categories)
      ? (rawConfig.categories as DesenhoCategory[])
      : ['Bíblico', 'Animais', 'Objetos', 'Comidas', 'Lugares e Natureza', 'Transportes'];
    const turnDurationSeconds = (
      rawConfig.turnDurationSeconds === 60 ||
      rawConfig.turnDurationSeconds === 90 ||
      rawConfig.turnDurationSeconds === 120
        ? rawConfig.turnDurationSeconds
        : 90
    ) as DesenhoTurnDuration;
    const totalRounds =
      typeof rawConfig.totalRounds === 'number' &&
      rawConfig.totalRounds >= 1 &&
      rawConfig.totalRounds <= 5
        ? rawConfig.totalRounds
        : 2;

    const currentRound = (roomRow.current_round as number | undefined) ?? 1;
    const guessRows = (
      (allGuessRows ?? []) as Array<{
        id: string;
        user_id: string;
        player_nickname: string;
        guess_text: string;
        is_correct: boolean;
        is_close?: boolean;
        points_awarded: number;
        created_at: string;
        round_number?: number;
        drawer_index?: number;
      }>
    ).filter(
      (g) =>
        (g.round_number === undefined || g.round_number === currentRound) &&
        (g.drawer_index === undefined || g.drawer_index === currentDrawerIndex)
    );

    const phase = (roomRow.phase || 'lobby') as DesenhoPhase;
    const canSeeSecret =
      phase === 'turn_summary' ||
      phase === 'finished' ||
      (phase === 'drawing' && currentDrawerId === uid);

    const players: DesenhoPlayer[] = ((playerRows ?? []) as DbRoomPlayerRow[]).map(
      (p) => ({
        id: p.user_id,
        nickname: p.nickname,
        isHost: p.is_host,
        score: p.score,
        drawingScore: drawingScores[p.user_id] ?? 0,
        firstGuessCount: firstCounts[p.user_id] ?? 0,
        hasGuessedCurrentTurn: guessedPlayerIds.has(p.user_id),
      })
    );

    const guesses: DesenhoGuess[] = guessRows.map((g) => ({
      id: g.id,
      playerId: g.user_id,
      playerNickname: g.player_nickname,
      text: g.guess_text,
      isCorrect: g.is_correct,
      isClose: Boolean(g.is_close),
      pointsAwarded: g.points_awarded,
      createdAt: g.created_at,
    }));

    const snapshot: DesenhoRoom = {
      id: roomRow.id as string,
      code: roomRow.code as string,
      gameType: 'desenho',
      hostId: roomRow.host_id as string,
      phase,
      version: (roomRow.version as number | undefined) ?? 0,
      phaseEndsAt: (roomRow.phase_ends_at as string | null | undefined) ?? null,
      config: {
        turnDurationSeconds,
        totalRounds,
        categories,
      },
      currentRound,
      drawerOrder,
      currentDrawerIndex,
      currentDrawerId,
      currentCardCategory:
        (rawConfig.currentCardCategory as DesenhoCategory | null | undefined) ??
        (secretRow?.category as DesenhoCategory | undefined) ??
        null,
      currentSecretWord: canSeeSecret
        ? ((secretRow?.secret_word as string | undefined) ?? null)
        : null,
      usedCardIds,
      elements,
      guesses,
      players,
    };

    this.desenhoRoomCache.set(roomId, snapshot);
    return snapshot;
  }

  async getDesenhoRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.getDesenhoRoom(roomId, viewerPlayerId);
    }
    try {
      const targetId = roomId ?? this.activeRoomId;
      if (!targetId) {
        throw new DataSourceError('Nenhuma sala de Desenho Relâmpago ativa.');
      }
      return await this.loadDesenhoSnapshot(targetId, viewerPlayerId);
    } catch (err: unknown) {
      this.wrapError(
        err,
        'Não foi possível carregar a sala de Desenho Relâmpago.'
      );
    }
  }

  async createDesenhoRoom(
    hostNickname: string,
    initialCategories?: DesenhoCategory[]
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.createDesenhoRoom(
        hostNickname,
        initialCategories
      );
    }
    try {
      const client = this.getClient();
      const userId = await this.ensureAuthenticatedUserId();
      const code = generatePinCode();
      const categories =
        initialCategories && initialCategories.length > 0
          ? [...initialCategories]
          : ['Bíblico', 'Animais', 'Objetos', 'Comidas', 'Lugares e Natureza', 'Transportes'];

      const { data: roomRow, error: roomError } = await client
        .from('rooms')
        .insert({
          code,
          game_type: 'desenho',
          host_id: userId,
          status: 'lobby',
          phase: 'lobby',
          current_round: 1,
          config: {
            turnDurationSeconds: 90,
            totalRounds: 2,
            categories,
            drawerOrder: [],
            currentDrawerIndex: 0,
            currentDrawerId: null,
            currentCardCategory: null,
            usedCardIds: [],
            elements: [],
            guessedPlayerIds: [],
            drawingScoresByUserId: {},
            firstGuessCountsByUserId: {},
          },
        })
        .select('*')
        .single();

      if (roomError || !roomRow) {
        throw new DataSourceError(
          'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.',
          { cause: roomError }
        );
      }

      const { error: playerError } = await client.from('room_players').insert({
        room_id: roomRow.id,
        user_id: userId,
        nickname: hostNickname.trim(),
        is_host: true,
        score: 0,
      });

      if (playerError) {
        throw new DataSourceError(
          'Sala criada, mas não foi possível registrar o Moderador. Tente novamente.',
          { cause: playerError }
        );
      }

      this.activeRoomId = roomRow.id as string;
      return await this.loadDesenhoSnapshot(roomRow.id as string, userId);
    } catch (err: unknown) {
      this.wrapError(
        err,
        'Não foi possível criar a sala de Desenho Relâmpago.'
      );
    }
  }

  async joinDesenhoRoom(code: string, nickname: string): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.joinDesenhoRoom(code, nickname);
    }
    try {
      const client = this.getClient();
      const cleanCode = code.trim().toUpperCase();
      const userId = await this.ensureAuthenticatedUserId();

      const { data: roomRow, error: roomError } = await client
        .from('rooms')
        .select('*')
        .eq('code', cleanCode)
        .eq('game_type', 'desenho')
        .single();

      if (roomError || !roomRow) {
        throw new ValidationError(
          `Nenhuma sala de Desenho Relâmpago encontrada com o código "${cleanCode}".`
        );
      }
      if (roomRow.phase !== 'lobby') {
        throw new ValidationError(
          'Esta sala já iniciou a partida. Aguarde a próxima rodada na Sala de Espera.'
        );
      }

      const { error: insertError } = await client.from('room_players').upsert(
        {
          room_id: roomRow.id,
          user_id: userId,
          nickname: nickname.trim(),
          is_host: roomRow.host_id === userId,
          score: 0,
        },
        { onConflict: 'room_id,user_id' }
      );

      if (insertError) {
        throw new DataSourceError(
          'Não foi possível entrar na sala de Desenho Relâmpago.'
        );
      }

      this.activeRoomId = roomRow.id as string;
      await this.broadcastDesenhoUpdate(roomRow.id as string);
      return await this.loadDesenhoSnapshot(roomRow.id as string, userId);
    } catch (err: unknown) {
      this.wrapError(
        err,
        'Não foi possível entrar na sala de Desenho Relâmpago.'
      );
    }
  }

  async leaveDesenhoRoom(roomId: string, playerId: string): Promise<void> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.leaveDesenhoRoom(roomId, playerId);
    }
    try {
      const client = this.getClient();
      const { error } = await client.rpc('desenho_leave_room', {
        p_room_id: roomId,
      });
      if (error) {
        this.mapDesenhoRpcError(
          error.message,
          'Não foi possível sair da sala.'
        );
      }
      void this.broadcastDesenhoUpdate(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível sair da sala.');
    }
  }

  async updateDesenhoConfig(
    roomId: string,
    partialConfig: Partial<DesenhoConfig>
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.updateDesenhoConfig(roomId, partialConfig);
    }
    try {
      const client = this.getClient();
      const { data: roomRow, error: readError } = await client
        .from('rooms')
        .select('config')
        .eq('id', roomId)
        .single();
      if (readError || !roomRow) {
        throw new DataSourceError('Sala de Desenho Relâmpago não encontrada.');
      }
      const nextConfig = {
        ...((roomRow.config ?? {}) as Record<string, unknown>),
        ...(partialConfig.turnDurationSeconds !== undefined
          ? { turnDurationSeconds: partialConfig.turnDurationSeconds }
          : {}),
        ...(partialConfig.totalRounds !== undefined
          ? { totalRounds: partialConfig.totalRounds }
          : {}),
        ...(partialConfig.categories !== undefined
          ? { categories: [...partialConfig.categories] }
          : {}),
      };
      const { error: updateError } = await client
        .from('rooms')
        .update({ config: nextConfig })
        .eq('id', roomId);
      if (updateError) {
        throw new DataSourceError(
          'Não foi possível salvar as configurações da sala.'
        );
      }
      void this.broadcastDesenhoUpdate(roomId);
      return await this.loadDesenhoSnapshot(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível atualizar a configuração da sala.');
    }
  }

  async startDesenhoTurn(
    roomId: string,
    input: StartDesenhoTurnInput
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.startDesenhoTurn(roomId, input);
    }
    try {
      const client = this.getClient();
      const { error } = await client.rpc('desenho_start_turn', {
        p_room_id: roomId,
        p_drawer_id: input.drawerId,
        p_drawer_order: input.drawerOrder,
        p_drawer_index: input.currentDrawerIndex,
        p_round: input.currentRound,
        p_card_id: input.cardId,
        p_secret_word: input.secretWord,
        p_category: input.category,
        p_used_card_ids: input.usedCardIds,
        p_phase_ends_at: input.phaseEndsAt,
        p_expected_phase: input.expectedPhase ?? null,
      });
      if (error) {
        this.mapDesenhoRpcError(
          error.message,
          'Não foi possível iniciar o turno de desenho.'
        );
      }
      void this.broadcastDesenhoUpdate(roomId);
      return await this.loadDesenhoSnapshot(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível iniciar o turno de desenho.');
    }
  }

  async addDesenhoElement(
    roomId: string,
    drawerId: string,
    element: DrawingElement
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.addDesenhoElement(roomId, drawerId, element);
    }
    try {
      const client = this.getClient();
      const { data, error } = await client.rpc('desenho_append_element', {
        p_room_id: roomId,
        p_element: element,
      });
      if (error) {
        this.mapDesenhoRpcError(
          error.message,
          'Não foi possível enviar o elemento desenhado.'
        );
      }

      const rpcPayload = (data ?? {}) as { version?: number };
      const delta: DesenhoCanvasDeltaPayload = {
        roomId,
        senderId: drawerId,
        op: 'append',
        element,
        version: rpcPayload.version,
      };
      void this.broadcastDesenhoCanvasDelta(delta);

      const cached = this.desenhoRoomCache.get(roomId);
      if (cached) {
        const updated = this.applyDesenhoCanvasDelta(cached, delta);
        this.desenhoRoomCache.set(roomId, updated);
        return updated;
      }
      return await this.loadDesenhoSnapshot(roomId, drawerId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível enviar o elemento desenhado.');
    }
  }

  async undoDesenhoElement(
    roomId: string,
    drawerId: string
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.undoDesenhoElement(roomId, drawerId);
    }
    try {
      const client = this.getClient();
      const { data, error } = await client.rpc('desenho_undo_element', {
        p_room_id: roomId,
      });
      if (error) {
        this.mapDesenhoRpcError(
          error.message,
          'Não foi possível desfazer o último traço.'
        );
      }

      const rpcPayload = (data ?? {}) as { version?: number };
      const delta: DesenhoCanvasDeltaPayload = {
        roomId,
        senderId: drawerId,
        op: 'undo',
        version: rpcPayload.version,
      };
      void this.broadcastDesenhoCanvasDelta(delta);

      const cached = this.desenhoRoomCache.get(roomId);
      if (cached) {
        const updated = this.applyDesenhoCanvasDelta(cached, delta);
        this.desenhoRoomCache.set(roomId, updated);
        return updated;
      }
      return await this.loadDesenhoSnapshot(roomId, drawerId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível desfazer o último traço.');
    }
  }

  async clearDesenhoCanvas(
    roomId: string,
    drawerId: string
  ): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.clearDesenhoCanvas(roomId, drawerId);
    }
    try {
      const client = this.getClient();
      const { data, error } = await client.rpc('desenho_clear_canvas', {
        p_room_id: roomId,
      });
      if (error) {
        this.mapDesenhoRpcError(
          error.message,
          'Não foi possível limpar a folha de desenho.'
        );
      }

      const rpcPayload = (data ?? {}) as { version?: number };
      const delta: DesenhoCanvasDeltaPayload = {
        roomId,
        senderId: drawerId,
        op: 'clear',
        version: rpcPayload.version,
      };
      void this.broadcastDesenhoCanvasDelta(delta);

      const cached = this.desenhoRoomCache.get(roomId);
      if (cached) {
        const updated = this.applyDesenhoCanvasDelta(cached, delta);
        this.desenhoRoomCache.set(roomId, updated);
        return updated;
      }
      return await this.loadDesenhoSnapshot(roomId, drawerId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível limpar a folha de desenho.');
    }
  }

  async submitDesenhoGuess(
    roomId: string,
    playerId: string,
    text: string
  ): Promise<SubmitDesenhoGuessResult> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.submitDesenhoGuess(roomId, playerId, text);
    }
    try {
      const client = this.getClient();
      const { data, error } = await client.rpc('desenho_submit_guess', {
        p_room_id: roomId,
        p_text: text.trim(),
      });
      if (error) {
        throw new ValidationError(error.message);
      }
      const payload = (data ?? {}) as {
        isCorrect?: boolean;
        isClose?: boolean;
        pointsAwarded?: number;
      };
      void this.broadcastDesenhoUpdate(roomId);
      const room = await this.loadDesenhoSnapshot(roomId, playerId);
      return {
        room,
        isCorrect: Boolean(payload.isCorrect),
        isClose: Boolean(payload.isClose),
        pointsAwarded: payload.pointsAwarded ?? 0,
      };
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível enviar o palpite.');
    }
  }

  async finishDesenhoTurn(roomId: string): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.finishDesenhoTurn(roomId);
    }
    try {
      const client = this.getClient();
      const { error } = await client
        .from('rooms')
        .update({ phase: 'turn_summary', phase_ends_at: null })
        .eq('id', roomId)
        .eq('phase', 'drawing');
      if (error) {
        throw new DataSourceError(error.message);
      }
      void this.broadcastDesenhoUpdate(roomId);
      return await this.loadDesenhoSnapshot(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível encerrar o turno de desenho.');
    }
  }

  async finishDesenhoMatch(roomId: string): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.finishDesenhoMatch(roomId);
    }
    try {
      const client = this.getClient();
      const { error } = await client
        .from('rooms')
        .update({ phase: 'finished', status: 'finished', phase_ends_at: null })
        .eq('id', roomId);
      if (error) {
        throw new DataSourceError(error.message);
      }
      void this.broadcastDesenhoUpdate(roomId);
      return await this.loadDesenhoSnapshot(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível encerrar a partida.');
    }
  }

  async restartDesenhoLobby(roomId: string): Promise<DesenhoRoom> {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.restartDesenhoLobby(roomId);
    }
    try {
      const client = this.getClient();
      const { data: roomRow } = await client
        .from('rooms')
        .select('config')
        .eq('id', roomId)
        .single();
      const rawConfig = ((roomRow?.config ?? {}) as Record<string, unknown>);
      await client
        .from('room_players')
        .update({ score: 0 })
        .eq('room_id', roomId);
      const { error } = await client
        .from('rooms')
        .update({
          phase: 'lobby',
          status: 'lobby',
          current_round: 1,
          phase_ends_at: null,
          config: {
            ...rawConfig,
            drawerOrder: [],
            currentDrawerIndex: 0,
            currentDrawerId: null,
            currentCardCategory: null,
            usedCardIds: [],
            elements: [],
            guessedPlayerIds: [],
            drawingScoresByUserId: {},
            firstGuessCountsByUserId: {},
          },
        })
        .eq('id', roomId);
      if (error) {
        throw new DataSourceError(error.message);
      }
      void this.broadcastDesenhoUpdate(roomId);
      return await this.loadDesenhoSnapshot(roomId);
    } catch (err: unknown) {
      this.wrapError(err, 'Não foi possível reiniciar o lobby.');
    }
  }

  subscribeToDesenhoRoom(
    roomId: string,
    onRoomUpdated: (room: DesenhoRoom) => void
  ): () => void {
    this.ensureCredentials();
    if (this.delegateService) {
      return this.delegateService.subscribeToDesenhoRoom(roomId, onRoomUpdated);
    }

    const client = this.getClient();
    const channelName = `desenho-room-${roomId}`;
    const previousChannel = this.activeChannels.get(channelName);
    if (previousChannel) {
      this.activeChannels.delete(channelName);
      void client.removeChannel(previousChannel);
    }

    let latestSeq = 0;
    const refresh = () => {
      const seq = ++latestSeq;
      void this.loadDesenhoSnapshot(roomId)
        .then((snapshot) => {
          if (seq === latestSeq) {
            onRoomUpdated(snapshot);
          }
        })
        .catch(() => {
          // Ignora falhas transitórias de rede em background.
        });
    };

    const handleRoomChange = (payload: { new?: Record<string, unknown> }) => {
      const cached = this.desenhoRoomCache.get(roomId);
      const nextRow = payload?.new;
      const incomingVersion =
        typeof nextRow?.version === 'number' ? nextRow.version : undefined;
      const incomingPhase =
        typeof nextRow?.phase === 'string' ? nextRow.phase : undefined;
      if (
        cached &&
        typeof incomingVersion === 'number' &&
        incomingVersion <= cached.version &&
        (!incomingPhase || incomingPhase === cached.phase)
      ) {
        return;
      }
      refresh();
    };

    const handleCanvasDelta = (message: { payload?: unknown }) => {
      const delta = message?.payload as DesenhoCanvasDeltaPayload | undefined;
      if (!delta || delta.roomId !== roomId) {
        return;
      }
      if (this.cachedUserId && delta.senderId === this.cachedUserId) {
        return;
      }
      const cached = this.desenhoRoomCache.get(roomId);
      if (cached && cached.phase === 'drawing') {
        const updated = this.applyDesenhoCanvasDelta(cached, delta);
        this.desenhoRoomCache.set(roomId, updated);
        onRoomUpdated(updated);
        return;
      }
      refresh();
    };

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        handleRoomChange
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${roomId}`,
        },
        refresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'desenho_guesses',
          filter: `room_id=eq.${roomId}`,
        },
        refresh
      )
      .on('broadcast', { event: 'canvas_delta' }, handleCanvasDelta)
      .on('broadcast', { event: 'room_updated' }, refresh)
      .subscribe((status?: string) => {
        if (status === 'SUBSCRIBED') {
          refresh();
        }
      });

    this.activeChannels.set(channelName, channel);

    const cloudflareUnsubscribe = this.realtimeClient?.isSupported()
      ? this.realtimeClient.subscribeRoom(
          roomId,
          'desenho',
          this.cachedUserId ?? 'anon',
          (event) => {
            if (event.event === 'canvas_delta') {
              handleCanvasDelta({ payload: event.payload });
              return;
            }
            refresh();
          }
        )
      : undefined;

    return () => {
      cloudflareUnsubscribe?.();
      if (this.activeChannels.get(channelName) === channel) {
        this.activeChannels.delete(channelName);
      }
      void client.removeChannel(channel);
    };
  }
}
