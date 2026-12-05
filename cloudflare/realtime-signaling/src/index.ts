export interface Env {
  CLOUDFLARE_REALTIME_APP_ID: string;
  CLOUDFLARE_REALTIME_BASE_URL?: string;
  CLOUDFLARE_REALTIME_API_TOKEN: string;
  ROOM_REGISTRY?: DurableObjectNamespace;
}

type PeerRecord = {
  playerId: string;
  sessionId: string;
  dataChannelName: string;
  connectedAt: string;
};

type ConnectRequest = {
  playerId: string;
  sdpOffer: string;
  dataChannelName?: string;
};

type SubscribeRequest = {
  sessionId: string;
  peerSessionIds: string[];
  dataChannelName?: string;
};

type LeaveRequest = {
  playerId?: string;
  sessionId?: string;
};

type CloudflareSessionResponse = {
  sessionId: string;
  sessionDescription?: {
    type: 'answer' | 'offer';
    sdp: string;
  };
  errorCode?: string;
  errorDescription?: string;
};

type CloudflareDataChannelItem = {
  location: 'local' | 'remote';
  dataChannelName: string;
  sessionId?: string;
  id?: number;
};

type CloudflareDataChannelsResponse = {
  dataChannels?: CloudflareDataChannelItem[];
  errorCode?: string;
  errorDescription?: string;
};

const DEFAULT_CHANNEL_NAME = 'room-events';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

