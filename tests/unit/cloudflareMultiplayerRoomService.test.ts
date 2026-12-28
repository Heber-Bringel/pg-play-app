import {
  CloudflareMultiplayerRoomService,
  type WebSocketLike,
} from '@/infra/services/cloudflareMultiplayerRoomService';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  TimeoutError,
  ValidationError,
} from '@/model/errors';
import type {
  AdedonhaRoom,
  CidadeDormeRoom,
  RoomConnectionEvent,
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
      nightTurnSeconds: 30,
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
      (async () => {
        const err = new Error('The user aborted a request.');
        err.name = 'AbortError';
        throw err;
      }) as unknown as typeof fetch
    );
    await expect(abortErrService.getAdedonhaRoom('PG1234')).rejects.toThrow(
      DataSourceError
    );

    // Bug 2 (#189): startTallyPhase sempre envia classifiedSubmissions como array e mascara erros crus de JS
    let capturedBody = '';
    const tallyService = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      (async (_url: string, init?: RequestInit) => {
        capturedBody = String(init?.body ?? '');
        return {
          ok: false,
          status: 500,
          json: async () => ({
            error: "Cannot read properties of undefined (reading 'map')",
          }),
        };
      }) as unknown as typeof fetch
    );
    await expect(
      tallyService.startTallyPhase('PG1234', undefined, 'stop_countdown')
    ).rejects.toThrow(/Não foi possível conectar com a sala online/i);
    expect(JSON.parse(capturedBody)).toEqual({
      classifiedSubmissions: [],
      expectedPhase: 'stop_countdown',
    });
  });
});

