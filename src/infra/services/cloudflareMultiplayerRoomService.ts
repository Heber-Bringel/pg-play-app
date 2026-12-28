import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';
import type {
  AdedonhaConfig,
  AdedonhaPhase,
  AdedonhaRoom,
  AdedonhaStopReason,
  AdedonhaSubmission,
  AdedonhaTallyVerdict,
  CidadeDormeConfig,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  DesenhoConfig,
  DesenhoRoom,
  RoomConnectionEvent,
  RoomConnectionStatus,
  DesenhoTurnEndReason,
} from '@/model/entities/multiplayerSession';
import { MULTIPLAYER_ROOM_FINISHED_MESSAGE } from '@/model/entities/multiplayerSession';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  DomainError,
  TimeoutError,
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
  onclose: ((event?: { code?: number }) => void) | null;
};

export type WebSocketFactory = (url: string) => WebSocketLike | null;

/** Armazenamento chave/valor usado para lembrar a sessão do jogador em cada sala. */
export type MultiplayerSessionStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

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
/** Código de fechamento enviado pelo servidor quando a sala foi encerrada. */
const ROOM_CLOSED_WS_CODE = 4404;
/** Código de fechamento enviado pelo servidor quando o participante foi removido. */
const PLAYER_KICKED_WS_CODE = 4403;
const DISCONNECTED_ATTEMPT_THRESHOLD = 3;
const ROOM_CLOSED_GUIDANCE =
  'Volte para a tela de entrada para criar ou entrar em outra sala.';
const DEFAULT_ROOM_CLOSED_MESSAGE = `Esta sala foi encerrada. ${ROOM_CLOSED_GUIDANCE}`;
const WS_OPEN_STATE = 1;
const DEFAULT_PLAYER_KICKED_MESSAGE = 'Você foi removido da sala pelo Moderador.';
const SESSION_STORAGE_KEY_PREFIX = '@pgplay:multiplayer-session:v1:';

function isSessionEntry(value: unknown): value is SessionEntry {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.playerId === 'string' &&
    typeof candidate.token === 'string'
  );
}

const TECHNICAL_JARGON_REGEX =
  /supabase|cloudflare|durable\s*object|\brpc\b|\banon\b|sess[ãa]o\s+an[ôo]nima|\bapi\b|em\s+mem[óo]ria|armazenamento|submiss[ãa]o|banco\s+de|\bstack\b|http\s*\d+|network\s*request\s*failed|failed\s*to\s*fetch|econnrefused|cannot\s+read\s+propert|typeerror|\bundefined\b/i;
const TECHNICAL_CODE_REGEX = /\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b/;

function isTechnicalMessage(message: string): boolean {
  return (
    TECHNICAL_JARGON_REGEX.test(message) || TECHNICAL_CODE_REGEX.test(message)
  );
}

