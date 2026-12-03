import type {
  IRealtimeChannelService,
  RealtimeGameKind,
  RealtimeRoomEvent,
} from '@/model/services/iRealtimeChannelService';

export type CloudflareRealtimeGameKind = RealtimeGameKind;
export type CloudflareRealtimeEvent = RealtimeRoomEvent;

export type DataChannelLike = {
  readyState: string;
  send: (data: string) => void;
  close: () => void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
};

export type SdpDescriptionLike = {
  type: 'offer' | 'answer';
  sdp?: string;
};

export type PeerConnectionLike = {
  connectionState?: string;
  createDataChannel: (
    label: string,
    options?: { negotiated?: boolean; id?: number }
  ) => DataChannelLike;
  createOffer: () => Promise<SdpDescriptionLike>;
  setLocalDescription: (desc: SdpDescriptionLike) => Promise<void>;
  setRemoteDescription: (desc: SdpDescriptionLike) => Promise<void>;
  close: () => void;
  onconnectionstatechange: (() => void) | null;
};

export type PeerConnectionFactory = () => PeerConnectionLike | null;

export type CloudflareRealtimeClientOptions = {
  signalingUrl: string;
  fetchFn?: typeof fetch;
  peerConnectionFactory?: PeerConnectionFactory;
  peerSyncIntervalMs?: number;
};

type ConnectApiResponse = {
  roomId: string;
  sessionId: string;
  sdpAnswer: string;
  peers: Array<{
    playerId: string;
    sessionId: string;
  }>;
};

type DataChannelsApiResponse = {
  roomId: string;
  sessionId: string;
  localChannelId: number | null;
  remoteChannels: Array<{
    sessionId: string;
    channelId: number;
    dataChannelName: string;
  }>;
  peers: Array<{
    playerId: string;
    sessionId: string;
  }>;
};

type PeersApiResponse = {
  peers: Array<{
    playerId: string;
    sessionId: string;
  }>;
};

type SubscribeApiResponse = {
  remoteChannels: Array<{
    sessionId: string;
    channelId: number;
    dataChannelName: string;
  }>;
};

type RoomConnectionState = {
  roomId: string;
  game: CloudflareRealtimeGameKind;
  playerId: string;
  sessionId: string | null;
  pc: PeerConnectionLike;
  localChannel: DataChannelLike | null;
  remoteChannels: Map<string, DataChannelLike>;
  listeners: Set<(event: CloudflareRealtimeEvent) => void>;
  syncTimer: ReturnType<typeof setInterval> | null;
  closed: boolean;
};

const DATA_CHANNEL_NAME = 'room-events';
const DEFAULT_PEER_SYNC_INTERVAL_MS = 5000;

function resolveDefaultPeerConnectionFactory(): PeerConnectionFactory {
  return () => {
    const globalRtc = (
      globalThis as {
        RTCPeerConnection?: new (config?: {
          iceServers?: Array<{ urls: string | string[] }>;
        }) => PeerConnectionLike;
      }
    ).RTCPeerConnection;

    if (typeof globalRtc === 'function') {
      return new globalRtc({
        iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
      });
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const webrtc = require('react-native-webrtc') as {
        RTCPeerConnection?: new (config?: {
          iceServers?: Array<{ urls: string | string[] }>;
        }) => PeerConnectionLike;
      };
      if (typeof webrtc?.RTCPeerConnection === 'function') {
        return new webrtc.RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
        });
      }
    } catch {
      // Expo Go ou ambiente sem módulo nativo WebRTC: cai no fallback Supabase.
    }

    return null;
  };
}

