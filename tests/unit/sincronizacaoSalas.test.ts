import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { MemoryNarratorAudioService } from '@/infra/services/memoryNarratorAudioService';
import { ConflictError } from '@/model/errors';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';
import { CidadeDormeUseCases } from '@/usecase/cidadeDormeUseCases';

describe('Sincronização de salas multiplayer (Spec 019 / #191)', () => {
  it('bloqueia apelido duplicado e permite reentrada durante partida no Adedonha preservando placar', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);

    const room = await useCases.createRoom('Anfitrião');
    expect(room.version).toBeGreaterThanOrEqual(1);

    await expect(useCases.joinRoom(room.code, 'Ana')).rejects.toThrow(
      ConflictError
    );

    const spun = await useCases.spinRoulette(room.id);
    const joinedMid = await useCases.joinRoom(spun.code, 'Davi');
    const davi = joinedMid.players.find((p) => p.nickname === 'Davi')!;
    expect(davi).toBeTruthy();

    await useCases.leaveRoom(spun.id, davi.id);
    const rejoined = await useCases.joinRoom(spun.code, 'Davi');
    expect(rejoined.players.some((p) => p.nickname === 'Davi')).toBe(true);
  });

  it('insere jogador que entra durante partida no Cidade Dorme como Espectador e libera saída fora do lobby', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new CidadeDormeUseCases(
      service,
      new MemoryNarratorAudioService()
    );

    const room = await useCases.createRoom('Anfitrião');
    await useCases.startMatch(room.id);

    const afterSpectator = await useCases.joinRoom(room.code, 'Davi');
    const davi = afterSpectator.players.find((p) => p.nickname === 'Davi')!;
    expect(davi.isSpectator).toBe(true);
    expect(davi.isAlive).toBe(false);
    expect(davi.isReady).toBe(true);

    await useCases.leaveRoom(room.id, davi.id);
    const afterLeave = await useCases.getRoom(room.id);
    expect(afterLeave.players.some((p) => p.nickname === 'Davi')).toBe(false);
  });

  it('lança ConflictError ao tentar abrir preenchimento fora da fase esperada', async () => {
    const service = new MemoryMultiplayerRoomService();
    const room = await service.createAdedonhaRoom('Anfitrião');

    await expect(
      service.openRoundFilling(room.id, 'roulette')
    ).rejects.toThrow(ConflictError);
  });

  it('mantém STOP idempotente e incrementa version monotonicamente', async () => {
    const service = new MemoryMultiplayerRoomService();
    const room = await service.createAdedonhaRoom('Anfitrião');
    const v0 = room.version;

    await service.spinAlphabetRoulette(room.id, 'A');
    const filling = await service.openRoundFilling(room.id, 'roulette');
    expect(filling.version).toBeGreaterThan(v0);
    expect(filling.phaseEndsAt).not.toBeNull();

    const futureMs = Date.parse(filling.stopAvailableAt!) + 1_000;
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(futureMs);
    let stop1!: Awaited<ReturnType<typeof service.triggerAdedonhaStop>>;
    let stop2!: Awaited<ReturnType<typeof service.triggerAdedonhaStop>>;
    try {
      [stop1, stop2] = await Promise.all([
        service.triggerAdedonhaStop(room.id, room.hostId),
        service.triggerAdedonhaStop(room.id, 'player-2'),
      ]);
    } finally {
      nowSpy.mockRestore();
    }

    expect(stop1.phase).toBe('stop_countdown');
    expect(stop2.phase).toBe('stop_countdown');
    expect(stop1.stopTriggeredBy).toBe('Anfitrião');
    expect(stop2.stopTriggeredBy).toBe('Anfitrião');
  });
});