function toFriendlyErrorMessage(
  rawMessage: string | undefined,
  status: number,
  code?: string
): string {
  const cleaned = (rawMessage ?? '').trim();
  if (/conflict_phase/i.test(cleaned) || (status === 409 && /envio.*encerrado/i.test(cleaned))) {
    return 'O tempo de envio desta rodada acabou.';
  }
  if (code === 'duplicate_nickname') {
    if (cleaned && !isTechnicalMessage(cleaned)) {
      return cleaned;
    }
    return 'Este apelido já está em uso nesta sala. Escolha outro apelido e tente novamente.';
  }
  if (code === 'wrong_game') {
    if (cleaned && !isTechnicalMessage(cleaned)) {
      return cleaned;
    }
    return 'Este código PIN pertence a outro jogo. Abra o jogo correspondente para entrar.';
  }
  if (code === 'room_finished') {
    if (cleaned && !TECHNICAL_JARGON_REGEX.test(cleaned)) {
      return cleaned;
    }
    return MULTIPLAYER_ROOM_FINISHED_MESSAGE;
  }
  if (code === 'player_kicked') {
    return 'Você foi removido da sala pelo Moderador.';
  }
  if (cleaned && !isTechnicalMessage(cleaned)) {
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

/**
 * O servidor manda motivos curtos ("Sala encerrada.", "Sala encerrada por
 * inatividade."). O título do aviso já diz "Sala encerrada", então só um motivo
 * com informação extra é aproveitado, sempre seguido da orientação de voltar.
 */
function toFriendlyRoomClosedReason(rawMessage?: string): string {
  const cleaned = (rawMessage ?? '').trim();
  // Uma palavra solta ("inactivity") é código interno, não frase para o jogador.
  if (!cleaned || !/\s/.test(cleaned) || isTechnicalMessage(cleaned)) {
    return DEFAULT_ROOM_CLOSED_MESSAGE;
  }
  const withoutTitle = cleaned.replace(/^sala\s+encerrada\s*[.!]?\s*$/i, '');
  if (!withoutTitle) {
    return DEFAULT_ROOM_CLOSED_MESSAGE;
  }
  const sentence = /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  return `${sentence} ${ROOM_CLOSED_GUIDANCE}`;
}

function buildDomainErrorFromResponse(
  status: number,
  payload: ApiErrorPayload | null
): DomainError {
  const code = payload?.code;
  const message = toFriendlyErrorMessage(payload?.error, status, code);
  if (code === 'duplicate_nickname') {
    return new ConflictError(message, { code: 'DUPLICATE_NICKNAME' });
  }
  if (code === 'wrong_game') {
    return new ConflictError(message, { code: 'WRONG_GAME' });
  }
  if (code === 'room_finished') {
    return new ConflictError(message, { code: 'ROOM_FINISHED' });
  }
  if (code === 'player_kicked') {
    return new AuthError(message, { code: 'PLAYER_KICKED' });
  }
  if (status === 404 || code === 'not_found') {
    return new DataSourceError(message, { code: 'NOT_FOUND' });
  }
  if (status === 400 || code === 'validation') {
    return new ValidationError(message);
  }
  if (status === 401 || status === 403 || code === 'unauthorized') {
    return new AuthError(message);
  }
  if (status === 409 || code === 'conflict') {
    return new ConflictError(message);
  }
  return new DataSourceError(message, { code: 'CONNECTION' });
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
  private readonly fetchFn: typeof fetch;
  private readonly webSocketFactory: WebSocketFactory;
  private readonly requestTimeoutMs: number;
  private readonly sessionStore: MultiplayerSessionStore | null;
  private readonly sessionsByRoom = new Map<string, SessionEntry>();
  /** Reconexões imediatas das assinaturas ativas, por sala ("Tentar novamente"). */
  private readonly reconnectHandlersByRoom = new Map<string, Set<() => void>>();
  private lastRoomId: string | null = null;

  constructor(
    config: CloudflareMultiplayerConfig = {
      baseUrl:
        process.env.EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL ??
        process.env.EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL ??
        '',
    },
    fetchFn: typeof fetch = (...args) => fetch(...args),
    webSocketFactory: WebSocketFactory = defaultWebSocketFactory,
    requestTimeoutMs: number = DEFAULT_TIMEOUT_MS,
    sessionStore: MultiplayerSessionStore | null = AsyncStorage
  ) {
    this.baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
    this.fetchFn = fetchFn;
    this.webSocketFactory = webSocketFactory;
    this.requestTimeoutMs = requestTimeoutMs;
    this.sessionStore = sessionStore;
  }

  private ensureConfigured(): void {
    if (!this.baseUrl) {
      throw new AuthError(
        'A conexão online com as salas não está configurada neste aparelho.'
      );
    }
  }

  private async saveSession(
    roomId: string,
    playerId: string,
    token: string
  ): Promise<void> {
    const entry: SessionEntry = { playerId, token };
    this.sessionsByRoom.set(roomId, entry);
    this.lastRoomId = roomId;
    await this.persistSession(roomId, entry);
  }

  private async clearSession(roomId: string): Promise<void> {
    this.sessionsByRoom.delete(roomId);
    if (this.lastRoomId === roomId) this.lastRoomId = null;
    await this.persistSession(roomId, null);
  }

  /**
   * Grava (ou apaga) a sessão no armazenamento local para que o jogador
   * continue reconhecido após reiniciar o app. Falhas são ignoradas: a
   * sessão em memória continua válida.
   */
  private async persistSession(
    roomId: string,
    entry: SessionEntry | null
  ): Promise<void> {
    if (!this.sessionStore) return;
    const key = `${SESSION_STORAGE_KEY_PREFIX}${roomId}`;
    try {
      if (entry) {
        await this.sessionStore.setItem(key, JSON.stringify(entry));
      } else {
        await this.sessionStore.removeItem(key);
      }
    } catch {
      // Armazenamento indisponível: mantém apenas a sessão em memória
    }
  }

  /** Recupera a sessão da sala na memória ou, se necessário, do armazenamento local. */
  private async getSession(roomId: string): Promise<SessionEntry | undefined> {
    const cached = this.sessionsByRoom.get(roomId);
    if (cached || !this.sessionStore) return cached;
    try {
      const raw = await this.sessionStore.getItem(
        `${SESSION_STORAGE_KEY_PREFIX}${roomId}`
      );
      if (!raw) return undefined;
      const parsed: unknown = JSON.parse(raw);
      if (!isSessionEntry(parsed)) return undefined;
      // Outra chamada pode ter salvo uma sessão mais nova enquanto líamos.
      const current = this.sessionsByRoom.get(roomId);
      if (current) return current;
      this.sessionsByRoom.set(roomId, parsed);
      return parsed;
    } catch {
      return undefined;
    }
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
      const session = await this.getSession(options.roomId);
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
        if (err.code === 'PLAYER_KICKED' && options.roomId) {
          void this.clearSession(options.roomId);
        }
        throw err;
      }
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort/i.test(err.message));
      if (isAbort) {
        throw new TimeoutError(
          'O servidor demorou para responder. Verifique sua internet e tente novamente.',
          { cause: err }
        );
      }
      throw new DataSourceError(
        'Não foi possível conectar com a sala online agora. Verifique sua internet e tente novamente.',
        { code: 'CONNECTION', cause: err }
      );
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private subscribeRoomGeneric<TRoom>(
    gameType: GameType,
    roomId: string,
    onRoomUpdated: (room: TRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void {
    const targetRoomId = this.resolveRoomId(roomId);

    if (!this.baseUrl) {
      return () => {};
    }

    let closed = false;
    let attempt = 0;
    let lastEmittedStatus: RoomConnectionStatus | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectInFlight = false;
    let activeSocket: WebSocketLike | null = null;
    const reconnectHandlers =
      this.reconnectHandlersByRoom.get(targetRoomId) ?? new Set<() => void>();
    this.reconnectHandlersByRoom.set(targetRoomId, reconnectHandlers);
    // Preenchida mais abaixo; registrada aqui para o stop() poder removê-la.
    let reconnectNow: () => void = () => {};
    const unregisterReconnectHandler = () => {
      reconnectHandlers.delete(reconnectNow);
      if (reconnectHandlers.size === 0) {
        this.reconnectHandlersByRoom.delete(targetRoomId);
      }
    };

    const emitConnection = (event: RoomConnectionEvent) => {
      if (closed) return;
      lastEmittedStatus = event.status;
      onConnectionChange?.(event);
    };

    const stop = () => {
      closed = true;
      unregisterReconnectHandler();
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

    const buildWsUrl = (token?: string) => {
      const wsBase = this.baseUrl
        .replace(/^https:\/\//i, 'wss://')
        .replace(/^http:\/\//i, 'ws://');
      // A identidade no servidor vem só do token da sessão (RNF11).
      const qs = token ? `?token=${encodeURIComponent(token)}` : '';
      return `${wsBase}/api/rooms/${gameType}/${encodeURIComponent(targetRoomId)}/ws${qs}`;
    };

    const openSocketWithToken = (token?: string) => {
      if (closed) return;
      const ws = this.webSocketFactory(buildWsUrl(token));
      if (!ws) return;
      activeSocket = ws;

      ws.onopen = () => {
        attempt = 0;
        emitConnection({ status: 'connected' });
      };

      ws.onmessage = (event) => {
        if (closed || typeof event.data !== 'string') return;
        try {
          const parsed = JSON.parse(event.data) as {
            type?: string;
            room?: TRoom;
            reason?: string;
          };
          if (parsed.type === 'room_update' && parsed.room) {
            onRoomUpdated(parsed.room);
          } else if (parsed.type === 'player_kicked') {
            void this.clearSession(targetRoomId);
            emitConnection({
              status: 'kicked',
              reason: toFriendlyErrorMessage(
                parsed.reason,
                403,
                'player_kicked'
              ),
            });
            stop();
          } else if (parsed.type === 'room_closed') {
            // Sala encerrada no servidor: não há para onde reconectar
            void this.clearSession(targetRoomId);
            emitConnection({
              status: 'closed',
              reason: toFriendlyRoomClosedReason(parsed.reason),
            });
            stop();
          }
        } catch {
          // Ignora payload malformado
        }
      };

      ws.onerror = () => {
        if (
          !closed &&
          lastEmittedStatus !== 'reconnecting' &&
          lastEmittedStatus !== 'disconnected'
        ) {
          emitConnection({
            status: 'reconnecting',
            attempt: Math.max(1, attempt),
          });
        }
      };

      ws.onclose = (event) => {
        if (closed) return;
        if (event?.code === PLAYER_KICKED_WS_CODE) {
          void this.clearSession(targetRoomId);
          emitConnection({
            status: 'kicked',
            reason: DEFAULT_PLAYER_KICKED_MESSAGE,
          });
          stop();
          return;
        }
        if (event?.code === ROOM_CLOSED_WS_CODE) {
          void this.clearSession(targetRoomId);
          emitConnection({
            status: 'closed',
            reason: DEFAULT_ROOM_CLOSED_MESSAGE,
          });
          stop();
          return;
        }
        const delay =
          RECONNECT_DELAYS_MS[
            Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)
          ];
        attempt += 1;
        const nextStatus: RoomConnectionStatus =
          attempt >= DISCONNECTED_ATTEMPT_THRESHOLD
            ? 'disconnected'
            : 'reconnecting';
        emitConnection({ status: nextStatus, attempt });
        reconnectTimer = setTimeout(() => {
          void reconnect();
        }, delay);
      };
    };

    const openSocket = () => {
      if (closed) return;
      if (this.sessionsByRoom.has(targetRoomId) || !this.sessionStore) {
        openSocketWithToken(this.sessionsByRoom.get(targetRoomId)?.token);
        return;
      }
      void this.getSession(targetRoomId).then((session) => {
        if (!closed) {
          openSocketWithToken(session?.token);
        }
      });
    };

    // Antes de reabrir o socket, reconcilia o estado por HTTP e confirma que
    // a sala ainda existe; se ela foi encerrada, para de tentar.
    const reconnect = async () => {
      reconnectTimer = null;
      if (closed) return;
      reconnectInFlight = true;
      try {
        await reconcileAndReopen();
      } finally {
        reconnectInFlight = false;
      }
    };

    const reconcileAndReopen = async () => {
      try {
        const res = await this.requestJson<{ room: TRoom }>(
          `/api/rooms/${gameType}/${encodeURIComponent(targetRoomId)}`,
          { method: 'GET', roomId: targetRoomId }
        );
        if (closed) return;
        onRoomUpdated(res.room);
      } catch (err: unknown) {
        if (err instanceof DomainError && err.code === 'NOT_FOUND') {
          void this.clearSession(targetRoomId);
          emitConnection({
            status: 'closed',
            reason: DEFAULT_ROOM_CLOSED_MESSAGE,
          });
          stop();
          return;
        }
        if (err instanceof DomainError && err.code === 'PLAYER_KICKED') {
          void this.clearSession(targetRoomId);
          emitConnection({
            status: 'kicked',
            reason: err.message,
          });
          stop();
          return;
        }
        // Falha de rede: tenta abrir o socket mesmo assim; o onclose agenda nova tentativa
      }
      const session = await this.getSession(targetRoomId);
      if (!closed) {
        openSocketWithToken(session?.token);
      }
    };

    // "Tentar novamente": descarta o socket morto e a espera do backoff e
    // reconecta já. Se o socket estiver aberto ou uma tentativa estiver em
    // andamento, não abre uma segunda conexão.
    reconnectNow = () => {
      if (closed || reconnectInFlight) return;
      if (activeSocket?.readyState === WS_OPEN_STATE) {
        emitConnection({ status: 'connected' });
        return;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (activeSocket) {
        const deadSocket = activeSocket;
        deadSocket.onopen = null;
        deadSocket.onmessage = null;
        deadSocket.onerror = null;
        deadSocket.onclose = null;
        activeSocket = null;
        try {
          deadSocket.close();
        } catch {
          // Socket já fechado
        }
      }
      attempt = 0;
      emitConnection({ status: 'reconnecting', attempt: 1 });
      void reconnect();
    };

    reconnectHandlers.add(reconnectNow);

    openSocket();

    return stop;
  }

  reconnectRoom(roomId: string): void {
    const targetRoomId = this.resolveRoomId(roomId);
    const handlers = this.reconnectHandlersByRoom.get(targetRoomId);
    if (!handlers) return;
    for (const reconnectNow of [...handlers]) {
      reconnectNow();
    }
  }

  async getLocalPlayerId(roomId?: string): Promise<string | null> {
    const key = roomId ?? this.lastRoomId;
    if (!key) return null;
    return (await this.getSession(key))?.playerId ?? null;
  }

  // ---------------------------------------------------------------------------
  // Adedonha (UC08)
  // ---------------------------------------------------------------------------

  async getAdedonhaRoom(roomId?: string): Promise<AdedonhaRoom> {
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
    const res = await this.requestJson<{
      room: AdedonhaRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/adedonha/create', {
      method: 'POST',
      body: { hostNickname, initialColumns },
    });
    // A sessão precisa estar persistida antes de a criação resolver: um reload
    // imediato depois de criar a sala ainda precisa reconhecer o jogador.
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinAdedonhaRoom(
    code: string,
    nickname: string
  ): Promise<AdedonhaRoom> {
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
      roomId: normalizedCode,
      body: { nickname },
    });
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void> {
    await this.requestJson(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/leave`,
      {
        method: 'POST',
        roomId,
        body: { playerId },
      }
    );
    await this.clearSession(roomId);
  }

  async removeAdedonhaPlayer(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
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
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/submitAnswers`,
      { method: 'POST', roomId, body: { playerId, answers } }
    );
    return res.room;
  }

  async triggerAdedonhaStop(
    roomId: string,
    playerId: string,
    reason?: AdedonhaStopReason
  ): Promise<AdedonhaRoom> {
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/triggerStop`,
      {
        method: 'POST',
        roomId,
        body: reason ? { playerId, reason } : { playerId },
      }
    );
    return res.room;
  }

  async startTallyPhase(
    roomId: string,
    classifiedSubmissions?: AdedonhaSubmission[],
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    const body: Record<string, unknown> = {
      // Sempre envia um array para manter compatibilidade com workers que fazem `.map(...)` sem null-check (#189).
      classifiedSubmissions: classifiedSubmissions ?? [],
    };
    if (expectedPhase !== undefined) {
      body.expectedPhase = expectedPhase;
    }
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/startTally`,
      {
        method: 'POST',
        roomId,
        body,
      }
    );
    return res.room;
  }

  async raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/raiseDoubt`,
      { method: 'POST', roomId, body: { submissionId, playerId } }
    );
    return res.room;
  }

  async judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict
  ): Promise<AdedonhaRoom> {
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/judgeSubmission`,
      { method: 'POST', roomId, body: { submissionId, verdict } }
    );
    return res.room;
  }

  async advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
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
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/advanceNextRound`,
      { method: 'POST', roomId, body: { expectedPhase } }
    );
    return res.room;
  }

  async restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom> {
    const res = await this.requestJson<{ room: AdedonhaRoom }>(
      `/api/rooms/adedonha/${encodeURIComponent(roomId)}/actions/restartMatch`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void {
    return this.subscribeRoomGeneric(
      'adedonha',
      roomId,
      onRoomUpdated,
      onConnectionChange
    );
  }

  // ---------------------------------------------------------------------------
  // Cidade Dorme (UC07)
  // ---------------------------------------------------------------------------

  async getCidadeDormeRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<CidadeDormeRoom> {
    // A projeção sigilosa é definida no servidor pelo X-Player-Token (RNF11);
    // por isso `viewerPlayerId` não é enviado.
    const targetRoomId = this.resolveRoomId(roomId);
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(targetRoomId)}`,
      { method: 'GET', roomId: targetRoomId }
    );
    return res.room;
  }

  async createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom> {
    const res = await this.requestJson<{
      room: CidadeDormeRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/cidade_dorme/create', {
      method: 'POST',
      body: { hostNickname },
    });
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinCidadeDormeRoom(
    code: string,
    nickname: string
  ): Promise<CidadeDormeRoom> {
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
      roomId: normalizedCode,
      body: { nickname },
    });
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void> {
    await this.requestJson(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/leave`,
      { method: 'POST', roomId, body: { playerId } }
    );
    await this.clearSession(roomId);
  }

  async updateCidadeDormeConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom> {
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/updateConfig`,
      { method: 'POST', roomId, body: { partialConfig } }
    );
    return res.room;
  }

  async saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom> {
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
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/advanceNightTurn`,
      { method: 'POST', roomId, body: { options } }
    );
    return res.room;
  }

  async tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom> {
    const res = await this.requestJson<{ room: CidadeDormeRoom }>(
      `/api/rooms/cidade_dorme/${encodeURIComponent(roomId)}/actions/tallyVotes`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void {
    return this.subscribeRoomGeneric(
      'cidade_dorme',
      roomId,
      onRoomUpdated,
      onConnectionChange
    );
  }

  // ---------------------------------------------------------------------------
  // Desenho Relâmpago (UC12)
  // ---------------------------------------------------------------------------

  async getDesenhoRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom> {
    // A projeção sigilosa é definida no servidor pelo X-Player-Token (RNF11);
    // por isso `viewerPlayerId` não é enviado.
    const targetRoomId = this.resolveRoomId(roomId);
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(targetRoomId)}`,
      { method: 'GET', roomId: targetRoomId }
    );
    return res.room;
  }

  async createDesenhoRoom(
    hostNickname: string,
    initialCategories?: DesenhoCategory[]
  ): Promise<DesenhoRoom> {
    const res = await this.requestJson<{
      room: DesenhoRoom;
      playerId: string;
      playerToken: string;
    }>('/api/rooms/desenho/create', {
      method: 'POST',
      body: { hostNickname, initialCategories },
    });
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async joinDesenhoRoom(
    code: string,
    nickname: string
  ): Promise<DesenhoRoom> {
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
      roomId: normalizedCode,
      body: { nickname },
    });
    await this.saveSession(res.room.id, res.playerId, res.playerToken);
    return res.room;
  }

  async leaveDesenhoRoom(roomId: string, playerId: string): Promise<void> {
    await this.requestJson(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/leave`,
      { method: 'POST', roomId, body: { playerId } }
    );
    await this.clearSession(roomId);
  }

  async updateDesenhoConfig(
    roomId: string,
    partialConfig: Partial<DesenhoConfig>
  ): Promise<DesenhoRoom> {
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
    return this.requestJson<SubmitDesenhoGuessResult>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/submitGuess`,
      { method: 'POST', roomId, body: { playerId, text } }
    );
  }

  async nudgeDesenhoDrawer(
    roomId: string,
    playerId: string
  ): Promise<DesenhoRoom> {
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/nudgeDrawer`,
      { method: 'POST', roomId, body: { playerId } }
    );
    return res.room;
  }

  async finishDesenhoTurn(
    roomId: string,
    reason?: DesenhoTurnEndReason
  ): Promise<DesenhoRoom> {
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/finishTurn`,
      { method: 'POST', roomId, body: { reason } }
    );
    return res.room;
  }

  async finishDesenhoMatch(roomId: string): Promise<DesenhoRoom> {
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/finishMatch`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  async restartDesenhoLobby(roomId: string): Promise<DesenhoRoom> {
    const res = await this.requestJson<{ room: DesenhoRoom }>(
      `/api/rooms/desenho/${encodeURIComponent(roomId)}/actions/restartLobby`,
      { method: 'POST', roomId, body: {} }
    );
    return res.room;
  }

  subscribeToDesenhoRoom(
    roomId: string,
    onRoomUpdated: (room: DesenhoRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void {
    return this.subscribeRoomGeneric(
      'desenho',
      roomId,
      onRoomUpdated,
      onConnectionChange
    );
  }
}
