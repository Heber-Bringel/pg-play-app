import { DurableObject } from 'cloudflare:workers';
import {
  advanceTallyColumn,
  advanceToNextRound,
  createAdedonhaRoom,
  joinAdedonhaRoom,
  judgeSubmission,
  leaveAdedonhaRoom,
  openRoundFilling,
  raiseDoubt,
  removeAdedonhaPlayer,
  restartAdedonhaMatch,
  spinAlphabetRoulette,
  startTallyPhase,
  submitPlayerAnswers,
  triggerAdedonhaStop,
  updateAdedonhaColumns,
  updateAdedonhaConfig,
} from './adedonhaEngine';
import {
  advanceCidadeDormeNightTurnState,
  createCidadeDormeState,
  joinCidadeDormeState,
  leaveCidadeDormeState,
  markCidadeDormePlayerReadyState,
  projectCidadeDormeForViewer,
  resolveCidadeDormeDawnState,
  saveCidadeDormeRoomState,
  startCidadeDormeMatchState,
  submitCidadeDormeNightActionState,
  submitCidadeDormeVoteState,
  tallyCidadeDormeVotesState,
  updateCidadeDormeConfigState,
} from './cidadeDormeEngine';
import {
  addDesenhoElementState,
  clearDesenhoCanvasState,
  createDesenhoState,
  finishDesenhoMatchState,
  finishDesenhoTurnState,
  joinDesenhoState,
  leaveDesenhoState,
  nudgeDesenhoDrawerState,
  projectDesenhoForViewer,
  restartDesenhoLobbyState,
  startDesenhoTurnState,
  submitDesenhoGuessState,
  undoDesenhoElementState,
  updateDesenhoConfigState,
} from './desenhoEngine';
import {
  type AdedonhaConfig,
  type AdedonhaPhase,
  type AdedonhaRoom,
  type AdedonhaStopReason,
  type AdedonhaSubmission,
  type AdedonhaTallyVerdict,
  type CidadeDormeConfig,
  type CidadeDormeInternalState,
  type CidadeDormePhase,
  type CidadeDormeRole,
  type CidadeDormeRoom,
  type DesenhoCategory,
  type DesenhoConfig,
  type DesenhoInternalState,
  type DesenhoTurnEndReason,
  type DrawingElement,
  type GameType,
  RoomEngineError,
  type StartDesenhoTurnInput,
} from './roomTypes';
import { authorizeRoomAction } from './roomAuth';
import { collectConnectedPlayerIds } from './roomPresence';

const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas sem atividade
/** Código de fechamento do WebSocket que indica sala encerrada (sem reconexão). */
const ROOM_CLOSED_WS_CODE = 4404;
/** Código de fechamento do WebSocket quando o jogador foi removido pelo Moderador. */
const PLAYER_KICKED_WS_CODE = 4403;
const KICKED_TOKEN_SENTINEL = '__kicked__';
const GUEST_VIEWER_TAG = 'guest';

const GAME_LABELS: Record<GameType, string> = {
  adedonha: 'Adedonha',
  cidade_dorme: 'Cidade Dorme',
  desenho: 'Desenho Relâmpago',
};

