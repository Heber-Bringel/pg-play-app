import type { SupabaseClient } from '@supabase/supabase-js';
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
} from '@/model/entities/multiplayerSession';
import {
  ConflictError,
  DataSourceError,
  ValidationError,
} from '@/model/errors';
import type { IAdedonhaRoomService } from '@/model/services/iAdedonhaRoomService';
import type { IMultiplayerSessionService } from '@/model/services/iMultiplayerSessionService';
import type { IRealtimeChannelService } from '@/model/services/iRealtimeChannelService';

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
  score: number;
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

const DEFAULT_COLUMNS: string[] = [
  'Personagem Bíblico',
  'Livro da Bíblia',
  'Cidade, Monte ou Rio Bíblico',
];

export class SupabaseAdedonhaRoomService implements IAdedonhaRoomService {
  private readonly sessionService: IMultiplayerSessionService;
  private readonly getClient: () => SupabaseClient;
  private readonly realtimeClient?: IRealtimeChannelService;
  private activeChannels: Map<string, ReturnType<SupabaseClient['channel']>> =
    new Map();
  private adedonhaRoomCache: Map<string, AdedonhaRoom> = new Map();

  constructor(
    sessionService: IMultiplayerSessionService,
    getClient: () => SupabaseClient,
    realtimeClient?: IRealtimeChannelService
  ) {
    this.sessionService = sessionService;
    this.getClient = getClient;
    this.realtimeClient = realtimeClient;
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
      currentLetter:
        trimmedLetter && trimmedLetter.length > 0 ? trimmedLetter : null,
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
      this.sessionService.getCachedUserId() ?? undefined,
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

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void
  ): () => void {
    this.sessionService.ensureCredentials();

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
          this.sessionService.getCachedUserId() ?? 'anon',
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
    this.sessionService.ensureCredentials();

    const targetId = roomId ?? this.sessionService.getActiveRoomId();
    if (!targetId) {
      throw new DataSourceError(
        'Nenhuma sala ativa selecionada. Crie uma sala ou informe o código PIN.'
      );
    }

    try {
      await this.sessionService.ensureAuthenticatedUserId();
      this.sessionService.setActiveRoomId(targetId);
      return await this.loadRoomSnapshot(targetId);
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async createAdedonhaRoom(
    hostNickname: string,
    initialColumns: string[] = DEFAULT_COLUMNS
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      const userId = await this.sessionService.ensureAuthenticatedUserId();
      const code = this.sessionService.generatePinCode();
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

      this.sessionService.setActiveRoomId(roomId);
      return await this.loadRoomSnapshot(roomId);
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async joinAdedonhaRoom(code: string, nickname: string): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      let userId = await this.sessionService.ensureAuthenticatedUserId();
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
        userId = await this.sessionService.rotateAnonymousUserId();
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

      this.sessionService.setActiveRoomId(targetRoom.id);
      return await this.loadRoomSnapshot(targetRoom.id);
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível entrar na sala agora. Confira o código e tente novamente.'
      );
    }
  }

  async leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void> {
    this.sessionService.ensureCredentials();

    if (this.sessionService.getActiveRoomId() === roomId) {
      this.sessionService.setActiveRoomId(null);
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
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao remover participante da sala.'
      );
    }
  }

  async updateAdedonhaColumns(
    roomId: string,
    columns: string[]
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao atualizar colunas da sala.'
      );
    }
  }

  async updateAdedonhaConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao atualizar configurações da sala.'
      );
    }
  }

  async spinAlphabetRoulette(
    roomId: string,
    drawnLetter: string
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao registrar letra sorteada.'
      );
    }
  }

  async openRoundFilling(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      const { roomRow } = await this.fetchRawRoomState(roomId);
      const duration = roomRow.config?.roundDurationSeconds ?? 90;
      const phaseEndsAt = new Date(Date.now() + duration * 1000).toISOString();

      let query = client
        .from('rooms')
        .update({
          phase: 'filling',
          status: 'playing',
          phase_ends_at: phaseEndsAt,
        })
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
      return this.sessionService.wrapError(
        err,
        'Falha ao iniciar preenchimento da rodada.'
      );
    }
  }

  async submitPlayerAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
              rpcError.message ||
                'Envio de respostas encerrado para esta rodada.',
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
      return this.sessionService.wrapError(
        err,
        'Falha ao enviar respostas da rodada.'
      );
    }
  }

  async triggerAdedonhaStop(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao registrar pedido de ADEDONHA.'
      );
    }
  }

  async startTallyPhase(
    roomId: string,
    classifiedSubmissions: AdedonhaSubmission[],
    _expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao iniciar fase de apuração.'
      );
    }
  }

  async raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
              rpcError.message ||
                'Não foi possível levantar dúvida nesta resposta.',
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
        ? target.doubt_user_ids.filter(
            (id): id is string => typeof id === 'string'
          )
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
      return this.sessionService.wrapError(
        err,
        'Falha ao registrar dúvida na resposta.'
      );
    }
  }

  async judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    points: number
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao registrar veredito do Moderador.'
      );
    }
  }

  async advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao avançar para a próxima coluna.'
      );
    }
  }

  async advanceToNextRound(
    roomId: string,
    _expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
      return this.sessionService.wrapError(
        err,
        'Falha ao iniciar próxima rodada.'
      );
    }
  }

  async restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom> {
    this.sessionService.ensureCredentials();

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
          throw new DataSourceError(
            'Falha ao zerar pontuações dos jogadores.'
          );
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
      return this.sessionService.wrapError(
        err,
        'Falha ao reiniciar partida.'
      );
    }
  }
}
