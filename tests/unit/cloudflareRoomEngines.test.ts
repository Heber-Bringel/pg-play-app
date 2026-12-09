import {
  createAdedonhaRoom,
  joinAdedonhaRoom,
  raiseDoubt,
  spinAlphabetRoulette,
  openRoundFilling,
  submitPlayerAnswers,
  startTallyPhase,
  triggerAdedonhaStop,
} from '../../cloudflare/realtime-signaling/src/adedonhaEngine';
import {
  advanceCidadeDormeNightTurnState,
  createCidadeDormeState,
  joinCidadeDormeState,
  markCidadeDormePlayerReadyState,
  projectCidadeDormeForViewer,
  startCidadeDormeMatchState,
  submitCidadeDormeNightActionState,
} from '../../cloudflare/realtime-signaling/src/cidadeDormeEngine';
import {
  addDesenhoElementState,
  createDesenhoState,
  finishDesenhoTurnState,
  joinDesenhoState,
  leaveDesenhoState,
  nudgeDesenhoDrawerState,
  projectDesenhoForViewer,
  startDesenhoTurnState,
  submitDesenhoGuessState,
} from '../../cloudflare/realtime-signaling/src/desenhoEngine';
import { RoomEngineError } from '../../cloudflare/realtime-signaling/src/roomTypes';

