import {
  CloudflareRealtimeChannelClient,
  type DataChannelLike,
  type PeerConnectionLike,
} from '@/infra/services/cloudflareRealtimeChannelClient';

function createFakePeerConnection() {
  const createdChannels: Array<{
    label: string;
    options?: { negotiated?: boolean; id?: number };
    channel: DataChannelLike & { sent: string[] };
  }> = [];
  let closed = false;

  const pc: PeerConnectionLike = {
    connectionState: 'connected',
    onconnectionstatechange: null,
    createDataChannel(label, options) {
      const sent: string[] = [];
      const channel: DataChannelLike & { sent: string[] } = {
        readyState: 'open',
        sent,
        send(data: string) {
          sent.push(data);
        },
        close() {
          this.readyState = 'closed';
        },
        onopen: null,
        onmessage: null,
        onerror: null,
      };
      createdChannels.push({ label, options, channel });
      return channel;
    },
    async createOffer() {
      return { type: 'offer', sdp: 'v=0-mock-offer' };
    },
    async setLocalDescription() {
      return undefined;
    },
    async setRemoteDescription() {
      return undefined;
    },
    close() {
      closed = true;
    },
  };

  return {
    pc,
    createdChannels,
    isClosed: () => closed,
  };
}

describe('CloudflareRealtimeChannelClient', () => {
  it('retorna isSupported=false quando URL ou WebRTC não estão disponíveis', () => {
    const withoutUrl = new CloudflareRealtimeChannelClient({
      signalingUrl: '',
      peerConnectionFactory: () => createFakePeerConnection().pc,
    });
    expect(withoutUrl.isSupported()).toBe(false);

    const withoutWebRtc = new CloudflareRealtimeChannelClient({
      signalingUrl: 'https://signaling.example.workers.dev',
      peerConnectionFactory: () => null,
    });
    expect(withoutWebRtc.isSupported()).toBe(false);

    const supported = new CloudflareRealtimeChannelClient({
      signalingUrl: 'https://signaling.example.workers.dev',
      peerConnectionFactory: () => createFakePeerConnection().pc,
    });
    expect(supported.isSupported()).toBe(true);
  });

  it('conecta via Worker, publica eventos no DataChannel local e recebe eventos de pares remotos', async () => {
    const fake = createFakePeerConnection();
    const fetchCalls: Array<{ url: string; method?: string }> = [];

    const mockFetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      fetchCalls.push({ url, method: init?.method });

      if (url.endsWith('/connect')) {
        return {
          ok: true,
          json: async () => ({
            roomId: 'room-1',
            sessionId: 'sess-local',
            sdpAnswer: 'v=0-mock-answer',
            peers: [],
          }),
        } as Response;
      }

      if (url.endsWith('/datachannels')) {
        return {
          ok: true,
          json: async () => ({
            roomId: 'room-1',
            sessionId: 'sess-local',
            localChannelId: 10,
            remoteChannels: [
              {
                sessionId: 'sess-peer-2',
                channelId: 20,
                dataChannelName: 'room-events',
              },
            ],
            peers: [],
          }),
        } as Response;
      }

      return {
        ok: true,
        json: async () => ({ roomId: 'room-1', peers: [] }),
      } as Response;
    }) as unknown as typeof fetch;

    const client = new CloudflareRealtimeChannelClient({
      signalingUrl: 'https://signaling.example.workers.dev',
      fetchFn: mockFetch,
      peerConnectionFactory: () => fake.pc,
      peerSyncIntervalMs: 60000,
    });

    const received: unknown[] = [];
    const unsubscribe = client.subscribeRoom(
      'room-1',
      'desenho',
      'player-1',
      (ev) => {
        received.push(ev);
      }
    );

    // Aguarda a resolução assíncrona do handshake /connect
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(fetchCalls.some((c) => c.url.endsWith('/rooms/room-1/connect'))).toBe(
      true
    );

    // Publica um evento pelo canal local (id=10)
    const sentOk = client.publishRoomUpdated('room-1', 'desenho', 'player-1', {
      event: 'canvas_delta',
      payload: { roomId: 'room-1', kind: 'append' },
    });
    expect(sentOk).toBe(true);

    const localEntry = fake.createdChannels.find(
      (c) => c.options?.id === 10
    );
    expect(localEntry?.channel.sent).toHaveLength(1);
    expect(localEntry?.channel.sent[0]).toContain('"game":"desenho"');

    // Simula mensagem recebida pelo DataChannel remoto (id=20)
    const remoteEntry = fake.createdChannels.find(
      (c) => c.options?.id === 20
    );
    remoteEntry?.channel.onmessage?.({
      data: JSON.stringify({
        type: 'room_updated',
        roomId: 'room-1',
        game: 'desenho',
        sentAt: '2026-12-03T18:45:00.000Z',
        event: 'canvas_delta',
        payload: { roomId: 'room-1', kind: 'append' },
      }),
    });

    expect(received).toHaveLength(1);

    unsubscribe();
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(fake.isClosed()).toBe(true);
    expect(fetchCalls.some((c) => c.url.endsWith('/rooms/room-1/leave'))).toBe(
      true
    );
  });
});
