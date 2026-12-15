import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { evaluateDesenhoGuessProximity } from '@/usecase/desenhoUseCases';
import type { DesenhoGuessProximity } from '@/usecase/desenhoUseCases';
import {
  createDesenhoState,
  joinDesenhoState,
  startDesenhoTurnState,
  submitDesenhoGuessState,
} from '../../cloudflare/realtime-signaling/src/desenhoEngine';
import {
  isCloseGuess,
  isExactGuess,
} from '../../cloudflare/realtime-signaling/src/roomTypes';

/**
 * Gabarito único da regra de correspondência do Desenho (#200). O mesmo gabarito
 * roda no caso de uso (documentação da regra) e no Worker (árbitro online), para
 * que as cópias não divirjam de novo.
 */
const GABARITO: [string, string, DesenhoGuessProximity][] = [
  // Acerto: frase inteira, sem diferenciar acentos, maiúsculas, pontuação e espaços
  ['Jonas e a Baleia', 'Jonas e a Baleia', 'exact'],
  ['  JONAS E A BALEIA!  ', 'Jonas e a Baleia', 'exact'],
  ['arca de noe', 'Arca de Noé', 'exact'],
  ['arcadenoe', 'Arca de Noé', 'exact'],
  ['Pôr-do-Sol', 'Pôr do Sol', 'exact'],
  ['girafa', 'Girafa', 'exact'],
  // Acerto: artigo no começo do palpite ou da resposta é ignorado
  ['o sol', 'Sol', 'exact'],
  ['uma girafa', 'Girafa', 'exact'],
  ['A girafa', 'Girafa', 'exact'],
  ['girafa', 'A Girafa', 'exact'],
  ['tres porquinhos', 'Os Três Porquinhos', 'exact'],
  ['a viao', 'Avião', 'exact'],
  // Quase: palavra principal de uma frase (o caso do teste de 07/12/2026)
  ['Jonas', 'Jonas e a Baleia', 'close'],
  ['baleia', 'Jonas e a Baleia', 'close'],
  ['Jona', 'Jonas e a Baleia', 'close'],
  ['jonas e o peixe', 'Jonas e a Baleia', 'close'],
  ['baleia jonas', 'Jonas e a Baleia', 'close'],
  ['bolo', 'Bolo de Aniversário', 'close'],
  ['aniversario', 'Bolo de Aniversário', 'close'],
  ['dentes', 'Escovar os Dentes', 'close'],
  ['ovo', 'Ovo Frito', 'close'],
  ['sol', 'Pôr do Sol', 'close'],
  // Quase: erro de digitação da frase inteira (regra da #126, mantida)
  ['arca de no', 'Arca de Noé', 'close'],
  ['girafas', 'Girafa', 'close'],
  ['uma girafs', 'Girafa', 'close'],
  // Erro: sinônimos, palavras de ligação e palavras curtas com letra trocada
  ['peixe', 'Jonas e a Baleia', 'miss'],
  ['e', 'Jonas e a Baleia', 'miss'],
  ['a de', 'Jonas e a Baleia', 'miss'],
  ['ova', 'Ovo Frito', 'miss'],
  ['por', 'Pôr do Sol', 'miss'],
  ['barco', 'Girafa', 'miss'],
  ['girafa azul', 'Girafa', 'miss'],
  // Erro: só artigo é ignorado no começo, e um artigo sozinho não acerta
  ['de sol', 'Sol', 'miss'],
  ['o', 'Sol', 'miss'],
];

const workerProximity = (guess: string, secret: string): DesenhoGuessProximity =>
  isExactGuess(guess, secret)
    ? 'exact'
    : isCloseGuess(guess, secret)
      ? 'close'
      : 'miss';

describe('Desenho — regra de correspondência para frases (#200)', () => {
  it.each(GABARITO)(
    'caso de uso: "%s" contra "%s" é %s',
    (guess, secret, expected) => {
      expect(evaluateDesenhoGuessProximity(guess, secret)).toBe(expected);
    }
  );

  it.each(GABARITO)(
    'Worker: "%s" contra "%s" é %s',
    (guess, secret, expected) => {
      expect(workerProximity(guess, secret)).toBe(expected);
    }
  );
});

