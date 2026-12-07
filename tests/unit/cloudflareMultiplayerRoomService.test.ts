import {
  CloudflareMultiplayerRoomService,
  type WebSocketLike,
} from '@/infra/services/cloudflareMultiplayerRoomService';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  ValidationError,
} from '@/model/errors';
import type {
  AdedonhaRoom,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';

function createSampleAdedonhaRoom(code = 'AB1234'): AdedonhaRoom {
  return {
    id: code,
    code,
    gameType: 'adedonha',
    hostId: 'p1',
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    config: {
      columns: ['Personagem Bíblico', 'Livro da Bíblia'],
      selectedPacks: ['Bíblico'],
      roundDurationSeconds: 90,
      totalRounds: 5,
      excludeHardLetters: true,
    },
    currentRound: 1,
    currentLetter: null,
    usedLetters: [],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    players: [
      {
        id: 'p1',
        nickname: 'Douglas',
        isHost: true,
        score: 0,
        stopCount: 0,
        uniqueAnswersCount: 0,
      },
    ],
    submissions: [],
  };
}

function createSampleCidadeDormeRoom(code = 'CD1234'): CidadeDormeRoom {
  return {
    id: code,
    code,
    gameType: 'cidade-dorme',
    hostId: 'p1',
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    currentRound: 1,
    narratorCaption: 'Aguardando jogadores...',
    config: {
      assassinCount: 1,
      revealRoleOnDeath: true,
      narratorVoice: 'masculina',
      nightTurnSeconds: 20,
      dayDebateSeconds: 120,
    },
    players: [
      {
        id: 'p1',
        nickname: 'Douglas',
        isHost: true,
        isAlive: true,
        role: null,
        hasVoted: false,
        isReady: false,
      },
    ],
    allyAssassinIds: [],
    nightTargetId: null,
    nightProtectedId: null,
    dawnReport: null,
    voteReport: null,
    detectiveVerdict: null,
    votesByPlayerId: {},
    winner: null,
  };
}

describe('CloudflareMultiplayerRoomService — HTTP + WebSocket (Adedonha e Cidade Dorme)', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('deve criar sala de Adedonha, salvar sessão local e enviar X-Player-Token nas ações', async () => {
    const sampleRoom = createSampleAdedonhaRoom('PG9999');
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchMock = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.endsWith('/api/rooms/adedonha/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: sampleRoom,
            playerId: 'p1',
            playerToken: 'tok-secret-1',
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room: { ...sampleRoom, phase: 'roulette', currentLetter: 'M' },
        }),
      };
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      undefined,
      fetchMock
    );

    const created = await service.createAdedonhaRoom('Douglas');
    expect(created.code).toBe('PG9999');
    expect(await service.getLocalPlayerId()).toBe('p1');

    const spun = await service.spinAlphabetRoulette('PG9999', 'M');
    expect(spun.currentLetter).toBe('M');
    expect(
      (calls[1].init?.headers as Record<string, string>)['X-Player-Token']
    ).toBe('tok-secret-1');
  });

  it('deve assinar WebSocket do Cidade Dorme e reconectar reconciliando estado', async () => {
    jest.useFakeTimers();
    const sampleCd = createSampleCidadeDormeRoom('CD7777');
    const sockets: WebSocketLike[] = [];
    let getCount = 0;

    const fetchMock = (async (url: string) => {
      if (url.endsWith('/api/rooms/cidade_dorme/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: sampleCd,
            playerId: 'p1',
            playerToken: 'tok-cd-1',
          }),
        };
      }
      getCount += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room: { ...sampleCd, version: 3 },
        }),
      };
    }) as unknown as typeof fetch;

    const wsFactory = () => {
      const ws: WebSocketLike = {
        readyState: 1,
        send: jest.fn(),
        close: jest.fn(),
        onopen: null,
        onmessage: null,
        onerror: null,
        onclose: null,
      };
      sockets.push(ws);
      return ws;
    };

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      undefined,
      fetchMock,
      wsFactory
    );

    await service.createCidadeDormeRoom('Douglas');
    const received: CidadeDormeRoom[] = [];
    const unsubscribe = service.subscribeToCidadeDormeRoom('CD7777', (r) =>
      received.push(r)
    );

    expect(sockets).toHaveLength(1);
    sockets[0].onopen?.();
    sockets[0].onmessage?.({
      data: JSON.stringify({
        type: 'room_update',
        room: { ...sampleCd, version: 2 },
      }),
    });
    expect(received).toHaveLength(1);
    expect(received[0].version).toBe(2);

    // Simula queda e reconexão após 1000 ms
    sockets[0].onclose?.();
    await jest.advanceTimersByTimeAsync(1000);
    expect(sockets).toHaveLength(2);
    sockets[1].onopen?.();
    await jest.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await Promise.resolve();

    expect(getCount).toBe(1);
    expect(received[received.length - 1].version).toBe(3);

    unsubscribe();
    expect(sockets[1].close).toHaveBeenCalled();
  });

  it('deve converter status HTTP 400, 401, 409 e falha de rede em erros de domínio tipados', async () => {
    const makeServiceWithResponse = (status: number, body: unknown) =>
      new CloudflareMultiplayerRoomService(
        { baseUrl: 'https://pg-play.example.workers.dev' },
        undefined,
        (async () => ({
          ok: false,
          status,
          json: async () => body,
        })) as unknown as typeof fetch
      );

    await expect(
      makeServiceWithResponse(400, { error: 'Apelido inválido.' }).joinAdedonhaRoom(
        'PG1234',
        'A'
      )
    ).rejects.toThrow(ValidationError);

    await expect(
      makeServiceWithResponse(403, { error: 'Sem permissão.' }).tallyCidadeDormeVotes(
        'CD1234'
      )
    ).rejects.toThrow(AuthError);

    await expect(
      makeServiceWithResponse(409, { error: 'Sala avançou.' }).triggerAdedonhaStop(
        'PG1234',
        'p1'
      )
    ).rejects.toThrow(ConflictError);

    const abortErrService = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      undefined,
      (async () => {
        const err = new Error('The user aborted a request.');
        err.name = 'AbortError';
        throw err;
      }) as unknown as typeof fetch
    );
    await expect(abortErrService.getAdedonhaRoom('PG1234')).rejects.toThrow(
      DataSourceError
    );
  });
});
