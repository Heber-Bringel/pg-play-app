import {
  ADEDONHA_LATE_SUBMISSION_GRACE_MS,
  ADEDONHA_LETTER_REVEAL_SECONDS,
  ADEDONHA_MIN_STOP_ELAPSED_SECONDS,
  advanceTallyColumn,
  createAdedonhaRoom,
  joinAdedonhaRoom,
  judgeSubmission,
  leaveAdedonhaRoom,
  raiseDoubt,
  spinAlphabetRoulette,
  openRoundFilling,
  submitPlayerAnswers,
  startTallyPhase,
  triggerAdedonhaStop,
  updateAdedonhaColumns,
  updateAdedonhaConfig,
} from '../../cloudflare/realtime-signaling/src/adedonhaEngine';
import {
  advanceCidadeDormeNightTurnState,
  createCidadeDormeState,
  joinCidadeDormeState,
  markCidadeDormePlayerReadyState,
  projectCidadeDormeForViewer,
  startCidadeDormeMatchState,
  submitCidadeDormeNightActionState,
  submitCidadeDormeVoteState,
} from '../../cloudflare/realtime-signaling/src/cidadeDormeEngine';
import {
  addDesenhoElementState,
  createDesenhoState,
  finishDesenhoMatchState,
  finishDesenhoTurnState,
  joinDesenhoState,
  leaveDesenhoState,
  nudgeDesenhoDrawerState,
  projectDesenhoForViewer,
  startDesenhoTurnState,
  submitDesenhoGuessState,
} from '../../cloudflare/realtime-signaling/src/desenhoEngine';
import { RoomEngineError } from '../../cloudflare/realtime-signaling/src/roomTypes';
import { collectConnectedPlayerIds } from '../../cloudflare/realtime-signaling/src/roomPresence';