async function callCloudflareRealtime<T>(
  env: Env,
  path: string,
  body: unknown
): Promise<T> {
  const baseUrl = (
    env.CLOUDFLARE_REALTIME_BASE_URL ?? 'https://rtc.live.cloudflare.com/v1'
  ).replace(/\/$/, '');
  const url = `${baseUrl}/apps/${env.CLOUDFLARE_REALTIME_APP_ID}${path}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.CLOUDFLARE_REALTIME_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json()) as T & {
    errorCode?: string;
    errorDescription?: string;
  };

  if (!response.ok || payload.errorCode) {
    throw new Error(
      payload.errorDescription ??
        payload.errorCode ??
        `Cloudflare Realtime HTTP ${response.status}`
    );
  }

  return payload;
}

/**
 * Durable Object que mantém a lista consistente de sessões WebRTC ativas por sala.
 */
export class RoomSignalingRegistry implements DurableObject {
  private readonly state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const peers =
      (await this.state.storage.get<Record<string, PeerRecord>>('peers')) ?? {};

    if (request.method === 'GET' && url.pathname === '/peers') {
      return jsonResponse({ peers: Object.values(peers) });
    }

    if (request.method === 'POST' && url.pathname === '/peers') {
      const peer = (await request.json()) as PeerRecord;
      peers[peer.sessionId] = peer;
      await this.state.storage.put('peers', peers);
      return jsonResponse({ peers: Object.values(peers) });
    }

    if (request.method === 'POST' && url.pathname === '/remove') {
      const body = (await request.json()) as LeaveRequest;
      for (const [sid, record] of Object.entries(peers)) {
        if (
          (body.sessionId && sid === body.sessionId) ||
          (body.playerId && record.playerId === body.playerId)
        ) {
          delete peers[sid];
        }
      }
      await this.state.storage.put('peers', peers);
      return jsonResponse({ peers: Object.values(peers) });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  }
}

const memoryFallbackRooms = new Map<string, Map<string, PeerRecord>>();

async function listRoomPeers(env: Env, roomId: string): Promise<PeerRecord[]> {
  if (env.ROOM_REGISTRY) {
    const id = env.ROOM_REGISTRY.idFromName(roomId);
    const stub = env.ROOM_REGISTRY.get(id);
    const res = await stub.fetch('https://room.internal/peers');
    const data = (await res.json()) as { peers: PeerRecord[] };
    return data.peers;
  }
  const map = memoryFallbackRooms.get(roomId);
  return map ? Array.from(map.values()) : [];
}

async function registerRoomPeer(
  env: Env,
  roomId: string,
  peer: PeerRecord
): Promise<PeerRecord[]> {
  if (env.ROOM_REGISTRY) {
    const id = env.ROOM_REGISTRY.idFromName(roomId);
    const stub = env.ROOM_REGISTRY.get(id);
    const res = await stub.fetch('https://room.internal/peers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(peer),
    });
    const data = (await res.json()) as { peers: PeerRecord[] };
    return data.peers;
  }
  const map = memoryFallbackRooms.get(roomId) ?? new Map<string, PeerRecord>();
  map.set(peer.sessionId, peer);
  memoryFallbackRooms.set(roomId, map);
  return Array.from(map.values());
}

async function removeRoomPeer(
  env: Env,
  roomId: string,
  body: LeaveRequest
): Promise<PeerRecord[]> {
  if (env.ROOM_REGISTRY) {
    const id = env.ROOM_REGISTRY.idFromName(roomId);
    const stub = env.ROOM_REGISTRY.get(id);
    const res = await stub.fetch('https://room.internal/remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { peers: PeerRecord[] };
    return data.peers;
  }
  const map = memoryFallbackRooms.get(roomId);
  if (!map) return [];
  for (const [sid, record] of map.entries()) {
    if (
      (body.sessionId && sid === body.sessionId) ||
      (body.playerId && record.playerId === body.playerId)
    ) {
      map.delete(sid);
    }
  }
  return Array.from(map.values());
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return jsonResponse({ ok: true, appId: env.CLOUDFLARE_REALTIME_APP_ID });
    }

    if (!env.CLOUDFLARE_REALTIME_API_TOKEN) {
      return jsonResponse(
        { error: 'CLOUDFLARE_REALTIME_API_TOKEN nao configurado no Worker.' },
        500
      );
    }

    const match = url.pathname.match(
      /^\/rooms\/([^/]+)\/(connect|datachannels|subscribe|peers|leave)$/
    );
    if (!match) {
      return jsonResponse({ error: 'Rota invalida' }, 404);
    }

    const roomId = decodeURIComponent(match[1]);
    const action = match[2];

    try {
      if (action === 'peers' && request.method === 'GET') {
        const peers = await listRoomPeers(env, roomId);
        return jsonResponse({ roomId, peers });
      }

      if (action === 'leave' && request.method === 'POST') {
        const body = (await request.json()) as LeaveRequest;
        const peers = await removeRoomPeer(env, roomId, body);
        return jsonResponse({ roomId, peers });
      }

      if (action === 'connect' && request.method === 'POST') {
        const body = (await request.json()) as ConnectRequest;
        if (!body.playerId || !body.sdpOffer) {
          return jsonResponse(
            { error: 'playerId e sdpOffer sao obrigatorios' },
            400
          );
        }

        const dataChannelName = body.dataChannelName ?? DEFAULT_CHANNEL_NAME;

        const sessionRes =
          await callCloudflareRealtime<CloudflareSessionResponse>(
            env,
            '/sessions/new',
            {
              sessionDescription: {
                type: 'offer',
                sdp: body.sdpOffer,
              },
            }
          );

        const allPeers = await registerRoomPeer(env, roomId, {
          playerId: body.playerId,
          sessionId: sessionRes.sessionId,
          dataChannelName,
          connectedAt: new Date().toISOString(),
        });

        return jsonResponse({
          roomId,
          sessionId: sessionRes.sessionId,
          sdpAnswer: sessionRes.sessionDescription?.sdp ?? '',
          peers: allPeers,
        });
      }

      if (action === 'datachannels' && request.method === 'POST') {
        const body = (await request.json()) as {
          sessionId: string;
          dataChannelName?: string;
        };
        if (!body.sessionId) {
          return jsonResponse({ error: 'sessionId e obrigatorio' }, 400);
        }

        const dataChannelName = body.dataChannelName ?? DEFAULT_CHANNEL_NAME;
        const existingPeers = await listRoomPeers(env, roomId);
        const remotePeerTargets = existingPeers.filter(
          (p) => p.sessionId !== body.sessionId
        );

        // Cloudflare Realtime SFU exige chamadas separadas para push (local) e pull (remote).
        const localDcRes =
          await callCloudflareRealtime<CloudflareDataChannelsResponse>(
            env,
            `/sessions/${body.sessionId}/datachannels/new`,
            {
              dataChannels: [
                {
                  location: 'local',
                  dataChannelName,
                },
              ],
            }
          );

        const localChannel = (localDcRes.dataChannels ?? []).find(
          (c) => c.location === 'local'
        );

        let remoteChannels: Array<{
          sessionId: string;
          channelId: number;
          dataChannelName: string;
        }> = [];

        if (remotePeerTargets.length > 0) {
          const remoteDcRes =
            await callCloudflareRealtime<CloudflareDataChannelsResponse>(
              env,
              `/sessions/${body.sessionId}/datachannels/new`,
              {
                dataChannels: remotePeerTargets.map((p) => ({
                  location: 'remote' as const,
                  sessionId: p.sessionId,
                  dataChannelName: p.dataChannelName,
                })),
              }
            );

          remoteChannels = (remoteDcRes.dataChannels ?? [])
            .filter((c) => typeof c.id === 'number')
            .map((c) => ({
              sessionId: c.sessionId ?? '',
              channelId: c.id as number,
              dataChannelName: c.dataChannelName,
            }));
        }

        return jsonResponse({
          roomId,
          sessionId: body.sessionId,
          localChannelId: localChannel?.id ?? null,
          remoteChannels,
          peers: existingPeers,
        });
      }

      if (action === 'subscribe' && request.method === 'POST') {
        const body = (await request.json()) as SubscribeRequest;
        if (!body.sessionId || !Array.isArray(body.peerSessionIds)) {
          return jsonResponse(
            { error: 'sessionId e peerSessionIds sao obrigatorios' },
            400
          );
        }

        if (body.peerSessionIds.length === 0) {
          return jsonResponse({ remoteChannels: [] });
        }

        const dataChannelName = body.dataChannelName ?? DEFAULT_CHANNEL_NAME;
        const dcRes =
          await callCloudflareRealtime<CloudflareDataChannelsResponse>(
            env,
            `/sessions/${body.sessionId}/datachannels/new`,
            {
              dataChannels: body.peerSessionIds.map((peerSid) => ({
                location: 'remote',
                sessionId: peerSid,
                dataChannelName,
              })),
            }
          );

        const remoteChannels = (dcRes.dataChannels ?? [])
          .filter((c) => typeof c.id === 'number')
          .map((c) => ({
            sessionId: c.sessionId ?? '',
            channelId: c.id as number,
            dataChannelName: c.dataChannelName,
          }));

        return jsonResponse({ remoteChannels });
      }

      return jsonResponse({ error: 'Metodo nao suportado' }, 405);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro interno de sinalizacao';
      return jsonResponse({ error: message }, 502);
    }
  },
};