describe('Desenho — partida com a frase "Jonas e a Baleia" (#200)', () => {
  const turnInput = {
    drawerId: 'p1',
    drawerOrder: ['p1', 'p2', 'p3'],
    currentDrawerIndex: 0,
    currentRound: 1,
    cardId: 'desenho-4',
    secretWord: 'Jonas e a Baleia',
    category: 'Bíblico' as const,
    usedCardIds: ['desenho-4'],
    phaseEndsAt: new Date(Date.now() + 90_000).toISOString(),
    expectedPhase: 'lobby' as const,
  };

  it('Worker: "Jonas" vira quase sem revelar o palpite, "peixe" é erro e a frase com pontuação acerta', () => {
    let state = createDesenhoState('DR2000', 'p1', 'Mateus');
    state = joinDesenhoState(state, 'p2', 'Carla').state;
    state = joinDesenhoState(state, 'p3', 'Lucas').state;
    state = startDesenhoTurnState(state, turnInput);

    const peixe = submitDesenhoGuessState(state, 'p2', 'peixe');
    expect(peixe.result).toMatchObject({ isCorrect: false, isClose: false, pointsAwarded: 0 });
    state = peixe.state;

    const jonas = submitDesenhoGuessState(state, 'p2', 'Jonas');
    expect(jonas.result).toMatchObject({ isCorrect: false, isClose: true, pointsAwarded: 0 });
    const lastGuess = jonas.state.room.guesses[jonas.state.room.guesses.length - 1];
    expect(lastGuess.text).not.toContain('Jonas');
    state = jonas.state;

    const acerto = submitDesenhoGuessState(state, 'p2', 'jonas e a baleia!');
    expect(acerto.result.isCorrect).toBe(true);
    expect(acerto.result.pointsAwarded).toBeGreaterThan(0);
    const carla = acerto.state.room.players.find((p) => p.id === 'p2');
    expect(carla?.score).toBe(acerto.result.pointsAwarded);
    expect(carla?.hasGuessedCurrentTurn).toBe(true);
  });

  it('serviço em memória: mesma regra, pontos para quem acerta e bônus para o desenhista', async () => {
    const service = new MemoryMultiplayerRoomService();
    const created = await service.createDesenhoRoom('Mateus');
    await service.joinDesenhoRoom(created.code, 'Carla');
    const joined = await service.joinDesenhoRoom(created.code, 'Lucas');
    const [drawer, carla, lucas] = joined.players;

    await service.startDesenhoTurn(created.id, {
      ...turnInput,
      drawerId: drawer.id,
      drawerOrder: [drawer.id, carla.id, lucas.id],
    });

    const peixe = await service.submitDesenhoGuess(created.id, carla.id, 'peixe');
    expect(peixe).toMatchObject({ isCorrect: false, isClose: false });

    const baleia = await service.submitDesenhoGuess(created.id, lucas.id, 'Baleia');
    expect(baleia).toMatchObject({ isCorrect: false, isClose: true });

    const acerto = await service.submitDesenhoGuess(created.id, carla.id, 'JONAS E A BALEIA');
    expect(acerto.isCorrect).toBe(true);
    expect(acerto.pointsAwarded).toBe(20);
    const players = acerto.room.players;
    expect(players.find((p) => p.id === carla.id)?.score).toBe(20);
    expect(players.find((p) => p.id === drawer.id)?.score).toBeGreaterThan(0);
    expect(acerto.room.guesses[acerto.room.guesses.length - 1]).toMatchObject({
      isCorrect: true,
      text: 'Acertou a palavra!',
    });
  });

  it('serviço em memória: artigo no começo é ignorado ("uma girafs" é quase, "uma girafa" acerta)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const created = await service.createDesenhoRoom('Mateus');
    await service.joinDesenhoRoom(created.code, 'Carla');
    const joined = await service.joinDesenhoRoom(created.code, 'Lucas');
    const [drawer, carla, lucas] = joined.players;

    await service.startDesenhoTurn(created.id, {
      ...turnInput,
      secretWord: 'Girafa',
      drawerId: drawer.id,
      drawerOrder: [drawer.id, carla.id, lucas.id],
    });

    const quase = await service.submitDesenhoGuess(created.id, lucas.id, 'uma girafs');
    expect(quase).toMatchObject({ isCorrect: false, isClose: true });

    const acerto = await service.submitDesenhoGuess(created.id, carla.id, 'Uma girafa!');
    expect(acerto.isCorrect).toBe(true);
  });
});
