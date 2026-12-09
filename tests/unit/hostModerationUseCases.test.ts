import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { MemoryNarratorAudioService } from '@/infra/services/memoryNarratorAudioService';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';
import { CidadeDormeUseCases } from '@/usecase/cidadeDormeUseCases';
import { HostModerationUseCases } from '@/usecase/hostModerationUseCases';
import type { HostModerationRoom } from '@/usecase/iHostModerationUseCases';

describe('HostModerationUseCases — regras compartilhadas de moderação (#203)', () => {
  const useCases = new HostModerationUseCases();

  const room: HostModerationRoom = {
    id: 'room-1',
    hostId: 'p1',
    players: [
      { id: 'p1', nickname: 'Heber' },
      { id: 'p2', nickname: 'Carla' },
      { id: 'p3', nickname: 'Lucas' },
    ],
  };

  it('retorna moderador atual, próximo moderador e rótulo formatado', () => {
    expect(useCases.getCurrentHost(room)).toEqual({
      id: 'p1',
      nickname: 'Heber',
    });
    expect(useCases.getNextHost(room)).toEqual({
      id: 'p2',
      nickname: 'Carla',
    });
    expect(useCases.formatModeratorLabel(room)).toBe('Heber (Moderador)');
  });

  it('lida com sala nula ou participante único', () => {
    expect(useCases.getCurrentHost(null)).toBeNull();
    expect(useCases.getNextHost(null)).toBeNull();
    expect(useCases.formatModeratorLabel(null)).toBe('o Moderador');

    const soloRoom: HostModerationRoom = {
      id: 'room-solo',
      hostId: 'p1',
      players: [{ id: 'p1', nickname: 'Heber' }],
    };
    expect(useCases.getCurrentHost(soloRoom)?.nickname).toBe('Heber');
    expect(useCases.getNextHost(soloRoom)).toBeNull();
    expect(useCases.formatModeratorLabel(soloRoom)).toBe('Heber (Moderador)');
  });
});

describe('MemoryMultiplayerRoomService — saída do moderador no meio da rodada (#203)', () => {
  it('mantém a Adedonha estável quando o moderador sai durante a fase filling', async () => {
    const service = new MemoryMultiplayerRoomService();
    const adedonha = new AdedonhaUseCases(service);

    const created = await adedonha.createRoom('Heber');
    const nextHost = created.players.find((p) => p.id !== created.hostId)!;

    await adedonha.spinRoulette(created.id, 'A');

    await adedonha.leaveRoom(created.id, created.hostId);

    const updated = await adedonha.getRoom(created.id);
    expect(updated.hostId).toBe(nextHost.id);
    expect(updated.players.some((p) => p.id === created.hostId)).toBe(false);

    const tallied = await adedonha.finishRoundByTimeOut(
      updated.id,
      nextHost.id,
      {
        Nome: 'Abraão',
      }
    );
    expect(tallied.phase).toBe('tally');
    expect(tallied.submissions.length).toBeGreaterThan(0);
  });

  it('mantém o Cidade Dorme estável quando o moderador sai durante a fase day_voting', async () => {
    const service = new MemoryMultiplayerRoomService();
    const cidadeDorme = new CidadeDormeUseCases(
      service,
      new MemoryNarratorAudioService()
    );

    const created = await cidadeDorme.createRoom('Heber');
    const started = await cidadeDorme.startMatch(created.id, [
      'cidadao',
      'detetive',
      'assassino',
      'anjo',
      'cidadao',
      'cidadao',
    ]);
    const nextHost = started.players.find((p) => p.id !== created.hostId)!;

    await service.saveCidadeDormeRoom({
      ...started,
      phase: 'day_voting',
      votesByPlayerId: {},
      players: started.players.map((p) => ({
        ...p,
        isAlive: true,
        hasVoted: false,
      })),
    });

    await cidadeDorme.leaveRoom(created.id, created.hostId);

    const updated = await cidadeDorme.getRoom(created.id);
    expect(updated.hostId).toBe(nextHost.id);
    expect(updated.players.some((p) => p.id === created.hostId)).toBe(false);

    await cidadeDorme.castVote(updated.id, nextHost.id, 'skip');
    const tallied = await cidadeDorme.tallyVotes(updated.id);
    expect(tallied.phase).toBe('vote_result');
    expect(tallied.voteReport).not.toBeNull();
  });
});
