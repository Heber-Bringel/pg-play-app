import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { ADEDONHA_LETTER_REVEAL_SECONDS } from '@/model/entities/multiplayerSession';
import {
  ADEDONHA_LETTER_REVEAL_SECONDS as WORKER_REVEAL_SECONDS,
  createAdedonhaRoom,
  openRoundFilling,
  spinAlphabetRoulette,
} from '../../cloudflare/realtime-signaling/src/adedonhaEngine';

describe('Revelação da letra não consome o tempo da rodada (Issue #209)', () => {
  const NOW = Date.parse('2026-12-08T12:00:00.000Z');

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('o Worker e o app usam a mesma pausa de revelação', () => {
    expect(WORKER_REVEAL_SECONDS).toBe(ADEDONHA_LETTER_REVEAL_SECONDS);
  });

  it('Worker: o prazo da rodada começa a contar depois da revelação', () => {
    let room = createAdedonhaRoom('PG2026', 'p1', 'Douglas');
    room = spinAlphabetRoulette(room, 'M');
    const filling = openRoundFilling(room, 'roulette');

    const expected = NOW + (ADEDONHA_LETTER_REVEAL_SECONDS + room.config.roundDurationSeconds) * 1000;
    expect(Date.parse(filling.phaseEndsAt!)).toBe(expected);
  });

  it('Serviço em memória: o prazo da rodada começa a contar depois da revelação', async () => {
    const service = new MemoryMultiplayerRoomService();
    const created = await service.createAdedonhaRoom('Douglas');
    await service.spinAlphabetRoulette(created.id, 'M');
    const filling = await service.openRoundFilling(created.id);

    const expected =
      NOW + (ADEDONHA_LETTER_REVEAL_SECONDS + filling.config.roundDurationSeconds) * 1000;
    expect(Date.parse(filling.phaseEndsAt!)).toBe(expected);
  });
});