describe('Cloudflare Durable Object Room Engines', () => {
  it('AdedonhaEngine: garante stop atômico e voto único em Levantar Dúvida', () => {
    let room = createAdedonhaRoom('ABCD23', 'p1', 'Douglas');
    room = joinAdedonhaRoom(room, 'p2', 'Rebeca').room;
    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette');
    room = submitPlayerAnswers(room, 'p1', {
      'Personagem Bíblico': 'Davi',
      'Livro da Bíblia': 'Daniel',
      'Cidade, Monte ou Rio Bíblico': 'Damasco',
    });

    const stopped = triggerAdedonhaStop(room, 'p1');
    expect(stopped.phase).toBe('stop_countdown');
    expect(stopped.stopTriggeredBy).toBe('Douglas');

    // Chamada concorrente após stop já acionado retorna idempotente sem incrementar stopCount
    const secondStop = triggerAdedonhaStop(stopped, 'p2');
    expect(secondStop.players.find((p) => p.id === 'p2')?.stopCount).toBe(0);

    const tallied = startTallyPhase(stopped, stopped.submissions, 'stop_countdown');
    const subId = tallied.submissions[0].id;

    const doubted = raiseDoubt(tallied, subId, 'p2');
    expect(doubted.submissions[0].doubtCount).toBe(1);

    // Voto duplicado do mesmo jogador é bloqueado
    expect(() => raiseDoubt(doubted, subId, 'p2')).toThrow(RoomEngineError);
  });

  it('CidadeDormeEngine: garante sigilo RNF11 por jogador e avanço noturno atômico', () => {
    let state = createCidadeDormeState('CD2026', 'p1', 'Douglas');
    state = joinCidadeDormeState(state, 'p2', 'Ana').state;
    state = joinCidadeDormeState(state, 'p3', 'Lucas').state;
    state = joinCidadeDormeState(state, 'p4', 'Marta').state;
    state = joinCidadeDormeState(state, 'p5', 'Pedro').state;

    state = startCidadeDormeMatchState(
      state,
      {
        p1: 'assassino',
        p2: 'anjo',
        p3: 'detetive',
        p4: 'cidadao',
        p5: 'cidadao',
      },
      'Papéis distribuídos!'
    );

    // Sigilo RNF11: cada jogador vê apenas o próprio papel
    const viewP1 = projectCidadeDormeForViewer(state, 'p1');
    expect(viewP1.players.find((p) => p.id === 'p1')?.role).toBe('assassino');
    expect(viewP1.players.find((p) => p.id === 'p2')?.role).toBeNull();
    expect(viewP1.players.find((p) => p.id === 'p3')?.role).toBeNull();

    for (const pid of ['p1', 'p2', 'p3', 'p4', 'p5']) {
      state = markCidadeDormePlayerReadyState(state, pid);
    }
    expect(state.room.phase).toBe('night_assassin');

    state = submitCidadeDormeNightActionState(state, 'p1', 'night_assassin', 'p4');
    // Sigilo: nightTargetId nunca vaza na projeção
    expect(projectCidadeDormeForViewer(state, 'p4').nightTargetId).toBeNull();

    // Avanço noturno atômico
    state = advanceCidadeDormeNightTurnState(state, {
      expectedPhase: 'night_assassin',
      expectedRound: 1,
    });
    expect(state.room.phase).toBe('night_angel');

    // Chamada atrasada com expectedPhase antigo é ignorada (idempotente)
    const stale = advanceCidadeDormeNightTurnState(state, {
      expectedPhase: 'night_assassin',
      expectedRound: 1,
    });
    expect(stale.room.phase).toBe('night_angel');
  });

  it('DesenhoEngine: oculta secretWord dos adivinhadores, avalia proximidade e encerra turno se desenhista sair', () => {
    let state = createDesenhoState('DR2026', 'p1', 'Douglas');
    state = joinDesenhoState(state, 'p2', 'Heber').state;
    state = startDesenhoTurnState(state, {
      drawerId: 'p1',
      drawerOrder: ['p1', 'p2'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'c1',
      secretWord: 'Girafa',
      category: 'Animais',
      usedCardIds: ['c1'],
      phaseEndsAt: new Date(Date.now() + 90_000).toISOString(),
      expectedPhase: 'lobby',
    });

    // Desenhista vê a palavra, adivinhador não vê
    expect(projectDesenhoForViewer(state, 'p1').currentSecretWord).toBe('Girafa');
    expect(projectDesenhoForViewer(state, 'p2').currentSecretWord).toBeNull();

    state = addDesenhoElementState(state, 'p1', {
      id: 'el-1',
      tool: 'freehand',
      colorId: 'ink',
      widthId: 'thin',
      points: [
        { x: 10, y: 10 },
        { x: 30, y: 30 },
      ],
    });
    expect(state.room.elements).toHaveLength(1);

    const closeRes = submitDesenhoGuessState(state, 'p2', 'girafas');
    state = closeRes.state;
    expect(closeRes.result.isClose).toBe(true);
    expect(closeRes.result.isCorrect).toBe(false);

    // Se desenhista sair durante o turno, encerra para turn_summary
    const afterLeave = leaveDesenhoState(state, 'p1');
    expect(afterLeave?.room.phase).toBe('turn_summary');
  });

  it('Rejeita apelido duplicado com code duplicate_nickname nos 3 engines (#198)', () => {
    const adedonha = createAdedonhaRoom('AD1981', 'p1', 'Ana');
    expect(() => joinAdedonhaRoom(adedonha, 'p2', 'ána')).toThrow(RoomEngineError);
    try {
      joinAdedonhaRoom(adedonha, 'p2', 'ána');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).code).toBe('duplicate_nickname');
      expect((err as RoomEngineError).status).toBe(409);
      expect((err as RoomEngineError).message).toContain('Escolha outro apelido');
    }

    const cd = createCidadeDormeState('CD1981', 'p1', 'Ana');
    try {
      joinCidadeDormeState(cd, 'p2', 'ANA');
      throw new Error('Deveria falhar');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).code).toBe('duplicate_nickname');
      expect((err as RoomEngineError).message).toContain('Escolha outro apelido');
    }

    const desenho = createDesenhoState('DR1981', 'p1', 'Ana');
    try {
      joinDesenhoState(desenho, 'p2', 'Ana');
      throw new Error('Deveria falhar');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).code).toBe('duplicate_nickname');
      expect((err as RoomEngineError).message).toContain('Escolha outro apelido');
    }
  });

  it('DesenhoEngine: permite cutucada de adivinhadores, rejeita auto-cutucada e protege finishTurn(drawer_inactive)', () => {
    let state = createDesenhoState('DR2026', 'p1', 'Roger');
    state = joinDesenhoState(state, 'p2', 'Heber').state;
    state = startDesenhoTurnState(state, {
      drawerId: 'p1',
      drawerOrder: ['p1', 'p2'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'card-1',
      secretWord: 'Arca',
      category: 'Bíblico',
      usedCardIds: ['card-1'],
      expectedPhase: 'lobby',
    });

    expect(() => nudgeDesenhoDrawerState(state, 'p1')).toThrow(RoomEngineError);

    state = nudgeDesenhoDrawerState(state, 'p2');
    expect(state.room.nudgeCount).toBe(1);
    expect(state.room.lastNudgedBy).toBe('Heber');

    state = addDesenhoElementState(state, 'p1', {
      id: 'el-1',
      tool: 'line',
      colorId: 'ink',
      widthId: 'thin',
      fillMode: 'stroke',
      start: { x: 0, y: 0 },
      end: { x: 50, y: 50 },
    });
    expect(state.room.hasDrawerStarted).toBe(true);
    expect(() => nudgeDesenhoDrawerState(state, 'p2')).toThrow(RoomEngineError);

    // Guarda idempotente impede pular turno quando o desenhista já começou
    const afterInactiveAttempt = finishDesenhoTurnState(state, 'drawer_inactive');
    expect(afterInactiveAttempt.room.phase).toBe('drawing');
  });
});