type StoredRecord = {
  gameType: GameType;
  state: AdedonhaRoom | CidadeDormeInternalState | DesenhoInternalState;
  tokens: Record<string, string>; // playerToken -> playerId
};

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export class MultiplayerRoomDO extends DurableObject {
  constructor(state: DurableObjectState, env: Record<string, unknown>) {
    super(state, env as never);
    this.ctx.blockConcurrencyWhile(async () => {
      this.ensureSchema();
    });
  }

  /**
   * Cria a tabela da sala. Precisa ser chamada de novo após `deleteAll()`,
   * que em Durable Objects com SQLite apaga também as tabelas.
   */
  private ensureSchema(): void {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS room_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        game_type TEXT NOT NULL,
        state_json TEXT NOT NULL,
        tokens_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `);
  }

  private roomOf(record: StoredRecord): { hostId: string; players: { id: string }[] } {
    if (record.gameType === 'adedonha') {
      return record.state as AdedonhaRoom;
    }
    return (record.state as CidadeDormeInternalState | DesenhoInternalState).room;
  }

  /** Remove tokens de jogadores que saíram ou marca os expulsos para feedback claro. */
  private pruneTokens(record: StoredRecord, markAsKicked = false): void {
    const activeIds = new Set(this.roomOf(record).players.map((p) => p.id));
    const removedIds = new Set<string>();

    for (const [token, playerId] of Object.entries(record.tokens)) {
      if (playerId === KICKED_TOKEN_SENTINEL) continue;
      if (!activeIds.has(playerId)) {
        removedIds.add(playerId);
        if (markAsKicked) {
          record.tokens[token] = KICKED_TOKEN_SENTINEL;
        } else {
          delete record.tokens[token];
        }
      }
    }

    if (markAsKicked && removedIds.size > 0) {
      const reason = 'Você foi removido da sala pelo Moderador.';
      for (const ws of this.ctx.getWebSockets()) {
        const tags = this.ctx.getTags(ws);
        const viewerId = tags[0];
        if (viewerId && removedIds.has(viewerId)) {
          try {
            ws.send(JSON.stringify({ type: 'player_kicked', reason }));
            ws.close(PLAYER_KICKED_WS_CODE, 'player_kicked');
          } catch {
            // Socket já fechado será limpo pelo runtime
          }
        }
      }
    }
  }

  /** Avisa os sockets conectados, encerra-os e apaga todo o estado da sala. */
  private async destroyRoom(reason: string): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(JSON.stringify({ type: 'room_closed', reason }));
        ws.close(ROOM_CLOSED_WS_CODE, reason);
      } catch {
        // Socket já fechado será limpo pelo runtime
      }
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.ensureSchema();
  }

  private loadRecord(): StoredRecord | null {
    const rows = this.ctx.storage.sql
      .exec<{
        game_type: string;
        state_json: string;
        tokens_json: string;
      }>('SELECT game_type, state_json, tokens_json FROM room_state WHERE id = 1')
      .toArray();
    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      gameType: row.game_type as GameType,
      state: JSON.parse(row.state_json),
      tokens: JSON.parse(row.tokens_json),
    };
  }

  private saveRecord(record: StoredRecord): void {
    const now = Date.now();
    this.ctx.storage.sql.exec(
      `INSERT INTO room_state (id, game_type, state_json, tokens_json, updated_at)
       VALUES (1, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         game_type = excluded.game_type,
         state_json = excluded.state_json,
         tokens_json = excluded.tokens_json,
         updated_at = excluded.updated_at`,
      record.gameType,
      JSON.stringify(record.state),
      JSON.stringify(record.tokens),
      now
    );
  }

  private async scheduleCleanupAlarm(): Promise<void> {
    await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }

  private getConnectedPlayerIds(excludeWs?: WebSocket): Set<string> {
    const entries = this.ctx.getWebSockets().map((ws) => ({
      id: this.ctx.getTags(ws)[0],
      isExcluded: Boolean(excludeWs && ws === excludeWs),
    }));
    return collectConnectedPlayerIds(entries, GUEST_VIEWER_TAG);
  }

  private projectForViewer(
    record: StoredRecord,
    viewerId?: string,
    connectedIds?: Set<string>
  ): unknown {
    const activeIds = connectedIds ?? this.getConnectedPlayerIds();
    if (record.gameType === 'adedonha') {
      const { departedPlayersByNickname: _departed, ...publicRoom } =
        record.state as AdedonhaRoom;
      return {
        ...publicRoom,
        players: publicRoom.players.map((p) => ({
          ...p,
          isConnected: activeIds.has(p.id),
        })),
      };
    }
    if (record.gameType === 'cidade_dorme') {
      const projected = projectCidadeDormeForViewer(
        record.state as CidadeDormeInternalState,
        viewerId
      );
      return {
        ...projected,
        players: projected.players.map((p) => ({
          ...p,
          isConnected: activeIds.has(p.id),
        })),
      };
    }
    const projected = projectDesenhoForViewer(
      record.state as DesenhoInternalState,
      viewerId
    );
    return {
      ...projected,
      players: projected.players.map((p) => ({
        ...p,
        isConnected: activeIds.has(p.id),
      })),
    };
  }

  private broadcastRoom(
    record: StoredRecord,
    options?: {
      skipRecipientWs?: WebSocket;
      excludeFromPresenceWs?: WebSocket;
    }
  ): void {
    const sockets = this.ctx.getWebSockets();
    const connectedIds = this.getConnectedPlayerIds(
      options?.excludeFromPresenceWs
    );
    for (const ws of sockets) {
      if (options?.skipRecipientWs && ws === options.skipRecipientWs) continue;
      if (
        options?.excludeFromPresenceWs &&
        ws === options.excludeFromPresenceWs
      ) {
        continue;
      }
      const tags = this.ctx.getTags(ws);
      const viewerId = tags[0] === GUEST_VIEWER_TAG ? undefined : tags[0];
      const projected = this.projectForViewer(record, viewerId, connectedIds);
      try {
        ws.send(JSON.stringify({ type: 'room_update', room: projected }));
      } catch {
        // Socket já fechado será limpo pelo runtime
      }
    }
  }

  private isKickedToken(
    token: string | undefined,
    record: StoredRecord
  ): boolean {
    const cleanToken = token?.trim();
    if (!cleanToken) return false;
    return record.tokens[cleanToken] === KICKED_TOKEN_SENTINEL;
  }

  private authenticatePlayer(
    request: Request,
    record: StoredRecord
  ): string | undefined {
    const token = request.headers.get('X-Player-Token')?.trim();
    if (!token) return undefined;
    const playerId = record.tokens[token];
    if (!playerId || playerId === KICKED_TOKEN_SENTINEL) return undefined;
    return playerId;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (request.method === 'POST' && path === '/create') {
        const existing = this.loadRecord();
        if (existing) {
          return jsonRes(
            { error: 'Já existe uma sala ativa com este código.', code: 'conflict' },
            409
          );
        }

        const body = (await request.json().catch(() => null)) as {
          gameType: GameType;
          code: string;
          hostNickname: string;
          initialColumns?: string[];
          initialCategories?: DesenhoCategory[];
        } | null;

        if (!body) {
          return jsonRes(
            {
              error: 'Não foi possível ler os dados enviados. Tente novamente.',
              code: 'validation',
            },
            400
          );
        }

        const hostId = `player-${crypto.randomUUID()}`;
        const playerToken = crypto.randomUUID();
        let state: StoredRecord['state'];

        if (body.gameType === 'adedonha') {
          state = createAdedonhaRoom(
            body.code,
            hostId,
            body.hostNickname,
            body.initialColumns
          );
        } else if (body.gameType === 'cidade_dorme') {
          state = createCidadeDormeState(body.code, hostId, body.hostNickname);
        } else if (body.gameType === 'desenho') {
          state = createDesenhoState(
            body.code,
            hostId,
            body.hostNickname,
            body.initialCategories
          );
        } else {
          return jsonRes(
            {
              error: 'Esse jogo não foi reconhecido. Volte e escolha o jogo novamente.',
              code: 'validation',
            },
            400
          );
        }

        const record: StoredRecord = {
          gameType: body.gameType,
          state,
          tokens: { [playerToken]: hostId },
        };
        this.saveRecord(record);
        await this.scheduleCleanupAlarm();

        return jsonRes({
          room: this.projectForViewer(record, hostId),
          playerId: hostId,
          playerToken,
        });
      }

      const record = this.loadRecord();
      if (!record) {
        return jsonRes(
          { error: 'Sala não encontrada. Verifique o código PIN.', code: 'not_found' },
          404
        );
      }

      if (request.method === 'POST' && path === '/join') {
        const body = (await request.json().catch(() => null)) as {
          gameType: GameType;
          nickname: string;
        } | null;

        if (!body) {
          return jsonRes(
            {
              error: 'Não foi possível ler os dados enviados. Tente novamente.',
              code: 'validation',
            },
            400
          );
        }

        if (body.gameType !== record.gameType) {
          return jsonRes(
            {
              error: `Este código PIN pertence a uma sala de ${GAME_LABELS[record.gameType]}. Abra esse jogo e entre por lá.`,
              code: 'wrong_game',
              actualGameType: record.gameType,
            },
            409
          );
        }

        // Sessão já existente (reload/reentrada com o mesmo aparelho): o token
        // identifica o jogador e retoma a participação sem criar duplicata.
        const existingToken = request.headers.get('X-Player-Token')?.trim();
        const existingPlayerId =
          existingToken && !this.isKickedToken(existingToken, record)
            ? this.authenticatePlayer(request, record)
            : undefined;
        if (
          existingToken &&
          existingPlayerId &&
          this.roomOf(record).players.some((p) => p.id === existingPlayerId)
        ) {
          return jsonRes({
            room: this.projectForViewer(record, existingPlayerId),
            playerId: existingPlayerId,
            playerToken: existingToken,
            resumed: true,
          });
        }

        const playerId = `player-${crypto.randomUUID()}`;
        const playerToken = crypto.randomUUID();

        if (record.gameType === 'adedonha') {
          const res = joinAdedonhaRoom(
            record.state as AdedonhaRoom,
            playerId,
            body.nickname
          );
          record.state = res.room;
        } else if (record.gameType === 'cidade_dorme') {
          const res = joinCidadeDormeState(
            record.state as CidadeDormeInternalState,
            playerId,
            body.nickname
          );
          record.state = res.state;
        } else {
          const res = joinDesenhoState(
            record.state as DesenhoInternalState,
            playerId,
            body.nickname
          );
          record.state = res.state;
        }

        record.tokens[playerToken] = playerId;
        this.saveRecord(record);
        await this.scheduleCleanupAlarm();
        this.broadcastRoom(record);

        return jsonRes({
          room: this.projectForViewer(record, playerId),
          playerId,
          playerToken,
        });
      }

      if (request.method === 'GET' && path === '/state') {
        const expectedGameType = url.searchParams.get('gameType');
        if (expectedGameType && expectedGameType !== record.gameType) {
          return jsonRes(
            {
              error: `Este código PIN pertence a uma sala de ${GAME_LABELS[record.gameType]}. Abra esse jogo e entre por lá.`,
              code: 'wrong_game',
              actualGameType: record.gameType,
            },
            409
          );
        }
        const rawToken = request.headers.get('X-Player-Token')?.trim();
        if (this.isKickedToken(rawToken, record)) {
          return jsonRes(
            {
              error: 'Você foi removido da sala pelo Moderador.',
              code: 'player_kicked',
            },
            403
          );
        }
        // A identidade vem só do token: `viewerPlayerId` na URL é ignorado (RNF11).
        const viewerId = this.authenticatePlayer(request, record);
        return jsonRes({ room: this.projectForViewer(record, viewerId) });
      }

      if (request.method === 'GET' && path === '/ws') {
        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
          return jsonRes(
            {
              error: 'Não foi possível iniciar a conexão em tempo real.',
              code: 'validation',
            },
            426
          );
        }
        // A identidade vem só do token; sem token válido o socket é de convidado (RNF11).
        const token = url.searchParams.get('token')?.trim();
        if (this.isKickedToken(token, record)) {
          return jsonRes(
            {
              error: 'Você foi removido da sala pelo Moderador.',
              code: 'player_kicked',
            },
            403
          );
        }
        const viewerId = (token && record.tokens[token]) || GUEST_VIEWER_TAG;

        const pair = new WebSocketPair();
        const [client, server] = Object.values(pair);
        this.ctx.acceptWebSocket(server, [viewerId]);
        const connectedIds =
          record.gameType === 'adedonha'
            ? this.getConnectedPlayerIds()
            : undefined;
        server.send(
          JSON.stringify({
            type: 'room_update',
            room: this.projectForViewer(record, viewerId, connectedIds),
          })
        );
        if (viewerId !== GUEST_VIEWER_TAG) {
          this.broadcastRoom(record, { skipRecipientWs: server });
        }
        return new Response(null, { status: 101, webSocket: client });
      }

      if (request.method === 'POST' && path.startsWith('/actions/')) {
        const action = path.slice('/actions/'.length);
        const rawToken = request.headers.get('X-Player-Token')?.trim();
        if (this.isKickedToken(rawToken, record)) {
          return jsonRes(
            {
              error: 'Você foi removido da sala pelo Moderador.',
              code: 'player_kicked',
            },
            403
          );
        }
        const body = (await request.json().catch(() => ({}))) as Record<
          string,
          unknown
        >;
        const room = this.roomOf(record);
        const actorId = authorizeRoomAction({
          gameType: record.gameType,
          action,
          body,
          actorId: this.authenticatePlayer(request, record),
          hostId: room.hostId,
          playerIds: room.players.map((p) => p.id),
        });

        const responsePayload = await this.handleAction(
          record,
          action,
          body,
          actorId
        );
        return jsonRes(responsePayload);
      }

      return jsonRes(
        {
          error:
            'Não foi possível encontrar esta sala. Confira o código PIN e tente novamente.',
          code: 'not_found',
        },
        404
      );
    } catch (err) {
      if (err instanceof RoomEngineError) {
        return jsonRes({ error: err.message, code: err.code }, err.status);
      }
      return jsonRes(
        {
          error:
            'Não foi possível concluir a ação na sala agora. Tente novamente em instantes.',
          code: 'internal',
        },
        500
      );
    }
  }

  private async handleAction(
    record: StoredRecord,
    action: string,
    body: Record<string, unknown>,
    actorId: string
  ): Promise<unknown> {
    if (record.gameType === 'adedonha') {
      const room = record.state as AdedonhaRoom;
      let next: AdedonhaRoom | null = room;

      switch (action) {
        case 'leave':
          next = leaveAdedonhaRoom(room, actorId);
          break;
        case 'removePlayer':
          next = removeAdedonhaPlayer(room, String(body.playerId ?? ''));
          break;
        case 'updateColumns':
          next = updateAdedonhaColumns(room, body.columns as string[]);
          break;
        case 'updateConfig':
          next = updateAdedonhaConfig(
            room,
            body.partialConfig as Partial<Omit<AdedonhaConfig, 'columns'>>
          );
          break;
        case 'spinRoulette':
          next = spinAlphabetRoulette(room, String(body.drawnLetter ?? ''));
          break;
        case 'openFilling':
          next = openRoundFilling(
            room,
            body.expectedPhase as AdedonhaPhase | undefined
          );
          break;
        case 'submitAnswers':
          next = submitPlayerAnswers(
            room,
            actorId,
            (body.answers as Record<string, string>) ?? {}
          );
          break;
        case 'triggerStop':
          next = triggerAdedonhaStop(
            room,
            actorId,
            (body.reason === 'timeout' ? 'timeout' : 'stop') as AdedonhaStopReason
          );
          break;
        case 'startTally':
          next = startTallyPhase(
            room,
            body.classifiedSubmissions as AdedonhaSubmission[] | undefined,
            body.expectedPhase as AdedonhaPhase | undefined
          );
          break;
        case 'raiseDoubt':
          next = raiseDoubt(
            room,
            String(body.submissionId ?? ''),
            actorId
          );
          break;
        case 'judgeSubmission':
          next = judgeSubmission(
            room,
            String(body.submissionId ?? ''),
            body.verdict as AdedonhaTallyVerdict
          );
          break;
        case 'advanceTallyColumn':
          next = advanceTallyColumn(room);
          break;
        case 'advanceNextRound':
          next = advanceToNextRound(
            room,
            body.expectedPhase as AdedonhaPhase | undefined
          );
          break;
        case 'restartMatch':
          next = restartAdedonhaMatch(room);
          break;
        default:
          throw new RoomEngineError(
            'Esta ação não está disponível na Adedonha.',
            400
          );
      }

      if (next === null) {
        await this.destroyRoom('Sala encerrada.');
        return { deleted: true };
      }

      record.state = next;
      this.pruneTokens(record, action === 'removePlayer');
      this.saveRecord(record);
      await this.scheduleCleanupAlarm();
      this.broadcastRoom(record);
      return { room: this.projectForViewer(record, actorId) };
    }

    if (record.gameType === 'cidade_dorme') {
      const state = record.state as CidadeDormeInternalState;
      let next: CidadeDormeInternalState | null = state;

      switch (action) {
        case 'leave':
          next = leaveCidadeDormeState(
            state,
            actorId
          );
          break;
        case 'updateConfig':
          next = updateCidadeDormeConfigState(
            state,
            body.partialConfig as Partial<CidadeDormeConfig>
          );
          break;
        case 'saveRoom':
          next = saveCidadeDormeRoomState(state, body.room as CidadeDormeRoom);
          break;
        case 'startMatch':
          next = startCidadeDormeMatchState(
            state,
            body.assignedRolesByPlayerId as Record<string, CidadeDormeRole>,
            String(body.narratorCaption ?? '')
          );
          break;
        case 'markReady':
          next = markCidadeDormePlayerReadyState(
            state,
            actorId,
            body.options as {
              markCompanionsReady?: boolean;
              nightTurnEndsAt?: string | null;
              nightCaption?: string;
            }
          );
          break;
        case 'submitNightAction':
          next = submitCidadeDormeNightActionState(
            state,
            actorId,
            body.kind as 'night_assassin' | 'night_angel' | 'night_detective',
            (body.targetPlayerId as string | null) ?? null
          );
          break;
        case 'submitVote':
          next = submitCidadeDormeVoteState(
            state,
            actorId,
            String(body.targetPlayerIdOrSkip ?? 'skip')
          );
          break;
        case 'resolveDawn':
          next = resolveCidadeDormeDawnState(
            state,
            (body.debateEndsAt as string | null) ?? null
          );
          break;
        case 'advanceNightTurn':
          next = advanceCidadeDormeNightTurnState(
            state,
            body.options as {
              expectedPhase?: CidadeDormePhase;
              expectedRound?: number;
              nowMs?: number;
            }
          );
          break;
        case 'tallyVotes':
          next = tallyCidadeDormeVotesState(state);
          break;
        default:
          throw new RoomEngineError(
            'Esta ação não está disponível no Cidade Dorme.',
            400
          );
      }

      if (next === null) {
        await this.destroyRoom('Sala encerrada.');
        return { deleted: true };
      }

      record.state = next;
      this.pruneTokens(record, action === 'saveRoom');
      this.saveRecord(record);
      await this.scheduleCleanupAlarm();
      this.broadcastRoom(record);
      return { room: this.projectForViewer(record, actorId) };
    }

    // Desenho Relâmpago
    const state = record.state as DesenhoInternalState;
    let next: DesenhoInternalState | null = state;
    let extraResult: Record<string, unknown> | undefined;

    switch (action) {
      case 'leave':
        next = leaveDesenhoState(state, actorId);
        break;
      case 'updateConfig':
        next = updateDesenhoConfigState(
          state,
          body.partialConfig as Partial<DesenhoConfig>
        );
        break;
      case 'startTurn':
        next = startDesenhoTurnState(state, body.input as StartDesenhoTurnInput);
        break;
      case 'addElement':
        next = addDesenhoElementState(
          state,
          actorId,
          body.element as DrawingElement
        );
        break;
      case 'undoElement':
        next = undoDesenhoElementState(
          state,
          actorId
        );
        break;
      case 'clearCanvas':
        next = clearDesenhoCanvasState(
          state,
          actorId
        );
        break;
      case 'submitGuess': {
        const res = submitDesenhoGuessState(
          state,
          actorId,
          String(body.text ?? '')
        );
        next = res.state;
        extraResult = {
          isCorrect: res.result.isCorrect,
          isClose: res.result.isClose,
          pointsAwarded: res.result.pointsAwarded,
        };
        break;
      }
      case 'nudgeDrawer':
        next = nudgeDesenhoDrawerState(state, actorId);
        break;
      case 'finishTurn':
        next = finishDesenhoTurnState(
          state,
          body.reason as DesenhoTurnEndReason | undefined
        );
        break;
      case 'finishMatch':
        next = finishDesenhoMatchState(state);
        break;
      case 'restartLobby':
        next = restartDesenhoLobbyState(state);
        break;
      default:
        throw new RoomEngineError(
          'Esta ação não está disponível no Desenho Relâmpago.',
          400
        );
    }

    if (next === null) {
      await this.destroyRoom('Sala encerrada.');
      return { deleted: true };
    }

    record.state = next;
    this.pruneTokens(record);
    this.saveRecord(record);
    await this.scheduleCleanupAlarm();
    this.broadcastRoom(record);
    return {
      room: this.projectForViewer(record, actorId),
      ...extraResult,
    };
  }

  private handleSocketDisconnected(ws: WebSocket): void {
    const viewerId = this.ctx.getTags(ws)[0];
    if (!viewerId || viewerId === GUEST_VIEWER_TAG) return;
    const stillConnected = this.ctx
      .getWebSockets(viewerId)
      .some((other) => other !== ws);
    if (stillConnected) return;
    const record = this.loadRecord();
    if (!record) return;
    this.broadcastRoom(record, { excludeFromPresenceWs: ws });
  }

  webSocketClose(ws: WebSocket): void {
    this.handleSocketDisconnected(ws);
  }

  webSocketError(ws: WebSocket): void {
    this.handleSocketDisconnected(ws);
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    if (typeof message !== 'string') return;
    try {
      const parsed = JSON.parse(message) as { type?: string };
      if (parsed.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    } catch {
      // Ignora mensagens inválidas
    }
  }

  async alarm(): Promise<void> {
    await this.destroyRoom('Sala encerrada por inatividade.');
  }
}