function parseRealtimeEvent(raw: unknown): CloudflareRealtimeEvent | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CloudflareRealtimeEvent>;
    if (
      parsed.type === 'room_updated' &&
      typeof parsed.roomId === 'string' &&
      (parsed.game === 'adedonha' ||
        parsed.game === 'cidade-dorme' ||
        parsed.game === 'desenho')
    ) {
      return {
        type: 'room_updated',
        roomId: parsed.roomId,
        game: parsed.game,
        sentAt:
          typeof parsed.sentAt === 'string'
            ? parsed.sentAt
            : new Date().toISOString(),
        senderId:
          typeof parsed.senderId === 'string' ? parsed.senderId : undefined,
        event: typeof parsed.event === 'string' ? parsed.event : undefined,
        payload: parsed.payload,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Cliente de transporte WebRTC DataChannel integrado ao Worker de sinalização
 * da Cloudflare Realtime SFU. Mantém fallback seguro quando WebRTC não está disponível.
 */
export class CloudflareRealtimeChannelClient implements IRealtimeChannelService {
  private readonly signalingUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly peerConnectionFactory: PeerConnectionFactory;
  private readonly peerSyncIntervalMs: number;
  private readonly rooms = new Map<string, RoomConnectionState>();

  constructor(options: CloudflareRealtimeClientOptions) {
    this.signalingUrl = options.signalingUrl.trim().replace(/\/$/, '');
    this.fetchFn = options.fetchFn ?? fetch;
    this.peerConnectionFactory =
      options.peerConnectionFactory ?? resolveDefaultPeerConnectionFactory();
    this.peerSyncIntervalMs =
      options.peerSyncIntervalMs ?? DEFAULT_PEER_SYNC_INTERVAL_MS;
  }

  isSupported(): boolean {
    if (!this.signalingUrl) return false;
    const probe = this.peerConnectionFactory();
    if (!probe) return false;
    try {
      probe.close();
    } catch {
      // Ignora erro de encerramento no probe inicial.
    }
    return true;
  }

  subscribeRoom(
    roomId: string,
    game: CloudflareRealtimeGameKind,
    playerId: string,
    onEvent: (event: CloudflareRealtimeEvent) => void
  ): () => void {
    const key = `${game}:${roomId}`;
    const existing = this.rooms.get(key);
    if (existing) {
      existing.listeners.add(onEvent);
      return () => this.unsubscribeListener(key, onEvent);
    }

    const pc = this.peerConnectionFactory();
    if (!pc || !this.signalingUrl) {
      return () => undefined;
    }

    const state: RoomConnectionState = {
      roomId,
      game,
      playerId,
      sessionId: null,
      pc,
      localChannel: null,
      remoteChannels: new Map(),
      listeners: new Set([onEvent]),
      syncTimer: null,
      closed: false,
    };
    this.rooms.set(key, state);

    void this.connectRoomState(key, state);

    return () => this.unsubscribeListener(key, onEvent);
  }

  publishRoomUpdated(
    roomId: string,
    game: CloudflareRealtimeGameKind,
    senderId?: string,
    extra?: { event?: string; payload?: unknown }
  ): boolean {
    const key = `${game}:${roomId}`;
    const state = this.rooms.get(key);
    if (!state || state.closed || !state.localChannel) {
      return false;
    }
    if (state.localChannel.readyState !== 'open') {
      return false;
    }
    const payload: CloudflareRealtimeEvent = {
      type: 'room_updated',
      roomId,
      game,
      sentAt: new Date().toISOString(),
      senderId,
      event: extra?.event,
      payload: extra?.payload,
    };
    try {
      state.localChannel.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  private unsubscribeListener(
    key: string,
    listener: (event: CloudflareRealtimeEvent) => void
  ): void {
    const state = this.rooms.get(key);
    if (!state) return;
    state.listeners.delete(listener);
    if (state.listeners.size === 0) {
      void this.closeRoomState(key, state);
    }
  }

  private async connectRoomState(
    key: string,
    state: RoomConnectionState
  ): Promise<void> {
    try {
      // Garante m=application na oferta SDP para negociação de DataChannels no SFU.
      state.pc.createDataChannel('sfu-bootstrap');
      const offer = await state.pc.createOffer();
      await state.pc.setLocalDescription(offer);

      const response = await this.fetchFn(
        `${this.signalingUrl}/rooms/${encodeURIComponent(state.roomId)}/connect`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: state.playerId,
            sdpOffer: offer.sdp ?? '',
            dataChannelName: DATA_CHANNEL_NAME,
          }),
        }
      );

      if (!response.ok || state.closed) {
        return;
      }

      const data = (await response.json()) as ConnectApiResponse;
      if (state.closed) return;

      state.sessionId = data.sessionId;
      await state.pc.setRemoteDescription({
        type: 'answer',
        sdp: data.sdpAnswer,
      });

      await this.waitForPeerConnected(state);
      if (state.closed) return;

      const dcRes = await this.fetchFn(
        `${this.signalingUrl}/rooms/${encodeURIComponent(state.roomId)}/datachannels`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: state.sessionId,
            dataChannelName: DATA_CHANNEL_NAME,
          }),
        }
      );

      if (!dcRes.ok || state.closed) {
        return;
      }

      const dcData = (await dcRes.json()) as DataChannelsApiResponse;
      if (state.closed) return;

      if (typeof dcData.localChannelId === 'number') {
        state.localChannel = state.pc.createDataChannel(DATA_CHANNEL_NAME, {
          negotiated: true,
          id: dcData.localChannelId,
        });
      }

      for (const remote of dcData.remoteChannels) {
        this.attachRemoteChannel(state, remote.sessionId, remote.channelId);
      }

      state.syncTimer = setInterval(() => {
        void this.syncMissingPeers(state);
      }, this.peerSyncIntervalMs);
    } catch {
      // Falha de sinalização mantém fallback Supabase ativo sem quebrar a tela.
      if (!this.rooms.has(key)) return;
    }
  }

  private waitForPeerConnected(state: RoomConnectionState): Promise<void> {
    if (state.pc.connectionState === 'connected') {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const timeout = setTimeout(resolve, 10000);
      const prevHandler = state.pc.onconnectionstatechange;
      state.pc.onconnectionstatechange = () => {
        prevHandler?.();
        if (
          state.closed ||
          state.pc.connectionState === 'connected' ||
          state.pc.connectionState === 'failed' ||
          state.pc.connectionState === 'closed'
        ) {
          clearTimeout(timeout);
          resolve();
        }
      };
    });
  }

  private async syncMissingPeers(state: RoomConnectionState): Promise<void> {
    if (state.closed || !state.sessionId) return;
    try {
      const peersRes = await this.fetchFn(
        `${this.signalingUrl}/rooms/${encodeURIComponent(state.roomId)}/peers`
      );
      if (!peersRes.ok || state.closed) return;

      const peersData = (await peersRes.json()) as PeersApiResponse;
      const missingSessionIds = peersData.peers
        .map((p) => p.sessionId)
        .filter(
          (sid) => sid !== state.sessionId && !state.remoteChannels.has(sid)
        );

      if (missingSessionIds.length === 0) return;

      const subRes = await this.fetchFn(
        `${this.signalingUrl}/rooms/${encodeURIComponent(state.roomId)}/subscribe`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: state.sessionId,
            peerSessionIds: missingSessionIds,
            dataChannelName: DATA_CHANNEL_NAME,
          }),
        }
      );
      if (!subRes.ok || state.closed) return;

      const subData = (await subRes.json()) as SubscribeApiResponse;
      for (const remote of subData.remoteChannels) {
        this.attachRemoteChannel(state, remote.sessionId, remote.channelId);
      }
    } catch {
      // Ignora falha transitória de descoberta de pares.
    }
  }

  private attachRemoteChannel(
    state: RoomConnectionState,
    peerSessionId: string,
    channelId: number
  ): void {
    if (state.remoteChannels.has(peerSessionId) || state.closed) return;
    const channel = state.pc.createDataChannel(DATA_CHANNEL_NAME, {
      negotiated: true,
      id: channelId,
    });
    channel.onmessage = (event) => {
      const parsed = parseRealtimeEvent(event.data);
      if (!parsed) return;
      for (const listener of state.listeners) {
        listener(parsed);
      }
    };
    state.remoteChannels.set(peerSessionId, channel);
  }

  private async closeRoomState(
    key: string,
    state: RoomConnectionState
  ): Promise<void> {
    state.closed = true;
    this.rooms.delete(key);

    if (state.syncTimer) {
      clearInterval(state.syncTimer);
      state.syncTimer = null;
    }

    try {
      state.localChannel?.close();
      for (const ch of state.remoteChannels.values()) {
        ch.close();
      }
      state.remoteChannels.clear();
      state.pc.close();
    } catch {
      // Ignora erro ao fechar conexão WebRTC.
    }

    if (state.sessionId && this.signalingUrl) {
      try {
        await this.fetchFn(
          `${this.signalingUrl}/rooms/${encodeURIComponent(state.roomId)}/leave`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playerId: state.playerId,
              sessionId: state.sessionId,
            }),
          }
        );
      } catch {
        // Ignora erro de desconexão remota.
      }
    }
  }
}