describe('Cloudflare Durable Object Room Engines', () => {
  it('AdedonhaEngine (#234): sala nova é neutra e quem entra recebe os pacotes do anfitrião', () => {
    let room = createAdedonhaRoom('ABCD23', 'p1', 'Douglas');
    expect(room.config.selectedPacks).toEqual(['Adedonha Clássica']);
    expect(room.config.columns).toEqual(['Nome', 'CEP / Lugar', 'Animal']);

    room = updateAdedonhaConfig(room, { selectedPacks: ['Bíblico'] });
    room = updateAdedonhaColumns(room, ['Personagem Bíblico', 'Livro da Bíblia']);
    const joined = joinAdedonhaRoom(room, 'p2', 'Rebeca').room;

    expect(joined.phase).toBe('lobby');
    expect(joined.config.selectedPacks).toEqual(['Bíblico']);
    expect(joined.config.columns).toEqual(['Personagem Bíblico', 'Livro da Bíblia']);
  });

  it('AdedonhaEngine: garante stop atômico e voto único em Levantar Dúvida', () => {
    let room = createAdedonhaRoom('ABCD23', 'p1', 'Douglas');
    room = joinAdedonhaRoom(room, 'p2', 'Rebeca').room;
    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette', 0);
    room = submitPlayerAnswers(room, 'p1', {
      'Nome': 'Davi',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Damasco',
    });

    const unlockMs =
      (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) * 1000;
    const stopped = triggerAdedonhaStop(room, 'p1', 'stop', unlockMs);
    expect(stopped.phase).toBe('stop_countdown');
    expect(stopped.stopTriggeredBy).toBe('Douglas');

    // Chamada concorrente após stop já acionado retorna idempotente sem incrementar stopCount
    const secondStop = triggerAdedonhaStop(stopped, 'p2', 'stop', unlockMs + 10);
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

  it('deve rejeitar palpite no desenhoEngine quando phaseEndsAt já expirou (Issue #197)', () => {
    let state = createDesenhoState('DR9999', 'p1', 'Desenhista');
    state = joinDesenhoState(state, 'p2', 'Adivinhador').state;
    state = startDesenhoTurnState(state, {
      drawerId: 'p1',
      drawerOrder: ['p1', 'p2'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'card-1',
      secretWord: 'Girafa',
      category: 'Animais',
      usedCardIds: ['card-1'],
      expectedPhase: 'lobby',
    });
    state = {
      ...state,
      room: {
        ...state.room,
        phaseEndsAt: new Date(Date.now() - 1000).toISOString(),
      },
    };

    expect(() =>
      submitDesenhoGuessState(state, 'p2', 'Girafa')
    ).toThrow('O tempo do turno já esgotou.');
    expect(state.room.guesses).toHaveLength(0);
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

  it('AdedonhaEngine (#194): preserva 5 jogadores na corrida com startTally, aceita envio na janela de 3s e trava após prazo ou julgamento', () => {
    let room = createAdedonhaRoom('NN9CZX', 'p1', 'Moderador-Heber');
    room = joinAdedonhaRoom(room, 'p2', 'Ana').room;
    room = joinAdedonhaRoom(room, 'p3', 'Bruno').room;
    room = joinAdedonhaRoom(room, 'p4', 'Carla').room;
    room = joinAdedonhaRoom(room, 'p5', 'Davi').room;

    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette', 0);

    // Davi grita ADEDONHA após o tempo mínimo e todos enviam respostas simultaneamente
    const afterMinTimeMs =
      (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) * 1000;
    room = triggerAdedonhaStop(room, 'p5', 'stop', afterMinTimeMs);
    expect(room.stopTriggeredBy).toBe('Davi');

    room = submitPlayerAnswers(room, 'p1', {
      'Nome': 'Davi',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Damasco',
    }, 1_100);
    room = submitPlayerAnswers(room, 'p2', {
      'Nome': 'Davi',
      'CEP / Lugar': 'Dinamarca',
      'Animal': 'Damasco',
    }, 1_150);
    room = submitPlayerAnswers(room, 'p3', {
      'Nome': 'Daniel',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Dã',
    }, 1_200);
    room = submitPlayerAnswers(room, 'p5', {
      'Nome': 'Débora',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Damasco',
    }, 1_250);

    // Simula corrida onde startTally recebe snapshot vazio/parcial (sem Ana):
    // o servidor NÃO deve descartar as submissões já registradas.
    const tallied = startTallyPhase(room, [], 'stop_countdown', 2_000);
    expect(tallied.phase).toBe('tally');
    expect(
      tallied.submissions.filter(
        (s) => s.roundNumber === 1 && s.playerId === 'p2'
      )
    ).toHaveLength(3);
    const anaBook = tallied.submissions.find(
      (s) => s.playerId === 'p2' && s.columnName === 'CEP / Lugar'
    );
    expect(anaBook?.answerText).toBe('Dinamarca');
    expect(anaBook?.status).toBe('unique');
    expect(anaBook?.points).toBe(10);

    // Carla envia atrasada 2s após abrir apuração (dentro da janela de 3s):
    // responde "Dinamarca" e rebaixa Ana e Carla para 'repeated' (+5).
    const afterLateCarla = submitPlayerAnswers(
      tallied,
      'p4',
      {
        'Nome': 'Dalila',
        'CEP / Lugar': 'Dinamarca',
        'Animal': 'Derbe',
      },
      2_000 + ADEDONHA_LATE_SUBMISSION_GRACE_MS - 500
    );
    expect(
      afterLateCarla.submissions.find(
        (s) => s.playerId === 'p2' && s.columnName === 'CEP / Lugar'
      )?.status
    ).toBe('repeated');
    expect(
      afterLateCarla.players.find((p) => p.id === 'p4')?.score
    ).toBe(25);

    // Após 3s do início da apuração, novos envios são rejeitados
    expect(() =>
      submitPlayerAnswers(
        afterLateCarla,
        'p4',
        { 'Nome': 'Davi' },
        2_000 + ADEDONHA_LATE_SUBMISSION_GRACE_MS + 1
      )
    ).toThrow(RoomEngineError);

    // Julgamento ou avanço de coluna trava a janela imediatamente mesmo dentro dos 3s
    const lockedByJudge = judgeSubmission(
      afterLateCarla,
      anaBook!.id,
      'valid'
    );
    expect(lockedByJudge.tallyLocked).toBe(true);
    expect(() =>
      submitPlayerAnswers(lockedByJudge, 'p4', { 'Nome': 'Davi' }, 2_500)
    ).toThrow(RoomEngineError);

    const lockedByAdvance = advanceTallyColumn(afterLateCarla);
    expect(lockedByAdvance.tallyLocked).toBe(true);
  });

  it('AdedonhaEngine (#194): timeout abre stop_countdown sem stopTriggeredBy e sem incrementar stopCount', () => {
    let room = createAdedonhaRoom('TO1940', 'p1', 'Heber');
    room = joinAdedonhaRoom(room, 'p2', 'Ana').room;
    room = spinAlphabetRoulette(room, 'A');
    room = openRoundFilling(room, 'roulette');

    const stoppedByTimeout = triggerAdedonhaStop(room, 'p1', 'timeout', 5_000);
    expect(stoppedByTimeout.phase).toBe('stop_countdown');
    expect(stoppedByTimeout.stopTriggeredBy).toBeNull();
    expect(stoppedByTimeout.players.every((p) => p.stopCount === 0)).toBe(true);
  });

  it('AdedonhaEngine (#189): bloqueia grito antes dos 15s e garante vencedor único em 3 gritos simultâneos', () => {
    let room = createAdedonhaRoom('GR1890', 'p1', 'Moderador');
    room = joinAdedonhaRoom(room, 'p2', 'Davi').room;
    room = joinAdedonhaRoom(room, 'p3', 'Carla').room;
    room = joinAdedonhaRoom(room, 'p4', 'Bruno').room;

    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette', 10_000);

    // 10s após abrir (ainda dentro dos 5s de roleta + 15s mínimos = 20s): rejeitado com 409
    try {
      triggerAdedonhaStop(room, 'p2', 'stop', 20_000);
      throw new Error('Deveria bloquear grito antes do tempo mínimo');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).status).toBe(409);
      expect((err as RoomEngineError).code).toBe('conflict');
      expect((err as RoomEngineError).message).toContain('Aguarde mais');
    }

    // Após 20s (5s roleta + 15s mínimos), Davi, Carla e Bruno clicam quase ao mesmo tempo
    const afterMinMs =
      10_000 +
      (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) * 1000;
    const afterDavi = triggerAdedonhaStop(room, 'p2', 'stop', afterMinMs);
    const afterCarla = triggerAdedonhaStop(afterDavi, 'p3', 'stop', afterMinMs + 5);
    const afterBruno = triggerAdedonhaStop(afterCarla, 'p4', 'stop', afterMinMs + 10);

    expect(afterBruno.stopTriggeredBy).toBe('Davi');
    expect(afterBruno.players.find((p) => p.id === 'p2')?.stopCount).toBe(1);
    expect(afterBruno.players.find((p) => p.id === 'p3')?.stopCount).toBe(0);
    expect(afterBruno.players.find((p) => p.id === 'p4')?.stopCount).toBe(0);
  });

  it('AdedonhaEngine (#217): judgeSubmission recalcula duplicidade em cascata e bloqueia resposta em branco', () => {
    let room = createAdedonhaRoom('RP2170', 'p1', 'Heber', ['Personagem', 'Lugar']);
    room = joinAdedonhaRoom(room, 'p2', 'Ana').room;
    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette', 1_000);
    room = submitPlayerAnswers(room, 'p1', { Personagem: 'Davi', Lugar: '' });
    room = submitPlayerAnswers(room, 'p2', { Personagem: '  dávi ', Lugar: '' });
    room = startTallyPhase(room, undefined, 'filling', 2_000);

    const subP1 = room.submissions.find(
      (s) => s.playerId === 'p1' && s.columnName === 'Personagem'
    )!;
    const subP2 = room.submissions.find(
      (s) => s.playerId === 'p2' && s.columnName === 'Personagem'
    )!;
    expect(subP1.status).toBe('repeated');
    expect(subP2.status).toBe('repeated');

    // Invalidar p2 promove p1 para unique (+10)
    const afterInvalid = judgeSubmission(room, subP2.id, 'invalid');
    expect(
      afterInvalid.submissions.find((s) => s.id === subP1.id)?.status
    ).toBe('unique');
    expect(
      afterInvalid.submissions.find((s) => s.id === subP1.id)?.points
    ).toBe(10);
    expect(afterInvalid.players.find((p) => p.id === 'p1')?.score).toBe(10);
    expect(afterInvalid.players.find((p) => p.id === 'p2')?.score).toBe(0);

    // Revalidar p2 rebaixa ambos para repeated (+5)
    const afterRevalidate = judgeSubmission(afterInvalid, subP2.id, 'valid');
    expect(
      afterRevalidate.submissions.find((s) => s.id === subP1.id)?.status
    ).toBe('repeated');
    expect(
      afterRevalidate.submissions.find((s) => s.id === subP2.id)?.status
    ).toBe('repeated');
    expect(afterRevalidate.players.find((p) => p.id === 'p1')?.score).toBe(5);
    expect(afterRevalidate.players.find((p) => p.id === 'p2')?.score).toBe(5);

    // Resposta em branco rejeitada com 400
    const blankRoom = {
      ...afterRevalidate,
      submissions: [
        ...afterRevalidate.submissions,
        {
          id: 'blank-sub',
          roomId: afterRevalidate.id,
          roundNumber: 1,
          columnName: 'Personagem',
          playerId: 'p3',
          playerNickname: 'Lucas',
          answerText: '   ',
          status: 'invalid' as const,
          points: 0,
          doubtCount: 0,
        },
      ],
    };
    expect(() => judgeSubmission(blankRoom, 'blank-sub', 'valid')).toThrow(
      RoomEngineError
    );

    // Fora da fase tally deve lançar 409 conflict
    const notTallyRoom = { ...afterRevalidate, phase: 'filling' as const };
    try {
      judgeSubmission(notTallyRoom, subP1.id, 'invalid');
      throw new Error('Deveria bloquear julgamento fora da fase tally');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).status).toBe(409);
      expect((err as RoomEngineError).code).toBe('conflict');
    }
  });

  it('DesenhoEngine (#191): preserva placar na reentrada entre turnos, inclui no drawerOrder e bloqueia finished', () => {
    let state = createDesenhoState('DR1910', 'p1', 'Moderador');
    state = joinDesenhoState(state, 'p2', 'Davi').state;
    state = joinDesenhoState(state, 'p3', 'Carla').state;
    state = startDesenhoTurnState(state, {
      drawerId: 'p1',
      drawerOrder: ['p1', 'p2', 'p3'],
      currentDrawerIndex: 0,
      currentRound: 1,
      cardId: 'card-1',
      secretWord: 'Arca de Noé',
      category: 'Bíblico',
      usedCardIds: ['card-1'],
      phaseEndsAt: new Date(Date.now() + 60_000).toISOString(),
    });

    state = submitDesenhoGuessState(state, 'p2', 'Arca de Noé').state;
    state = finishDesenhoTurnState(state);

    // Davi sai no Fim do Turno e reentra com o mesmo apelido
    state = leaveDesenhoState(state, 'p2')!;
    expect(state.room.players.some((p) => p.id === 'p2')).toBe(false);

    const rejoined = joinDesenhoState(state, 'p2-novo', 'davi');
    expect(rejoined.player.score).toBe(20);
    expect(rejoined.player.firstGuessCount).toBe(1);
    expect(rejoined.state.room.drawerOrder).toContain('p2-novo');

    // Bloqueia apenas quando a partida está em finished
    const finished = finishDesenhoMatchState(rejoined.state);
    try {
      joinDesenhoState(finished, 'p4', 'Lucas');
      throw new Error('Deveria bloquear entrada em finished');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(RoomEngineError);
      expect((err as RoomEngineError).code).toBe('room_finished');
    }
  });

  it('AdedonhaEngine (#191): preserva pontuação ao sair e reentrar e migra submissions', () => {
    let room = createAdedonhaRoom('AD1910', 'p1', 'Moderador');
    room = joinAdedonhaRoom(room, 'p2', 'Carla').room;
    room = spinAlphabetRoulette(room, 'D');
    room = openRoundFilling(room, 'roulette', 0);
    room = submitPlayerAnswers(room, 'p2', {
      'Nome': 'Davi',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Damasco',
    });
    room = startTallyPhase(room, undefined, 'filling', 1_000);
    const carlaScoreBefore =
      room.players.find((p) => p.id === 'p2')?.score ?? 0;
    expect(carlaScoreBefore).toBe(30);

    room = leaveAdedonhaRoom(room, 'p2')!;
    const rejoined = joinAdedonhaRoom(room, 'p2-re', 'Carla');
    room = rejoined.room;
    expect(rejoined.player.score).toBe(30);
    expect(
      room.submissions.every(
        (s) => s.playerNickname !== 'Carla' || s.playerId === 'p2-re'
      )
    ).toBe(true);

    // Recálculo subsequente continua mantendo os 30 pts de Carla
    const subMod = room.submissions.find((s) => s.playerId === 'p1');
    if (subMod) {
      room = judgeSubmission(room, subMod.id, 'invalid');
    }
    expect(room.players.find((p) => p.id === 'p2-re')?.score).toBe(30);
  });

  it('CidadeDormeEngine (#191): entrada durante partida coloca jogador como Espectador sem quebrar quórum e libera na próxima partida', () => {
    let state = createCidadeDormeState('CD1910', 'p1', 'Moderador');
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

    const lateJoin = joinCidadeDormeState(state, 'p6', 'Davi');
    expect(lateJoin.player.isSpectator).toBe(true);
    expect(lateJoin.player.isAlive).toBe(false);
    expect(lateJoin.player.isReady).toBe(true);
    expect(lateJoin.player.role).toBeNull();

    // Espectador não impede os 5 jogadores originais de avançarem para a noite
    let next = lateJoin.state;
    for (const pid of ['p1', 'p2', 'p3', 'p4', 'p5']) {
      next = markCidadeDormePlayerReadyState(next, pid);
    }
    expect(next.room.phase).toBe('night_assassin');

    // Espectador não pode votar
    const votingState: typeof next = {
      ...next,
      room: { ...next.room, phase: 'day_voting' },
    };
    expect(() =>
      submitCidadeDormeVoteState(votingState, 'p6', 'p2')
    ).toThrow(RoomEngineError);

    // Ao iniciar nova partida, espectador passa a jogar normalmente
    const restarted = startCidadeDormeMatchState(
      next,
      {
        p1: 'cidadao',
        p2: 'assassino',
        p3: 'anjo',
        p4: 'detetive',
        p5: 'cidadao',
        p6: 'cidadao',
      },
      'Nova partida!'
    );
    const daviNew = restarted.room.players.find((p) => p.id === 'p6');
    expect(daviNew?.isSpectator).toBe(false);
    expect(daviNew?.isAlive).toBe(true);
    expect(daviNew?.role).toBe('cidadao');
  });

  it('collectConnectedPlayerIds: mantém recém-conectado visível ao moderador e remove apenas socket desconectado', () => {
    const onJoinConnected = collectConnectedPlayerIds([
      { id: 'host-1' },
      { id: 'player-2', isExcluded: false },
      { id: 'guest' },
    ]);
    expect(onJoinConnected.has('host-1')).toBe(true);
    expect(onJoinConnected.has('player-2')).toBe(true);
    expect(onJoinConnected.has('guest')).toBe(false);

    const onDisconnectConnected = collectConnectedPlayerIds([
      { id: 'host-1' },
      { id: 'player-2', isExcluded: true },
    ]);
    expect(onDisconnectConnected.has('host-1')).toBe(true);
    expect(onDisconnectConnected.has('player-2')).toBe(false);
  });
});
