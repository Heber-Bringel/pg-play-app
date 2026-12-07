import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';
import type {
  AdedonhaConfig,
  AdedonhaPhase,
  AdedonhaRoom,
  AdedonhaSubmission,
  AdedonhaTallyVerdict,
  CidadeDormeConfig,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  DesenhoConfig,
  DesenhoRoom,
} from '@/model/entities/multiplayerSession';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  DomainError,
  ValidationError,
} from '@/model/errors';
import type {
  IMultiplayerRoomService,
  StartDesenhoTurnInput,
  SubmitDesenhoGuessResult,
} from '@/model/services/iMultiplayerRoomService';

export type CloudflareMultiplayerConfig = {
  baseUrl: string;
};

export type WebSocketLike = {
  readyState: number;
  send: (data: string) => void;
  close: () => void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: (() => void) | null;
};

export type WebSocketFactory = (url: string) => WebSocketLike | null;

type GameType = 'adedonha' | 'cidade_dorme' | 'desenho';

type SessionEntry = {
  playerId: string;
  token: string;
};

type ApiErrorPayload = {
  error?: string;
  code?: string;
};

const DEFAULT_TIMEOUT_MS = 12000;
const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000];

const TECHNICAL_JARGON_REGEX =
  /supabase|cloudflare|durable\s*object|\brpc\b|\banon\b|sess[ãa]o\s+an[ôo]nima|\bapi\b|em\s+mem[óo]ria|armazenamento|submiss[ãa]o|banco\s+de|\bstack\b|http\s*\d+|network\s*request\s*failed|failed\s*to\s*fetch|econnrefused/i;

function toFriendlyErrorMessage(
  rawMessage: string | undefined,
  status: number
): string {
  const cleaned = (rawMessage ?? '').trim();
  if (cleaned && !TECHNICAL_JARGON_REGEX.test(cleaned)) {
    return cleaned;
  }
  if (status === 404) {
    return 'Sala não encontrada. Confira o código PIN e tente novamente.';
  }
  if (status === 409) {
    return 'Outra pessoa atualizou a sala antes de você. Tente novamente.';
  }
  if (status === 401 || status === 403) {
    return 'Sua sessão nesta sala não foi reconhecida. Entre novamente com o código PIN.';
  }
  if (status === 400) {
    return 'Os dados informados não são válidos para esta ação.';
  }
  return 'Não foi possível conectar com a sala online agora. Verifique sua internet e tente novamente.';
}

function buildDomainErrorFromResponse(
  status: number,
  payload: ApiErrorPayload | null
): DomainError {
  const message = toFriendlyErrorMessage(payload?.error, status);
  if (status === 400 || payload?.code === 'validation') {
    return new ValidationError(message);
  }
  if (status === 401 || status === 403 || payload?.code === 'unauthorized') {
    return new AuthError(message);
  }
  if (status === 409 || payload?.code === 'conflict') {
    return new ConflictError(message);
  }
  return new DataSourceError(message);
}

function defaultWebSocketFactory(url: string): WebSocketLike | null {
  const WsCtor = (
    globalThis as {
      WebSocket?: new (url: string) => WebSocketLike;
    }
  ).WebSocket;
  if (typeof WsCtor !== 'function') return null;
  return new WsCtor(url);
}

