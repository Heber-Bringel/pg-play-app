import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CidadeDormeActionKind,
  CidadeDormeConfig,
  CidadeDormeDetectiveVerdict,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import { DataSourceError, ValidationError } from '@/model/errors';
import type { ICidadeDormeRoomService } from '@/model/services/iCidadeDormeRoomService';
import type { IMultiplayerSessionService } from '@/model/services/iMultiplayerSessionService';
import type { IRealtimeChannelService } from '@/model/services/iRealtimeChannelService';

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

export class SupabaseCidadeDormeRoomService implements ICidadeDormeRoomService {
  private readonly sessionService: IMultiplayerSessionService;
  private readonly getClient: () => SupabaseClient;
  private readonly realtimeClient?: IRealtimeChannelService;
  private activeChannels: Map<string, ReturnType<SupabaseClient['channel']>> =
    new Map();
  private cidadeDormeRoomCache: Map<string, CidadeDormeRoom> = new Map();

  constructor(
    sessionService: IMultiplayerSessionService,
    getClient: () => SupabaseClient,
    realtimeClient?: IRealtimeChannelService
  ) {
    this.sessionService = sessionService;
    this.getClient = getClient;
    this.realtimeClient = realtimeClient;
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
    const phase = (row.phase ||
      raw.phase ||
      'lobby') as CidadeDormeRoom['phase'];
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
      }
    );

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
        if (
          secret.secret_role === 'assassino' &&
          secret.user_id !== viewerId
        ) {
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
    const cachedUserId = this.sessionService.getCachedUserId();
    this.realtimeClient?.publishRoomUpdated(
      roomId,
      'cidade-dorme',
      cachedUserId ?? undefined,
      {
        event: 'room_updated',
        payload: {
          roomId,
          version: snapshot?.version,
          phase: snapshot?.phase,
          senderId: cachedUserId,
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
            senderId: cachedUserId,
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
    this.sessionService.ensureCredentials();

    const targetId = roomId ?? this.sessionService.getActiveRoomId();
    if (!targetId) {
      throw new DataSourceError(
        'Nenhuma sala de Cidade Dorme ativa. Crie uma sala ou informe o PIN.'
      );
    }

    try {
      const client = this.getClient();
      const authenticatedUserId =
        await this.sessionService.ensureAuthenticatedUserId();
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
          this.sessionService.setActiveRoomId(targetId);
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
      const viewerSecret = secretRows.find(
        (s) => s.user_id === effectiveViewerId
      );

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

      this.sessionService.setActiveRoomId(targetId);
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
      return this.sessionService.wrapError(
        err,
        'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      const userId = await this.sessionService.ensureAuthenticatedUserId();
      const code = this.sessionService.generatePinCode();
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

      this.sessionService.setActiveRoomId(roomId);
      return await this.getCidadeDormeRoom(roomId);
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.'
      );
    }
  }

  async joinCidadeDormeRoom(
    code: string,
    nickname: string
  ): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      let userId = await this.sessionService.ensureAuthenticatedUserId();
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
        userId = await this.sessionService.rotateAnonymousUserId();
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

      this.sessionService.setActiveRoomId(targetRoom.id);
      const snapshot = await this.getCidadeDormeRoom(targetRoom.id);
      this.notifyCidadeDormeRoomBroadcast(targetRoom.id);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível entrar na sala de Cidade Dorme.'
      );
    }
  }

  async leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void> {
    this.sessionService.ensureCredentials();

    if (this.sessionService.getActiveRoomId() === roomId) {
      this.sessionService.setActiveRoomId(null);
    }
    this.cidadeDormeRoomCache.delete(roomId);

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
    this.sessionService.ensureCredentials();

    try {
      const client = this.getClient();
      await this.sessionService.ensureAuthenticatedUserId();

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
      return this.sessionService.wrapError(
        err,
        'Não foi possível atualizar as configurações da sala.'
      );
    }
  }

  async saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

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

      this.sessionService.setActiveRoomId(room.id);
      const snapshot = await this.getCidadeDormeRoom(room.id);
      this.notifyCidadeDormeRoomBroadcast(room.id, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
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
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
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

      this.sessionService.setActiveRoomId(roomId);
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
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
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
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
      this.sessionService.setActiveRoomId(roomId);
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
      return this.sessionService.wrapError(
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
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_submit_night_action',
        {
          p_room_id: roomId,
          p_kind: kind,
          p_target_id: targetPlayerId,
        },
        'Não foi possível registrar a ação noturna.'
      );
      this.sessionService.setActiveRoomId(roomId);
      return await this.getCidadeDormeRoom(roomId, actorPlayerId);
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível registrar a ação noturna.'
      );
    }
  }

  async submitCidadeDormeVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_cast_vote',
        {
          p_room_id: roomId,
          p_target_id: targetPlayerIdOrSkip,
        },
        'Não foi possível registrar seu voto secreto.'
      );
      this.sessionService.setActiveRoomId(roomId);
      const snapshot = await this.getCidadeDormeRoom(roomId, voterPlayerId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível registrar seu voto secreto.'
      );
    }
  }

  async resolveCidadeDormeDawn(
    roomId: string,
    options?: {
      debateEndsAt?: string | null;
    }
  ): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_resolve_dawn',
        {
          p_room_id: roomId,
          p_debate_ends_at: options?.debateEndsAt ?? null,
        },
        'Não foi possível apurar o amanhecer da cidade.'
      );
      this.sessionService.setActiveRoomId(roomId);
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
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
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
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
      this.sessionService.setActiveRoomId(roomId);
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId, snapshot);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível avançar o turno da noite.'
      );
    }
  }

  async tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom> {
    this.sessionService.ensureCredentials();

    try {
      await this.sessionService.ensureAuthenticatedUserId();
      await this.invokeCidadeDormeRpc(
        'cidade_dorme_tally_votes',
        {
          p_room_id: roomId,
        },
        'Não foi possível apurar os votos da cidade.'
      );
      this.sessionService.setActiveRoomId(roomId);
      const snapshot = await this.getCidadeDormeRoom(roomId);
      this.notifyCidadeDormeRoomBroadcast(roomId);
      return snapshot;
    } catch (err: unknown) {
      return this.sessionService.wrapError(
        err,
        'Não foi possível apurar os votos da cidade.'
      );
    }
  }

  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void
  ): () => void {
    this.sessionService.ensureCredentials();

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
      const cachedUserId = this.sessionService.getCachedUserId();
      if (msg?.senderId && cachedUserId && msg.senderId === cachedUserId) {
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
          this.sessionService.getCachedUserId() ?? 'anon',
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
}
