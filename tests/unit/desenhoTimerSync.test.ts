import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { DesenhoUseCases } from '@/usecase/desenhoUseCases';
import {
  createDesenhoState,
  joinDesenhoState,
  projectDesenhoForViewer,
  startDesenhoTurnState,
} from '../../cloudflare/realtime-signaling/src/desenhoEngine';

describe('Sincronização autoritativa do timer do Desenho Relâmpago (Issue #195 / Spec 073)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-08T20:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve calcular phaseEndsAt no servidor em MemoryMultiplayerRoomService ignorando phaseEndsAt defasado e emitir serverNow', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    const created = await useCases.createRoom('Roger');
    await useCases.joinRoom(created.code, 'Ana');

    // Simula atraso de 5s antes do servidor processar o início do turno
    jest.advanceTimersByTime(5000);
    const serverStartMs = Date.now();

    const started = await useCases.startMatch(created.id);

    expect(started.phase).toBe('drawing');
    expect(started.serverNow).toBe(new Date(serverStartMs).toISOString());
    expect(started.phaseEndsAt).toBe(
      new Date(serverStartMs + started.config.turnDurationSeconds * 1000).toISOString()
    );
  });

  it('deve calcular phaseEndsAt no servidor no motor Cloudflare ignorando prazo enviado pelo cliente e projetar serverNow', () => {
    const initial = createDesenhoState('DR1950', 'host-1', 'Roger');
    const joined = joinDesenhoState(initial, 'player-2', 'Ana').state;

    // Cliente montou payload 5s antes (prazo já defasado)
    const staleClientPhaseEndsAt = new Date(Date.now() + 85_000).toISOString();

    jest.advanceTimersByTime(5000);
    const serverStartMs = Date.now();

    const started = startDesenhoTurnState(joined, {
      drawerId: 'host-1',
      drawerOrder: ['host-1', 'player-2'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'card-1',
      secretWord: 'Arca',
      category: 'Bíblico',
      usedCardIds: ['card-1'],
      phaseEndsAt: staleClientPhaseEndsAt,
      expectedPhase: 'lobby',
    });

    const projected = projectDesenhoForViewer(started, 'player-2');

    expect(projected.phaseEndsAt).toBe(
      new Date(serverStartMs + 90_000).toISOString()
    );
    expect(projected.serverNow).toBe(new Date(serverStartMs).toISOString());
    expect(projected.currentSecretWord).toBeNull();
  });

  it('não deve enviar phaseEndsAt calculado no cliente em startMatch e advanceTurn', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const startSpy = jest.spyOn(roomService, 'startDesenhoTurn');
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    const created = await useCases.createRoom('Roger');
    await useCases.joinRoom(created.code, 'Ana');

    await useCases.startMatch(created.id);
    expect(startSpy).toHaveBeenCalledWith(
      created.id,
      expect.not.objectContaining({ phaseEndsAt: expect.any(String) })
    );

    await useCases.finishTurn(created.id, 'timeout');
    startSpy.mockClear();

    await useCases.advanceTurn(created.id);
    expect(startSpy).toHaveBeenCalledWith(
      created.id,
      expect.not.objectContaining({ phaseEndsAt: expect.any(String) })
    );
  });
});