export class CloudflareMultiplayerRoomService
  implements IMultiplayerRoomService
{
  private readonly baseUrl: string;
  private readonly fallbackTransport?: IMultiplayerRoomService;
  private readonly fetchFn: typeof fetch;
  private readonly webSocketFactory: WebSocketFactory;
  private readonly requestTimeoutMs: number;
  private readonly sessionsByRoom = new Map<string, SessionEntry>();
  private lastRoomId: string | null = null;

  constructor(
    config: CloudflareMultiplayerConfig = {
      baseUrl:
        process.env.EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL ??
        process.env.EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL ??
        '',
    },
    fallbackTransport?: IMultiplayerRoomService,
    fetchFn: typeof fetch = (...args) => fetch(...args),
    webSocketFactory: WebSocketFactory = defaultWebSocketFactory,
    requestTimeoutMs: number = DEFAULT_TIMEOUT_MS
  ) {
    this.baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
    this.fallbackTransport = fallbackTransport;
    this.fetchFn = fetchFn;
    this.webSocketFactory = webSocketFactory;
    this.requestTimeoutMs = requestTimeoutMs;
  }

  private ensureConfigured(): void {
    if (!this.baseUrl) {
      throw new AuthError(
        'A conexão online com as salas não está configurada neste aparelho.'
      );
    }
  }

  private saveSession(roomId: string, playerId: string, token: string): void {
    this.sessionsByRoom.set(roomId, { playerId, token });
    this.lastRoomId = roomId;
  }

  private resolveRoomId(roomId?: string): string {
    const resolved = (roomId ?? this.lastRoomId ?? '').trim();
    if (!resolved) {
      throw new ValidationError('Informe o código da sala para continuar.');
    }
    return resolved;
  }

  private async requestJson<T>(
    path: string,
    options: {
      method: 'GET' | 'POST';
      roomId?: string;
      body?: unknown;
    }
  ): Promise<T> {
    this.ensureConfigured();

    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.roomId) {
      const session = this.sessionsByRoom.get(options.roomId);
      if (session?.token) {
        headers['X-Player-Token'] = session.token;
      }
    }

    const controller =
      typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), this.requestTimeoutMs)
      : null;

    try {
      const response = await this.fetchFn(`${this.baseUrl}${path}`, {
        method: options.method,
        headers,
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller?.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (T & ApiErrorPayload)
        | null;

      if (!response.ok || !payload) {
        throw buildDomainErrorFromResponse(response.status, payload);
      }

      return payload;
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        throw err;
      }
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort/i.test(err.message));
      throw new DataSourceError(
        isAbort
          ? 'O servidor demorou para responder. Verifique sua internet e tente novamente.'
          : 'Não foi possível conectar com a sala online agora. Verifique sua internet e tente novamente.',
        { cause: err }
      );
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private subscribeRoomGeneric<TRoom>(
    gameType: GameType,
    roomId: string,
    onRoomUpdated: (room: TRoom) => void
  ): () => void {
    const targetRoomId = this.resolveRoomId(roomId);
    const session = this.sessionsByRoom.get(targetRoomId);

    if (!this.baseUrl) {
      return () => {};
    }

    let closed = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let activeSocket: WebSocketLike | null = null;

    const buildWsUrl = () => {
      const wsBase = this.baseUrl
        .replace(/^https:\/\//i, 'wss://')
        .replace(/^http:\/\//i, 'ws://');
      const params = new URLSearchParams();
      if (session?.token) {
        params.set('token', session.token);
      } else if (session?.playerId) {
        params.set('viewerPlayerId', session.playerId);
      }
      const qs = params.toString();
      return `${wsBase}/api/rooms/${gameType}/${encodeURIComponent(targetRoomId)}/ws${qs ? `?${qs}` : ''}`;
    };

    const reconcileState = async () => {
      try {
        const viewerQuery = session?.playerId
          ? `?viewerPlayerId=${encodeURIComponent(session.playerId)}`
          : '';
        const res = await this.requestJson<{ room: TRoom }>(
          `/api/rooms/${gameType}/${encodeURIComponent(targetRoomId)}${viewerQuery}`,
          { method: 'GET', roomId: targetRoomId }
        );
        if (!closed) {
          onRoomUpdated(res.room);
        }
      } catch {
        // Reconciliação silenciosa em reconexão
      }
    };

    const connect = () => {
      if (closed) return;
      const ws = this.webSocketFactory(buildWsUrl());
      if (!ws) return;
      activeSocket = ws;

      ws.onopen = () => {
        const wasReconnect = attempt > 0;
        attempt = 0;
        if (wasReconnect) {
          void reconcileState();
        }
      };

      ws.onmessage = (event) => {
        if (closed || typeof event.data !== 'string') return;
        try {
          const parsed = JSON.parse(event.data) as {
            type?: string;
            room?: TRoom;
          };
          if (parsed.type === 'room_update' && parsed.room) {
            onRoomUpdated(parsed.room);
          }
        } catch {
          // Ignora payload malformado
        }
      };

      ws.onerror = () => {
        // O fechamento subsequente dispara a reconexão
      };

      ws.onclose = () => {
        if (closed) return;
        const delay =
          RECONNECT_DELAYS_MS[
            Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)
          ];
        attempt += 1;
        reconnectTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (activeSocket) {
        try {
          activeSocket.close();
        } catch {
          // Ignora erro ao fechar socket
        }
        activeSocket = null;
      }
    };
  }

  async getLocalPlayerId(roomId?: string): Promise<string | null> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.getLocalPlayerId(roomId);
    }
    const key = roomId ?? this.lastRoomId;
    if (!key) return null;
    return this.sessionsByRoom.get(key)?.playerId ?? null;
  }

  // ---------------------------------------------------------------------------
  // Adedonha Bíblica (UC08)
  // ---------------------------------------------------------------------------

  async getAdedonhaRoom(roomId?: string): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.getAdedonhaRoom(roomId);
    }
    const targetRoomId = this.resolveRoomId(roomId);
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(targetRoomId)}`,
      { method: 'GET', roomId: targetRoomId }
    );
    return res.room;
  }

  async createAdedonhaRoom(
    hostNickname: string,
    initialColumns?: string[]
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.createAdedonhaRoom(
        hostNickname,
        initialColumns
      );
    }
    const res = await this.requestJson<{
      room: AdedonhaRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/adedonha/create', {
      method: 'POST',
      body: { hostNickname, initialColumns },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinAdedonhaRoom(
    code: string,
    nickname: string
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.joinAdedonhaRoom(code, nickname);
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new ValidationError('Informe o código PIN da sala.');
    }
    const res = await this.requestJson<{
      room: AdedonhaRoom;
      playerId: string;
      playerToken: string;
    }>(`/api/rooms/adedonha/${encodeURIComponent(normalizedCode)}/join`, {
      method: 'POST',
      body: { nickname },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.leaveAdedonhaRoom(roomId, playerId);
    }
    await this.requestJson(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/leave`,
      {
        method: 'POST',
        roomId,
        body: { playerId },
      }
    );
    this.sessionsByRoom.delete(roomId);
    if (this.lastRoomId === roomId) this.lastRoomId = null;
  }

  async removeAdedonhaPlayer(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.removeAdedonhaPlayer(roomId, playerId);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/removePlayer`,
      { method: 'POST', roomId, body: { playerId } }
    );
    return res.room;
  }

  async updateAdedonhaColumns(
    roomId: string,
    columns: string[]
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.updateAdedonhaColumns(roomId, columns);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/updateColumns`,
      { method: 'POST', roomId, body: { columns } }
    );
    return res.room;
  }

  async updateAdedonhaConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.updateAdedonhaConfig(roomId, partialConfig);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/updateConfig`,
      { method: 'POST', roomId, body: { partialConfig } }
    );
    return res.room;
  }

  async spinAlphabetRoulette(
    roomId: string,
    drawnLetter: string
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.spinAlphabetRoulette(roomId, drawnLetter);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/spinRoulette`,
      { method: 'POST', roomId, body: { drawnLetter } }
    );
    return res.room;
  }

  async openRoundFilling(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.openRoundFilling(roomId, expectedPhase);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/openFilling`,
      { method: 'POST', roomId, body: { expectedPhase } }
    );
    return res.room;
  }

  async submitPlayerAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.submitPlayerAnswers(
        roomId,
        playerId,
        answers
      );
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/submitAnswers`,
      { method: 'POST', roomId, body: { playerId, answers } }
    );
    return res.room;
  }

  async triggerAdedonhaStop(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.triggerAdedonhaStop(roomId, playerId);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/triggerStop`,
      { method: 'POST', roomId, body: { playerId } }
    );
    return res.room;
  }

  async startTallyPhase(
    roomId: string,
    classifiedSubmissions: AdedonhaSubmission[],
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.startTallyPhase(
        roomId,
        classifiedSubmissions,
        expectedPhase
      );
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/startTally`,
      {
        method: 'POST',
        roomId,
        body: { classifiedSubmissions, expectedPhase },
      }
    );
    return res.room;
  }

  async raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.raiseDoubt(roomId, submissionId, playerId);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/raiseDoubt`,
      { method: 'POST', roomId, body: { submissionId, playerId } }
    );
    return res.room;
  }

  async judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    points: number
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.judgeSubmission(
        roomId,
        submissionId,
        verdict,
        points
      );
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/judgeSubmission`,
      { method: 'POST', roomId, body: { submissionId, verdict, points } }
    );
    return res.room;
  }

  async advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.advanceTallyColumn(roomId);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/advanceTallyColumn`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  async advanceToNextRound(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.advanceToNextRound(roomId, expectedPhase);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/advanceNextRound`,
      { method: 'POST', roomId, body: { expectedPhase } }
    );
    return res.room;
  }

  async restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.restartAdedonhaMatch(roomId);
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/restartMatch`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void
  ): () => void {
    if (this.fallbackTransport) {
      return this.fallbackTransport.subscribeToRoom(roomId, onRoomUpdated);
    }
    return this.subscribeRoomGeneric('adedonha', roomId, onRoomUpdated);
  }

  // ---------------------------------------------------------------------------
  // Cidade Dorme (UC07)
  // ---------------------------------------------------------------------------

  async getCidadeDormeRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.getCidadeDormeRoom(roomId, viewerPlayerId);
    }
    const targetRoomId = this.resolveRoomId(roomId);
    const effectiveViewer =
      viewerPlayerId ?? this.sessionsByRoom.get(targetRoomId)?.playerId;
    const qs = effectiveViewer
      ? `?viewerPlayerId=${encodeURIComponent(effectiveViewer)}`
      : '';
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(targetRoomId)}${qs}`,
      { method: 'GET', roomId: targetRoomId }
    );
    return res.room;
  }

  async createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.createCidadeDormeRoom(hostNickname);
    }
    const res = await this.requestJson<{
      room: CidadeDormeRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/cidade_dorme/create', {
      method: 'POST',
      body: { hostNickname },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinCidadeDormeRoom(
    code: string,
    nickname: string
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.joinCidadeDormeRoom(code, nickname);
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new ValidationError('Informe o código PIN da sala.');
    }
    const res = await this.requestJson<{
      room: CidadeDormeRoom;
      playerId: string;
      playerToken: string;
    }>(`/api/rooms/cidade_dorme/${encodeURIComponent(normalizedCode)}/join`, {
      method: 'POST',
      body: { nickname },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.leaveCidadeDormeRoom(roomId, playerId);
    }
    await this.requestJson(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/leave`,
      { method: 'POST', roomId, body: { playerId } }
    );
    this.sessionsByRoom.delete(roomId);
    if (this.lastRoomId === roomId) this.lastRoomId = null;
  }

  async updateCidadeDormeConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.updateCidadeDormeConfig(
        roomId,
        partialConfig
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/updateConfig`,
      { method: 'POST', roomId, body: { partialConfig } }
    );
    return res.room;
  }

  async saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.saveCidadeDormeRoom(room);
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(room.id)}/actions/saveRoom`,
      { method: 'POST', roomId: room.id, body: { room } }
    );
    return res.room;
  }

  async startCidadeDormeMatch(
    roomId: string,
    assignedRolesByPlayerId: Record<string, CidadeDormeRole>,
    narratorCaption: string
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.startCidadeDormeMatch(
        roomId,
        assignedRolesByPlayerId,
        narratorCaption
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/startMatch`,
      {
        method: 'POST',
        roomId,
        body: { assignedRolesByPlayerId, narratorCaption },
      }
    );
    return res.room;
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
    if (this.fallbackTransport) {
      return this.fallbackTransport.markCidadeDormePlayerReady(
        roomId,
        playerId,
        options
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/markReady`,
      { method: 'POST', roomId, body: { playerId, options } }
    );
    return res.room;
  }

  async submitCidadeDormeNightAction(
    roomId: string,
    actorPlayerId: string,
    kind: 'night_assassin' | 'night_angel' | 'night_detective',
    targetPlayerId: string | null
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.submitCidadeDormeNightAction(
        roomId,
        actorPlayerId,
        kind,
        targetPlayerId
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/submitNightAction`,
      {
        method: 'POST',
        roomId,
        body: { actorPlayerId, kind, targetPlayerId },
      }
    );
    return res.room;
  }

  async submitCidadeDormeVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.submitCidadeDormeVote(
        roomId,
        voterPlayerId,
        targetPlayerIdOrSkip
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/submitVote`,
      {
        method: 'POST',
        roomId,
        body: { voterPlayerId, targetPlayerIdOrSkip },
      }
    );
    return res.room;
  }

  async resolveCidadeDormeDawn(
    roomId: string,
    options?: { debateEndsAt?: string | null }
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.resolveCidadeDormeDawn(roomId, options);
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/resolveDawn`,
      {
        method: 'POST',
        roomId,
        body: { debateEndsAt: options?.debateEndsAt ?? null },
      }
    );
    return res.room;
  }

  async advanceCidadeDormeNightTurn(
    roomId: string,
    options?: {
      expectedPhase?: CidadeDormePhase;
      expectedRound?: number;
      nowMs?: number;
    }
  ): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.advanceCidadeDormeNightTurn(
        roomId,
        options
      );
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/advanceNightTurn`,
      { method: 'POST', roomId, body: { options } }
    );
    return res.room;
  }

  async tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.tallyCidadeDormeVotes(roomId);
    }
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/tallyVotes`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void
  ): () => void {
    if (this.fallbackTransport) {
      return this.fallbackTransport.subscribeToCidadeDormeRoom(
        roomId,
        onRoomUpdated
      );
    }
    return this.subscribeRoomGeneric('cidade_dorme', roomId, onRoomUpdated);
  }

  // ---------------------------------------------------------------------------
  // Desenho Relâmpago (UC12)
  // ---------------------------------------------------------------------------

  async getDesenhoRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.getDesenhoRoom(roomId, viewerPlayerId);
    }
    const targetRoomId = this.resolveRoomId(roomId);
    const effectiveViewer =
      viewerPlayerId ?? this.sessionsByRoom.get(targetRoomId)?.playerId;
    const qs = effectiveViewer
      ? `?viewerPlayerId=${encodeURIComponent(effectiveViewer)}`
      : '';
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(targetRoomId)}${qs}`,
      { method: 'GET', roomId: targetRoomId }
    );
    return res.room;
  }

  async createDesenhoRoom(
    hostNickname: string,
    initialCategories?: DesenhoCategory[]
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.createDesenhoRoom(
        hostNickname,
        initialCategories
      );
    }
    const res = await this.requestJson<{
      room: DesenhoRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/desenho/create', {
      method: 'POST',
      body: { hostNickname, initialCategories },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinDesenhoRoom(
    code: string,
    nickname: string
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.joinDesenhoRoom(code, nickname);
    }
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new ValidationError('Informe o código PIN da sala.');
    }
    const res = await this.requestJson<{
      room: DesenhoRoom;
      playerId: string;
      playerToken: string;
    }>(`/api/rooms/desenho/${encodeURIComponent(normalizedCode)}/join`, {
      method: 'POST',
      body: { nickname },
    });
    this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveDesenhoRoom(roomId: string, playerId: string): Promise<void> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.leaveDesenhoRoom(roomId, playerId);
    }
    await this.requestJson(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/leave`,
      { method: 'POST', roomId, body: { playerId } }
    );
    this.sessionsByRoom.delete(roomId);
    if (this.lastRoomId === roomId) this.lastRoomId = null;
  }

  async updateDesenhoConfig(
    roomId: string,
    partialConfig: Partial<DesenhoConfig>
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.updateDesenhoConfig(roomId, partialConfig);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/updateConfig`,
      { method: 'POST', roomId, body: { partialConfig } }
    );
    return res.room;
  }

  async startDesenhoTurn(
    roomId: string,
    input: StartDesenhoTurnInput
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.startDesenhoTurn(roomId, input);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/startTurn`,
      { method: 'POST', roomId, body: { input } }
    );
    return res.room;
  }

  async addDesenhoElement(
    roomId: string,
    drawerId: string,
    element: DrawingElement
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.addDesenhoElement(
        roomId,
        drawerId,
        element
      );
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/addElement`,
      { method: 'POST', roomId, body: { drawerId, element } }
    );
    return res.room;
  }

  async undoDesenhoElement(
    roomId: string,
    drawerId: string
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.undoDesenhoElement(roomId, drawerId);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/undoElement`,
      { method: 'POST', roomId, body: { drawerId } }
    );
    return res.room;
  }

  async clearDesenhoCanvas(
    roomId: string,
    drawerId: string
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.clearDesenhoCanvas(roomId, drawerId);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/clearCanvas`,
      { method: 'POST', roomId, body: { drawerId } }
    );
    return res.room;
  }

  async submitDesenhoGuess(
    roomId: string,
    playerId: string,
    text: string
  ): Promise<SubmitDesenhoGuessResult> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.submitDesenhoGuess(roomId, playerId, text);
    }
    return this.requestJson<SubmitDesenhoGuessResult>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/submitGuess`,
      { method: 'POST', roomId, body: { playerId, text } }
    );
  }

  async finishDesenhoTurn(
    roomId: string,
    reason?: 'timeout' | 'all_guessed' | 'drawer_left'
  ): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.finishDesenhoTurn(roomId, reason);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/finishTurn`,
      { method: 'POST', roomId, body: { reason } }
    );
    return res.room;
  }

  async finishDesenhoMatch(roomId: string): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.finishDesenhoMatch(roomId);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/finishMatch`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  async restartDesenhoLobby(roomId: string): Promise<DesenhoRoom> {
    if (this.fallbackTransport) {
      return this.fallbackTransport.restartDesenhoLobby(roomId);
    }
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/restartLobby`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToDesenhoRoom(
    roomId: string,
    onRoomUpdated: (room: DesenhoRoom) => void
  ): () => void {
    if (this.fallbackTransport) {
      return this.fallbackTransport.subscribeToDesenhoRoom(
        roomId,
        onRoomUpdated
      );
    }
    return this.subscribeRoomGeneric('desenho', roomId, onRoomUpdated);
  }
}
