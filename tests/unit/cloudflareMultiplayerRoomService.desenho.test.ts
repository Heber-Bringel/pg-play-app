import { CloudflareMultiplayerRoomService } from '@/infra/services/cloudflareMultiplayerRoomService';
import type { DesenhoRoom } from '@/model/entities/multiplayerSession';

function createSampleDesenhoRoom(code = 'DR1234'): DesenhoRoom {
  return {
    id: code,
    code,
    gameType: 'desenho',
    hostId: 'p1',
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    config: {
      categories: ['Bíblico', 'Animais'],
      turnDurationSeconds: 90,
      totalRounds: 2,
    },
    currentRound: 1,
    drawerOrder: [],
    currentDrawerIndex: 0,
    currentDrawerId: null,
    currentCardCategory: null,
    currentSecretWord: null,
    usedCardIds: [],
    elements: [],
    guesses: [],
    players: [
      {
        id: 'p1',
        nickname: 'Douglas',
        isHost: true,
        score: 0,
        drawingScore: 0,
        firstGuessCount: 0,
        hasGuessedCurrentTurn: false,
      },
    ],
  };
}

describe('CloudflareMultiplayerRoomService — Desenho Relâmpago (UC12)', () => {
  it('deve criar sala, iniciar turno, desenhar, enviar palpite e encerrar rodada via Worker', async () => {
    const baseRoom = createSampleDesenhoRoom('DR8888');
    const calledPaths: string[] = [];

    const fetchMock = (async (url: string) => {
      const path = new URL(url).pathname;
      calledPaths.push(path);

      if (path === '/api/rooms/desenho/create') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: baseRoom,
            playerId: 'p1',
            playerToken: 'tok-dr-1',
          }),
        };
      }
      if (path === '/api/rooms/desenho/DR8888/actions/submitGuess') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            room: { ...baseRoom, phase: 'drawing', version: 4 },
            isCorrect: true,
            isClose: false,
            pointsAwarded: 20,
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          room: { ...baseRoom, phase: 'drawing', version: 2 },
        }),
      };
    }) as unknown as typeof fetch;

    const service = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      fetchMock
    );

    const created = await service.createDesenhoRoom('Douglas');
    expect(created.code).toBe('DR8888');

    await service.startDesenhoTurn('DR8888', {
      drawerId: 'p1',
      drawerOrder: ['p1', 'p2'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'card-1',
      secretWord: 'Arca',
      category: 'Bíblico',
      usedCardIds: ['card-1'],
      phaseEndsAt: new Date(Date.now() + 90_000).toISOString(),
      expectedPhase: 'lobby',
    });

    await service.nudgeDesenhoDrawer('DR8888', 'p2');
    await service.addDesenhoElement('DR8888', 'p1', {
      id: 'el-1',
      tool: 'line',
      colorId: 'ink',
      widthId: 'thin',
      fillMode: 'stroke',
      start: { x: 0, y: 0 },
      end: { x: 100, y: 100 },
    });

    const guessResult = await service.submitDesenhoGuess('DR8888', 'p2', 'Arca');
    expect(guessResult.isCorrect).toBe(true);
    expect(guessResult.pointsAwarded).toBe(20);

    await service.finishDesenhoTurn('DR8888', 'all_guessed');
    await service.finishDesenhoMatch('DR8888');
    await service.restartDesenhoLobby('DR8888');

    expect(calledPaths).toEqual([
      '/api/rooms/desenho/create',
      '/api/rooms/desenho/DR8888/actions/startTurn',
      '/api/rooms/desenho/DR8888/actions/nudgeDrawer',
      '/api/rooms/desenho/DR8888/actions/addElement',
      '/api/rooms/desenho/DR8888/actions/submitGuess',
      '/api/rooms/desenho/DR8888/actions/finishTurn',
      '/api/rooms/desenho/DR8888/actions/finishMatch',
      '/api/rooms/desenho/DR8888/actions/restartLobby',
    ]);
  });
});
