export { MultiplayerRoomDO } from './multiplayerRoomDO';
import type { GameType } from './roomTypes';

export interface Env {
  MULTIPLAYER_ROOM?: DurableObjectNamespace;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Player-Token',
};

const PIN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomPin(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += PIN_ALPHABET[bytes[i] % PIN_ALPHABET.length];
  }
  return code;
}

function parseGameType(raw: string): GameType | null {
  if (raw === 'adedonha' || raw === 'cidade_dorme' || raw === 'desenho') {
    return raw;
  }
  return null;
}

function withCors(response: Response): Response {
  if (response.status === 101) return response;
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function handleMultiplayerRoutes(
  request: Request,
  env: Env,
  url: URL
): Promise<Response | null> {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api' || parts[1] !== 'rooms') {
    return null;
  }

  if (!env.MULTIPLAYER_ROOM) {
    return jsonResponse(
      {
        error:
          'O modo de salas online está indisponível no momento. Tente novamente em instantes.',
        code: 'service_unavailable',
      },
      503
    );
  }

  const gameType = parseGameType(parts[2] ?? '');
  if (!gameType) {
    return jsonResponse(
      { error: 'Esse jogo não foi reconhecido. Volte e escolha o jogo novamente.', code: 'validation' },
      400
    );
  }

  if (parts.length === 4 && parts[3] === 'create' && request.method === 'POST') {
    const rawBody = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateRoomPin();
      const id = env.MULTIPLAYER_ROOM.idFromName(code);
      const stub = env.MULTIPLAYER_ROOM.get(id);
      const res = await stub.fetch('https://room.internal/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...rawBody,
          gameType,
          code,
        }),
      });
      if (res.status !== 409 || attempt === 4) {
        return withCors(res);
      }
    }

    return jsonResponse(
      { error: 'Não foi possível gerar um código de sala disponível.' },
      409
    );
  }

  const rawCode = (parts[3] ?? '').trim().toUpperCase();
  if (!rawCode) {
    return jsonResponse({ error: 'Código da sala obrigatório.' }, 400);
  }

  const id = env.MULTIPLAYER_ROOM.idFromName(rawCode);
  const stub = env.MULTIPLAYER_ROOM.get(id);

  if (parts.length === 5 && parts[4] === 'join' && request.method === 'POST') {
    const rawBody = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const res = await stub.fetch('https://room.internal/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rawBody, gameType }),
    });
    return withCors(res);
  }

  if (parts.length === 4 && request.method === 'GET') {
    const forwardUrl = new URL('https://room.internal/state');
    forwardUrl.searchParams.set('gameType', gameType);
    const viewerPlayerId = url.searchParams.get('viewerPlayerId');
    if (viewerPlayerId) {
      forwardUrl.searchParams.set('viewerPlayerId', viewerPlayerId);
    }
    const headers = new Headers();
    const token = request.headers.get('X-Player-Token');
    if (token) headers.set('X-Player-Token', token);

    const res = await stub.fetch(forwardUrl.toString(), {
      method: 'GET',
      headers,
    });
    return withCors(res);
  }

  if (parts.length === 5 && parts[4] === 'ws' && request.method === 'GET') {
    const forwardUrl = new URL('https://room.internal/ws');
    forwardUrl.search = url.search;
    return stub.fetch(new Request(forwardUrl.toString(), request));
  }

  if (
    parts.length === 6 &&
    parts[4] === 'actions' &&
    request.method === 'POST'
  ) {
    const action = parts[5];
    const headers = new Headers({ 'Content-Type': 'application/json' });
    const token = request.headers.get('X-Player-Token');
    if (token) headers.set('X-Player-Token', token);

    const res = await stub.fetch(`https://room.internal/actions/${action}`, {
      method: 'POST',
      headers,
      body: await request.text(),
    });
    return withCors(res);
  }

  return jsonResponse(
    {
      error:
        'Não foi possível encontrar esta sala. Confira o código PIN e tente novamente.',
      code: 'not_found',
    },
    404
  );
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      const url = new URL(request.url);
      if (url.pathname === '/health') {
        return jsonResponse({ ok: true });
      }

      const multiplayerRes = await handleMultiplayerRoutes(request, env, url);
      if (multiplayerRes) {
        return multiplayerRes;
      }

      return jsonResponse(
        {
          error:
            'Não foi possível encontrar esta sala. Confira o código PIN e tente novamente.',
          code: 'not_found',
        },
        404
      );
    } catch {
      return jsonResponse(
        {
          error:
            'Não foi possível conectar com a sala online agora. Tente novamente em instantes.',
          code: 'internal',
        },
        500
      );
    }
  },
};