describe('CloudflareMultiplayerRoomService — sessão persistida, RNF11 e encerramento de sala', () => {
  const BASE_URL = 'https://pg-play.example.workers.dev';

  function createMemoryStore() {
    const data = new Map<string, string>();
    return {
      data,
      store: {
        getItem: async (key: string) => data.get(key) ?? null,
        setItem: async (key: string, value: string) => {
          data.set(key, value);
        },
        removeItem: async (key: string) => {
          data.delete(key);
        },
      },
    };
  }

  function createSocketFactory() {
    const sockets: WebSocketLike[] = [];
    const urls: string[] = [];
    const factory = (url: string) => {
      urls.push(url);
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
    return { sockets, urls, factory };
  }

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve restaurar a sessão do armazenamento local após reiniciar o app e limpá-la ao sair', async () => {
    const sampleCd = createSampleCidadeDormeRoom('CD5555');
    const { data, store } = createMemoryStore();
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchMock = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.endsWith('/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: sampleCd,
            playerId: 'p1',
            playerToken: 'tok-persist',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ room: sampleCd }) };
    }) as unknown as typeof fetch;

    const firstRun = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      undefined,
      undefined,
      store
    );
    await firstRun.createCidadeDormeRoom('Douglas');
    await Promise.resolve();
    expect(data.size).toBe(1);

    // Nova instância simula o app reaberto: memória vazia, armazenamento preservado
    const afterRestart = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      undefined,
      undefined,
      store
    );
    expect(await afterRestart.getLocalPlayerId('CD5555')).toBe('p1');

    await afterRestart.getCidadeDormeRoom('CD5555', 'p3');
    const getCall = calls[calls.length - 1];
    // Identidade só pelo token: nada de viewerPlayerId na URL (RNF11)
    expect(getCall.url).not.toContain('viewerPlayerId');
    expect(
      (getCall.init?.headers as Record<string, string>)['X-Player-Token']
    ).toBe('tok-persist');

    await afterRestart.leaveCidadeDormeRoom('CD5555', 'p1');
    await Promise.resolve();
    expect(data.size).toBe(0);
    expect(await afterRestart.getLocalPlayerId('CD5555')).toBeNull();
  });

  it('deve aguardar a persistência da sessão ao criar e reenviar X-Player-Token no join', async () => {
    const sampleCd = createSampleCidadeDormeRoom('CD8888');
    const data = new Map<string, string>();
    const saveGate = { release: (): void => {} };
    let firstSaveStarted = false;
    const store = {
      getItem: async (key: string) => data.get(key) ?? null,
      setItem: async (key: string, value: string) => {
        if (
          !firstSaveStarted &&
          key === '@pgplay:multiplayer-session:v1:CD8888'
        ) {
          firstSaveStarted = true;
          await new Promise<void>((resolve) => {
            saveGate.release = resolve;
          });
        }
        data.set(key, value);
      },
      removeItem: async (key: string) => {
        data.delete(key);
      },
    };
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchMock = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.endsWith('/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: sampleCd,
            playerId: 'p1',
            playerToken: 'tok-create',
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room: { ...sampleCd, version: 2 },
          playerId: 'p1',
          playerToken: 'tok-create',
          resumed: true,
        }),
      };
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      undefined,
      undefined,
      store
    );

    let createResolved = false;
    const createPromise = service.createCidadeDormeRoom('Douglas').then((room) => {
      createResolved = true;
      return room;
    });
    for (let i = 0; i < 8; i += 1) {
      await Promise.resolve();
    }
    expect(firstSaveStarted).toBe(true);
    expect(createResolved).toBe(false);

    saveGate.release();
    await createPromise;
    expect(createResolved).toBe(true);
    expect(data.get('@pgplay:multiplayer-session:v1:CD8888')).toBe(
      JSON.stringify({ playerId: 'p1', token: 'tok-create' })
    );

    const resumed = await service.joinCidadeDormeRoom('cd8888', 'Douglas');
    expect(resumed.version).toBe(2);
    const joinCall = calls.find((call) => call.url.endsWith('/join'));
    expect(joinCall).toBeTruthy();
    expect(
      (joinCall?.init?.headers as Record<string, string>)['X-Player-Token']
    ).toBe('tok-create');
  });

  it('deve abrir o WebSocket só com o token da sessão, sem viewerPlayerId', async () => {
    const sampleCd = createSampleCidadeDormeRoom('CD6666');
    const { urls, factory } = createSocketFactory();
    const fetchMock = (async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        room: sampleCd,
        playerId: 'p1',
        playerToken: 'tok ws/1',
      }),
    })) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      factory,
      undefined,
      null
    );
    await service.createCidadeDormeRoom('Douglas');
    const unsubscribe = service.subscribeToCidadeDormeRoom('CD6666', () => {});

    expect(urls[0]).toBe(
      'wss://pg-play.example.workers.dev/api/rooms/cidade_dorme/CD6666/ws?token=tok%20ws%2F1'
    );
    unsubscribe();
  });

  it('deve parar de reconectar quando o servidor avisa que a sala foi encerrada', async () => {
    jest.useFakeTimers();
    const { sockets, factory } = createSocketFactory();
    const fetchMock = (async () => ({
      ok: true,
      status: 200,
      json: async () => ({ room: createSampleAdedonhaRoom('PG4040') }),
    })) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      factory,
      undefined,
      null
    );

    // Aviso explícito por mensagem
    service.subscribeToRoom('PG4040', () => {});
    sockets[0].onmessage?.({
      data: JSON.stringify({ type: 'room_closed', reason: 'Sala encerrada.' }),
    });
    expect(sockets[0].close).toHaveBeenCalled();
    sockets[0].onclose?.({ code: 4404 });
    await jest.advanceTimersByTimeAsync(10_000);
    expect(sockets).toHaveLength(1);

    // Fechamento com código de sala encerrada
    service.subscribeToRoom('PG4040', () => {});
    sockets[1].onclose?.({ code: 4404 });
    await jest.advanceTimersByTimeAsync(10_000);
    expect(sockets).toHaveLength(2);
  });

  it('deve parar de reconectar quando a sala não existe mais (404) e seguir tentando em falha de rede', async () => {
    jest.useFakeTimers();
    const { sockets, factory } = createSocketFactory();
    let mode: 'network' | 'gone' = 'network';
    const fetchMock = (async () => {
      if (mode === 'network') {
        throw new Error('Network request failed');
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({
          error: 'Sala não encontrada. Verifique o código PIN.',
          code: 'not_found',
        }),
      };
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      factory,
      undefined,
      null
    );

    service.subscribeToDesenhoRoom('DR4040', () => {});
    expect(sockets).toHaveLength(1);

    // Queda de rede: reconecta mesmo sem conseguir reconciliar por HTTP
    sockets[0].onclose?.({ code: 1006 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(sockets).toHaveLength(2);

    // Sala apagada no servidor: a reconciliação recebe 404 e a reconexão para
    mode = 'gone';
    sockets[1].onclose?.({ code: 1006 });
    await jest.advanceTimersByTimeAsync(30_000);
    expect(sockets).toHaveLength(2);
  });

  it('deve lançar TimeoutError com código TIMEOUT quando a requisição exceder o tempo limite', async () => {
    const fetchMock = (async (_url: string, init?: RequestInit) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      fetchMock,
      undefined,
      20,
      null
    );

    let captured: unknown;
    try {
      await service.createAdedonhaRoom('Douglas');
    } catch (err: unknown) {
      captured = err;
    }

    expect(captured).toBeInstanceOf(TimeoutError);
    expect(captured).toBeInstanceOf(DataSourceError);
    expect((captured as TimeoutError).code).toBe('TIMEOUT');
  });

  it('mapeia duplicate_nickname (inclusive com palavra técnica), wrong_game e player_kicked (#187/#198)', async () => {
    const dupFetch = (async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        error: 'O apelido "Api" já está em uso nesta sala. Escolha outro apelido e tente novamente.',
        code: 'duplicate_nickname',
      }),
    })) as unknown as typeof fetch;

    const dupService = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      dupFetch,
      createSocketFactory().factory,
      undefined,
      null
    );

    await expect(
      dupService.joinDesenhoRoom('8NJRQC', 'Api')
    ).rejects.toMatchObject({
      name: 'ConflictError',
      code: 'DUPLICATE_NICKNAME',
    });
    try {
      await dupService.joinDesenhoRoom('8NJRQC', 'Api');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ConflictError);
      expect((err as ConflictError).message).toContain('apelido');
      expect((err as ConflictError).message).not.toContain(
        'Outra pessoa atualizou a sala'
      );
    }

    const wrongGameFetch = (async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        error:
          'Este código PIN pertence a uma sala de Adedonha. Abra esse jogo e entre por lá.',
        code: 'wrong_game',
        actualGameType: 'adedonha',
      }),
    })) as unknown as typeof fetch;

    const wrongGameService = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      wrongGameFetch,
      createSocketFactory().factory,
      undefined,
      null
    );

    try {
      await wrongGameService.joinDesenhoRoom('AD1234', 'Ana');
      throw new Error('Deveria falhar');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ConflictError);
      expect((err as ConflictError).code).toBe('WRONG_GAME');
      expect((err as ConflictError).message).toContain('Adedonha');
    }

    const finishedFetch = (async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        error:
          'Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente.',
        code: 'room_finished',
      }),
    })) as unknown as typeof fetch;

    const finishedService = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      finishedFetch,
      createSocketFactory().factory,
      undefined,
      null
    );

    await expect(
      finishedService.joinDesenhoRoom('DR9999', 'Davi')
    ).rejects.toMatchObject({
      name: 'ConflictError',
      code: 'ROOM_FINISHED',
    });

    const { sockets, factory } = createSocketFactory();
    const kickedFetch = (async (url: string) => {
      if (url.endsWith('/join')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: createSampleAdedonhaRoom('KK1234'),
            playerId: 'p2',
            playerToken: 'tok-kicked',
          }),
        };
      }
      return {
        ok: false,
        status: 403,
        json: async () => ({
          error: 'Você foi removido da sala pelo Moderador.',
          code: 'player_kicked',
        }),
      };
    }) as unknown as typeof fetch;

    const kickedService = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      kickedFetch,
      factory,
      undefined,
      null
    );
    await kickedService.joinAdedonhaRoom('KK1234', 'Ana');
    expect(await kickedService.getLocalPlayerId('KK1234')).toBe('p2');

    await expect(
      kickedService.submitPlayerAnswers('KK1234', 'p2', {})
    ).rejects.toMatchObject({
      name: 'AuthError',
      code: 'PLAYER_KICKED',
    });
    expect(await kickedService.getLocalPlayerId('KK1234')).toBeNull();

    // WebSocket recebendo player_kicked também encerra sem reconectar
    kickedService.subscribeToRoom('KK1234', () => {});
    sockets[0].onmessage?.({
      data: JSON.stringify({
        type: 'player_kicked',
        reason: 'Você foi removido da sala pelo Moderador.',
      }),
    });
    expect(sockets[0].close).toHaveBeenCalled();
  });

  it('deve sanitizar CONFLICT_PHASE para mensagem amigável em resposta 409 da Adedonha (Issue #201)', async () => {
    const fetchMock = (async () => ({
      ok: false,
      status: 409,
      json: async () => ({
        error: 'CONFLICT_PHASE: Envio de respostas encerrado para esta rodada.',
        code: 'conflict',
      }),
    })) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      undefined,
      undefined,
      null
    );

    await expect(service.triggerAdedonhaStop('PG9999', 'p1')).rejects.toThrow(
      'O tempo de envio desta rodada acabou.'
    );
  });

  it('deve filtrar jargão técnico sem diferenciar maiúsculas e códigos internos em UPPER_SNAKE_CASE', async () => {
    const technicalMessages = [
      'Network request failed',
      'Failed to fetch',
      'Erro no Cloudflare Durable Object',
      'Supabase indisponível',
      'INTERNAL_ROOM_FAULT',
    ];

    for (const rawError of technicalMessages) {
      const fetchMock = (async () => ({
        ok: false,
        status: 500,
        json: async () => ({
          error: rawError,
          code: 'internal',
        }),
      })) as unknown as typeof fetch;

      const service = new CloudflareMultiplayerRoomService(
        { baseUrl: BASE_URL },
        fetchMock,
        undefined,
        undefined,
        null
      );

      await expect(service.triggerAdedonhaStop('PG9999', 'p1')).rejects.toThrow(
        'Não foi possível conectar com a sala online agora. Verifique sua internet e tente novamente.'
      );
    }
  });

  it('deve emitir eventos connected, reconnecting, disconnected, closed e kicked (#207)', async () => {
    jest.useFakeTimers();
    const { sockets, factory } = createSocketFactory();
    const { store, data } = createMemoryStore();
    let httpMode: 'ok' | 'network' | 'gone' = 'network';
    const fetchMock = (async (url: string) => {
      if (url.endsWith('/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: createSampleAdedonhaRoom('EV2070'),
            playerId: 'p1',
            playerToken: 'tok-ev-207',
          }),
        };
      }
      if (httpMode === 'network') {
        throw new Error('Network request failed');
      }
      if (httpMode === 'gone') {
        return {
          ok: false,
          status: 404,
          json: async () => ({
            error: 'Sala não encontrada.',
            code: 'not_found',
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ room: createSampleAdedonhaRoom('EV2070') }),
      };
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      factory,
      undefined,
      store
    );

    await service.createAdedonhaRoom('Douglas');
    expect(data.size).toBe(1);

    const events: RoomConnectionEvent[] = [];
    const unsubscribe = service.subscribeToRoom(
      'EV2070',
      () => {},
      (ev) => events.push(ev)
    );

    // 1. Conexão inicial aberta
    sockets[0].onopen?.();
    expect(events[0]).toEqual({ status: 'connected' });

    // 2. Quedas 1 e 2 -> reconnecting; queda 3 -> disconnected
    sockets[0].onclose?.({ code: 1006 });
    expect(events[1]).toEqual({ status: 'reconnecting', attempt: 1 });
    await jest.advanceTimersByTimeAsync(1000);

    sockets[1].onclose?.({ code: 1006 });
    expect(events[2]).toEqual({ status: 'reconnecting', attempt: 2 });
    await jest.advanceTimersByTimeAsync(2000);

    sockets[2].onclose?.({ code: 1006 });
    expect(events[3]).toEqual({ status: 'disconnected', attempt: 3 });

    // 3. Reconciliação OK e socket reaberto -> connected
    httpMode = 'ok';
    await jest.advanceTimersByTimeAsync(4000);
    sockets[3].onopen?.();
    expect(events[4]).toEqual({ status: 'connected' });

    // 4. room_closed com reason técnica é sanitizada, limpa sessão e emite closed 1x
    sockets[3].onmessage?.({
      data: JSON.stringify({ type: 'room_closed', reason: 'inactivity' }),
    });
    sockets[3].onclose?.({ code: 4404 });
    expect(events[5]).toEqual({
      status: 'closed',
      reason:
        'Esta sala foi encerrada. Volte para a tela de entrada para criar ou entrar em outra sala.',
    });
    expect(events).toHaveLength(6);
    expect(data.size).toBe(0);
    unsubscribe();

    // 5. Reconciliação HTTP 404 emite closed
    const events404: RoomConnectionEvent[] = [];
    httpMode = 'gone';
    service.subscribeToCidadeDormeRoom(
      'CD4040',
      () => {},
      (ev) => events404.push(ev)
    );
    await Promise.resolve();
    await Promise.resolve();
    const sock404 = sockets[sockets.length - 1];
    sock404.onclose?.({ code: 1006 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(events404.map((e) => e.status)).toEqual(['reconnecting', 'closed']);

    // 6. Fechamento 4403 ou mensagem player_kicked emite kicked e limpa sessão
    const eventsKick: RoomConnectionEvent[] = [];
    service.subscribeToDesenhoRoom(
      'DR4403',
      () => {},
      (ev) => eventsKick.push(ev)
    );
    await Promise.resolve();
    await Promise.resolve();
    const sockKick = sockets[sockets.length - 1];
    sockKick.onclose?.({ code: 4403 });
    expect(eventsKick).toEqual([
      {
        status: 'kicked',
        reason: 'Você foi removido da sala pelo Moderador.',
      },
    ]);
  });

  it('deve recuperar o token do AsyncStorage ao abrir o WebSocket após reinício e cancelar com segurança no unmount (#207)', async () => {
    const { store, data } = createMemoryStore();
    data.set(
      '@pgplay:multiplayer-session:v1:REST99',
      JSON.stringify({ playerId: 'p9', token: 'tok-from-storage' })
    );

    const { urls, factory } = createSocketFactory();
    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      (async () => ({
        ok: true,
        status: 200,
        json: async () => ({ room: createSampleAdedonhaRoom('REST99') }),
      })) as unknown as typeof fetch,
      factory,
      undefined,
      store
    );

    const unsub = service.subscribeToRoom('REST99', () => {});
    await Promise.resolve();
    await Promise.resolve();

    expect(urls).toHaveLength(1);
    expect(urls[0]).toBe(
      'wss://pg-play.example.workers.dev/api/rooms/adedonha/REST99/ws?token=tok-from-storage'
    );
    unsub();

    // Unmount antes da resolução assíncrona do storage não deve abrir socket órfão
    let resolvePendingGet!: (value: string | null) => void;
    const slowStore = {
      getItem: () =>
        new Promise<string | null>((resolve) => {
          resolvePendingGet = resolve;
        }),
      setItem: async () => {},
      removeItem: async () => {},
    };
    const { urls: slowUrls, factory: slowFactory } = createSocketFactory();
    const slowService = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      (async () => ({
        ok: true,
        status: 200,
        json: async () => ({ room: createSampleAdedonhaRoom('SLOW01') }),
      })) as unknown as typeof fetch,
      slowFactory,
      undefined,
      slowStore
    );

    const unsubBeforeResolve = slowService.subscribeToRoom('SLOW01', () => {});
    unsubBeforeResolve();
    resolvePendingGet(
      JSON.stringify({ playerId: 'p1', token: 'tok-too-late' })
    );
    await Promise.resolve();
    await Promise.resolve();

    expect(slowUrls).toHaveLength(0);
  });
  it('deve reconectar na hora com reconnectRoom, sem esperar o backoff nem abrir socket duplicado (#207)', async () => {
    jest.useFakeTimers();
    const { sockets, factory } = createSocketFactory();
    let roomGets = 0;
    const fetchMock = (async (url: string) => {
      if (url.endsWith('/create')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: createSampleAdedonhaRoom('RN2070'),
            playerId: 'p1',
            playerToken: 'tok-rn-207',
          }),
        };
      }
      roomGets += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({ room: createSampleAdedonhaRoom('RN2070') }),
      };
    }) as unknown as typeof fetch;
    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      fetchMock,
      factory,
      undefined,
      null
    );
    await service.createAdedonhaRoom('Douglas');

    const events: RoomConnectionEvent[] = [];
    const lastEvent = () => events[events.length - 1];
    const unsubscribe = service.subscribeToRoom(
      'RN2070',
      () => {},
      (ev) => events.push(ev)
    );
    sockets[0].onopen?.();

    // Socket aberto: "Tentar novamente" não abre uma segunda conexão
    service.reconnectRoom('RN2070');
    expect(sockets).toHaveLength(1);
    expect(lastEvent()).toEqual({ status: 'connected' });

    // Três quedas seguidas: sem conexão, próxima tentativa só em 4 s
    sockets[0].readyState = 3;
    sockets[0].onclose?.({ code: 1006 });
    await jest.advanceTimersByTimeAsync(1000);
    sockets[1].readyState = 3;
    sockets[1].onclose?.({ code: 1006 });
    await jest.advanceTimersByTimeAsync(2000);
    sockets[2].readyState = 3;
    sockets[2].onclose?.({ code: 1006 });
    expect(lastEvent()).toEqual({ status: 'disconnected', attempt: 3 });
    const getsBeforeRetry = roomGets;

    // "Tentar novamente": descarta o socket morto, reconcilia e reabre já
    service.reconnectRoom('RN2070');
    expect(lastEvent()).toEqual({ status: 'reconnecting', attempt: 1 });
    expect(sockets[2].close).toHaveBeenCalled();
    expect(sockets[2].onclose).toBeNull();
    await jest.advanceTimersByTimeAsync(0);
    expect(roomGets).toBe(getsBeforeRetry + 1);
    expect(sockets).toHaveLength(4);
    sockets[3].onopen?.();
    expect(lastEvent()).toEqual({ status: 'connected' });

    // A espera antiga de 4 s foi cancelada: nada de socket extra depois
    await jest.advanceTimersByTimeAsync(8000);
    expect(sockets).toHaveLength(4);

    // Depois de sair da sala, reconnectRoom não faz nada
    unsubscribe();
    service.reconnectRoom('RN2070');
    expect(sockets).toHaveLength(4);
  });

  it('deve trocar motivo curto ou técnico de sala encerrada pela orientação de voltar à entrada (#207)', async () => {
    const { sockets, factory } = createSocketFactory();
    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: BASE_URL },
      (async () => {
        throw new Error('sem HTTP neste teste');
      }) as unknown as typeof fetch,
      factory,
      undefined,
      null
    );
    const defaultMessage =
      'Esta sala foi encerrada. Volte para a tela de entrada para criar ou entrar em outra sala.';
    const cases: Array<[string, string]> = [
      ['Sala encerrada.', defaultMessage],
      ['', defaultMessage],
      ['ROOM_NOT_FOUND', defaultMessage],
      ['Durable Object reset', defaultMessage],
      [
        'Sala encerrada por inatividade.',
        'Sala encerrada por inatividade. Volte para a tela de entrada para criar ou entrar em outra sala.',
      ],
    ];

    cases.forEach(([reason], index) => {
      const events: RoomConnectionEvent[] = [];
      service.subscribeToRoom(
        `RC${index}000`,
        () => {},
        (ev) => events.push(ev)
      );
      sockets[index].onmessage?.({
        data: JSON.stringify({ type: 'room_closed', reason }),
      });
      expect(events).toEqual([{ status: 'closed', reason: cases[index][1] }]);
    });
  });
});
