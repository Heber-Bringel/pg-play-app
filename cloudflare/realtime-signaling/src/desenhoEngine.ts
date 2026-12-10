import {
  type DesenhoCategory,
  type DesenhoConfig,
  type DesenhoGuess,
  type DesenhoInternalState,
  type DesenhoPlayer,
  type DesenhoRoom,
  type DesenhoTurnEndReason,
  type DrawingElement,
  isCloseGuess,
  isExactGuess,
  normalizeText,
  RoomEngineError,
  type StartDesenhoTurnInput,
  type SubmitDesenhoGuessResult,
} from './roomTypes';

const DEFAULT_CATEGORIES: DesenhoCategory[] = [
  'Bíblico',
  'Animais',
  'Objetos',
  'Profissões',
  'Esportes',
  'Comidas',
];

function buildDesenhoTurnKey(room: DesenhoRoom): string | null {
  if (room.phase !== 'drawing') {
    return null;
  }
  return `${room.currentRound}:${room.currentDrawerIndex}:${room.currentDrawerId ?? ''}`;
}

function cloneDrawingElement(element: DrawingElement): DrawingElement {
  if ('points' in element) {
    return {
      ...element,
      points: element.points.map((p) => ({ x: p.x, y: p.y })),
    };
  }
  return {
    ...element,
    start: { x: element.start.x, y: element.start.y },
    end: { x: element.end.x, y: element.end.y },
  };
}

export function projectDesenhoForViewer(
  state: DesenhoInternalState,
  viewerPlayerId?: string
): DesenhoRoom {
  const { room, secretWord } = state;
  // Sem jogador autenticado o espectador é um convidado: não vê a palavra secreta.
  const effectiveViewerId = viewerPlayerId ?? '';
  const viewer = room.players.find((p) => p.id === effectiveViewerId);
  const canSeeWord =
    room.phase === 'turn_summary' ||
    room.phase === 'finished' ||
    effectiveViewerId === room.currentDrawerId ||
    Boolean(viewer?.hasGuessedCurrentTurn);

  return {
    ...room,
    serverNow: new Date().toISOString(),
    currentSecretWord: canSeeWord ? secretWord : null,
    elements: room.elements.map(cloneDrawingElement),
    guesses: room.guesses.map((g) => ({ ...g })),
    players: room.players.map((p) => ({ ...p })),
  };
}

export function createDesenhoState(
  code: string,
  hostId: string,
  hostNickname: string,
  initialCategories?: DesenhoCategory[]
): DesenhoInternalState {
  const cleanNickname = hostNickname.trim();
  if (cleanNickname.length < 2 || cleanNickname.length > 20) {
    throw new RoomEngineError(
      'Informe um apelido entre 2 e 20 caracteres.',
      400,
      'validation'
    );
  }

  const categories =
    initialCategories && initialCategories.length > 0
      ? [...initialCategories]
      : [...DEFAULT_CATEGORIES];

  const room: DesenhoRoom = {
    id: code,
    code,
    gameType: 'desenho',
    hostId,
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    config: {
      categories,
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
    hasDrawerStarted: false,
    nudgeCount: 0,
    lastNudgedBy: null,
    lastTurnEndReason: null,
    players: [
      {
        id: hostId,
        nickname: cleanNickname,
        isHost: true,
        score: 0,
        drawingScore: 0,
        firstGuessCount: 0,
        hasGuessedCurrentTurn: false,
      },
    ],
  };

  return {
    room,
    secretWord: null,
    guessCounter: 0,
    departedPlayersByNickname: {},
  };
}

export function joinDesenhoState(
  state: DesenhoInternalState,
  playerId: string,
  nickname: string
): { state: DesenhoInternalState; player: DesenhoPlayer } {
  const cleanNickname = nickname.trim();
  if (cleanNickname.length < 2 || cleanNickname.length > 20) {
    throw new RoomEngineError(
      'Informe um apelido entre 2 e 20 caracteres.',
      400,
      'validation'
    );
  }

  if (state.room.phase === 'finished') {
    throw new RoomEngineError(
      'Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente.',
      409,
      'room_finished'
    );
  }

  const existing = state.room.players.find(
    (p) => normalizeText(p.nickname) === normalizeText(cleanNickname)
  );
  if (existing) {
    throw new RoomEngineError(
      `O apelido "${cleanNickname}" já está em uso nesta sala. Escolha outro apelido e tente novamente.`,
      409,
      'duplicate_nickname'
    );
  }

  if (state.room.players.length >= 16) {
    throw new RoomEngineError(
      'Esta sala atingiu o limite máximo de 16 jogadores.',
      409,
      'conflict'
    );
  }

  const nickKey = normalizeText(cleanNickname);
  const departedMap = state.departedPlayersByNickname ?? {};
  const snapshot =
    state.room.phase !== 'lobby' ? departedMap[nickKey] : undefined;
  const currentTurnKey = buildDesenhoTurnKey(state.room);
  const restoredHasGuessed = Boolean(
    snapshot &&
      currentTurnKey &&
      snapshot.guessedTurnKey &&
      snapshot.guessedTurnKey === currentTurnKey
  );

  const nextDeparted = { ...departedMap };
  if (snapshot) {
    delete nextDeparted[nickKey];
  }

  const newPlayer: DesenhoPlayer = {
    id: playerId,
    nickname: cleanNickname,
    isHost: false,
    score: snapshot?.score ?? 0,
    drawingScore: snapshot?.drawingScore ?? 0,
    firstGuessCount: snapshot?.firstGuessCount ?? 0,
    hasGuessedCurrentTurn: restoredHasGuessed,
  };

  const shouldJoinDrawerOrder =
    state.room.phase === 'drawing' || state.room.phase === 'turn_summary';
  const nextDrawerOrder = shouldJoinDrawerOrder
    ? state.room.drawerOrder.includes(playerId)
      ? [...state.room.drawerOrder]
      : [...state.room.drawerOrder, playerId]
    : [...state.room.drawerOrder];

  return {
    player: newPlayer,
    state: {
      ...state,
      departedPlayersByNickname: nextDeparted,
      room: {
        ...state.room,
        version: state.room.version + 1,
        drawerOrder: nextDrawerOrder,
        players: [...state.room.players, newPlayer],
      },
    },
  };
}

export function leaveDesenhoState(
  state: DesenhoInternalState,
  playerId: string
): DesenhoInternalState | null {
  const leavingPlayer = state.room.players.find((p) => p.id === playerId);
  const remaining = state.room.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) return null;

  let newHostId = state.room.hostId;
  const updatedPlayers = remaining.map((p, index) => {
    if (state.room.hostId === playerId && index === 0) {
      newHostId = p.id;
      return { ...p, isHost: true };
    }
    return { ...p };
  });

  const nextDeparted = { ...(state.departedPlayersByNickname ?? {}) };
  if (
    leavingPlayer &&
    state.room.phase !== 'lobby' &&
    state.room.phase !== 'finished'
  ) {
    nextDeparted[normalizeText(leavingPlayer.nickname)] = {
      score: leavingPlayer.score,
      drawingScore: leavingPlayer.drawingScore,
      firstGuessCount: leavingPlayer.firstGuessCount,
      guessedTurnKey: leavingPlayer.hasGuessedCurrentTurn
        ? buildDesenhoTurnKey(state.room)
        : null,
    };
  }

  const leavingDrawerIdx = state.room.drawerOrder.indexOf(playerId);
  const nextDrawerOrder = state.room.drawerOrder.filter((id) => id !== playerId);
  let nextDrawerIndex = state.room.currentDrawerIndex;
  if (
    leavingDrawerIdx !== -1 &&
    leavingDrawerIdx < state.room.currentDrawerIndex
  ) {
    nextDrawerIndex = Math.max(0, state.room.currentDrawerIndex - 1);
  } else if (
    leavingDrawerIdx !== -1 &&
    leavingDrawerIdx === state.room.currentDrawerIndex &&
    state.room.currentDrawerIndex > 0 &&
    (state.room.phase === 'drawing' || state.room.phase === 'turn_summary')
  ) {
    nextDrawerIndex = Math.max(0, state.room.currentDrawerIndex - 1);
  }

  const drawerLeftWhileDrawing =
    state.room.phase === 'drawing' && state.room.currentDrawerId === playerId;

  return {
    ...state,
    departedPlayersByNickname: nextDeparted,
    room: {
      ...state.room,
      version: state.room.version + 1,
      hostId: newHostId,
      phase: drawerLeftWhileDrawing ? 'turn_summary' : state.room.phase,
      phaseEndsAt: drawerLeftWhileDrawing ? null : state.room.phaseEndsAt,
      lastTurnEndReason: drawerLeftWhileDrawing
        ? 'drawer_left'
        : state.room.lastTurnEndReason ?? null,
      drawerOrder: nextDrawerOrder,
      currentDrawerIndex: nextDrawerIndex,
      players: updatedPlayers,
    },
  };
}

export function updateDesenhoConfigState(
  state: DesenhoInternalState,
  partialConfig: Partial<DesenhoConfig>
): DesenhoInternalState {
  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      config: {
        ...state.room.config,
        ...partialConfig,
      },
    },
  };
}

export function startDesenhoTurnState(
  state: DesenhoInternalState,
  input: StartDesenhoTurnInput
): DesenhoInternalState {
  if (input.expectedPhase && state.room.phase !== input.expectedPhase) {
    throw new RoomEngineError(
      'A sala já avançou para outro turno.',
      409,
      'conflict'
    );
  }

  const phaseEndsAt = new Date(
    Date.now() + state.room.config.turnDurationSeconds * 1000
  ).toISOString();

  return {
    ...state,
    secretWord: input.secretWord,
    room: {
      ...state.room,
      version: state.room.version + 1,
      phase: 'drawing',
      phaseEndsAt,
      currentRound: input.currentRound,
      drawerOrder: [...input.drawerOrder],
      currentDrawerIndex: input.currentDrawerIndex,
      currentDrawerId: input.drawerId,
      currentCardCategory: input.category,
      currentSecretWord: input.secretWord,
      usedCardIds: input.usedCardIds.includes(input.cardId)
        ? [...input.usedCardIds]
        : [...input.usedCardIds, input.cardId],
      elements: [],
      guesses: [],
      hasDrawerStarted: false,
      nudgeCount: 0,
      lastNudgedBy: null,
      lastTurnEndReason: null,
      players: state.room.players.map((p) => ({
        ...p,
        hasGuessedCurrentTurn: false,
      })),
    },
  };
}

export function addDesenhoElementState(
  state: DesenhoInternalState,
  drawerId: string,
  element: DrawingElement
): DesenhoInternalState {
  if (state.room.phase !== 'drawing') {
    throw new RoomEngineError(
      'O quadro só aceita traços durante um turno ativo.',
      409,
      'conflict'
    );
  }
  if (state.room.currentDrawerId !== drawerId) {
    throw new RoomEngineError(
      'Apenas o desenhista da vez pode desenhar no quadro.',
      403,
      'unauthorized'
    );
  }

  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      hasDrawerStarted: true,
      elements: [...state.room.elements, cloneDrawingElement(element)],
    },
  };
}

export function undoDesenhoElementState(
  state: DesenhoInternalState,
  drawerId: string
): DesenhoInternalState {
  if (state.room.phase !== 'drawing') {
    throw new RoomEngineError(
      'O quadro só pode ser editado durante o turno ativo.',
      409,
      'conflict'
    );
  }
  if (state.room.currentDrawerId !== drawerId) {
    throw new RoomEngineError(
      'Apenas o desenhista da vez pode desfazer traços.',
      403,
      'unauthorized'
    );
  }

  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      elements: state.room.elements.slice(0, -1),
    },
  };
}

export function clearDesenhoCanvasState(
  state: DesenhoInternalState,
  drawerId: string
): DesenhoInternalState {
  if (state.room.phase !== 'drawing') {
    throw new RoomEngineError(
      'O quadro só pode ser limpo durante o turno ativo.',
      409,
      'conflict'
    );
  }
  if (state.room.currentDrawerId !== drawerId) {
    throw new RoomEngineError(
      'Apenas o desenhista da vez pode limpar o quadro.',
      403,
      'unauthorized'
    );
  }

  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      elements: [],
    },
  };
}

export function submitDesenhoGuessState(
  state: DesenhoInternalState,
  playerId: string,
  text: string
): { state: DesenhoInternalState; result: SubmitDesenhoGuessResult } {
  const room = state.room;
  if (room.phase !== 'drawing') {
    throw new RoomEngineError(
      'A sala não está aceitando palpites neste momento.',
      400,
      'validation'
    );
  }
  if (
    room.phaseEndsAt &&
    Date.now() >= new Date(room.phaseEndsAt).getTime()
  ) {
    throw new RoomEngineError(
      'O tempo do turno já esgotou.',
      400,
      'validation'
    );
  }
  if (room.currentDrawerId === playerId) {
    throw new RoomEngineError(
      'O desenhista da vez não pode enviar palpites.',
      400,
      'validation'
    );
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado nesta sala.',
      404,
      'not_found'
    );
  }
  if (player.hasGuessedCurrentTurn) {
    throw new RoomEngineError(
      'Você já acertou a palavra deste turno.',
      400,
      'validation'
    );
  }
  const cleanText = text.trim();
  if (!cleanText) {
    throw new RoomEngineError(
      'Digite um palpite antes de enviar.',
      400,
      'validation'
    );
  }

  const secretWord = state.secretWord ?? room.currentSecretWord ?? '';
  const isCorrect = isExactGuess(cleanText, secretWord);
  const isClose = !isCorrect && isCloseGuess(cleanText, secretWord);

  const nextCounter = state.guessCounter + 1;
  let pointsAwarded = 0;
  let drawerPoints = 0;
  let isFirstCorrect = false;

  if (isCorrect) {
    const priorCorrect = room.guesses.filter((g) => g.isCorrect).length;
    if (priorCorrect === 0) {
      pointsAwarded = 20;
      drawerPoints = 10;
      isFirstCorrect = true;
    } else if (priorCorrect === 1) {
      pointsAwarded = 15;
      drawerPoints = 5;
    } else {
      pointsAwarded = 10;
      drawerPoints = 5;
    }
  }

  const guessRecord: DesenhoGuess = {
    id: `guess-${nextCounter}`,
    playerId: player.id,
    playerNickname: player.nickname,
    text: isCorrect
      ? 'Acertou a palavra!'
      : isClose
        ? 'Quase lá!'
        : cleanText,
    isCorrect,
    isClose,
    pointsAwarded,
    createdAt: new Date().toISOString(),
  };

  const updatedPlayers = room.players.map((p) => {
    if (isCorrect && p.id === player.id) {
      return {
        ...p,
        score: p.score + pointsAwarded,
        firstGuessCount: p.firstGuessCount + (isFirstCorrect ? 1 : 0),
        hasGuessedCurrentTurn: true,
      };
    }
    if (isCorrect && p.id === room.currentDrawerId) {
      return {
        ...p,
        score: p.score + drawerPoints,
        drawingScore: p.drawingScore + drawerPoints,
      };
    }
    return { ...p };
  });

  const guessers = updatedPlayers.filter((p) => p.id !== room.currentDrawerId);
  const allGuessed =
    guessers.length > 0 && guessers.every((p) => p.hasGuessedCurrentTurn);

  const nextState: DesenhoInternalState = {
    ...state,
    guessCounter: nextCounter,
    room: {
      ...room,
      version: room.version + 1,
      phase: allGuessed ? 'turn_summary' : room.phase,
      phaseEndsAt: allGuessed ? null : room.phaseEndsAt,
      lastTurnEndReason: allGuessed
        ? 'all_guessed'
        : room.lastTurnEndReason ?? null,
      guesses: [...room.guesses, guessRecord],
      players: updatedPlayers,
    },
  };

  return {
    state: nextState,
    result: {
      room: projectDesenhoForViewer(nextState, playerId),
      isCorrect,
      isClose,
      pointsAwarded,
    },
  };
}

export function nudgeDesenhoDrawerState(
  state: DesenhoInternalState,
  playerId: string
): DesenhoInternalState {
  const room = state.room;
  if (room.phase !== 'drawing') {
    throw new RoomEngineError(
      'Só é possível cutucar o desenhista durante um turno em andamento.',
      400,
      'validation'
    );
  }
  if (room.currentDrawerId === playerId) {
    throw new RoomEngineError(
      'O desenhista da vez não pode cutucar a si mesmo.',
      400,
      'validation'
    );
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado nesta sala.',
      404,
      'not_found'
    );
  }
  if (room.hasDrawerStarted || room.elements.length > 0) {
    throw new RoomEngineError(
      'O desenhista já começou o desenho!',
      409,
      'conflict'
    );
  }
  return {
    ...state,
    room: {
      ...room,
      version: room.version + 1,
      nudgeCount: (room.nudgeCount ?? 0) + 1,
      lastNudgedBy: player.nickname,
    },
  };
}

export function finishDesenhoTurnState(
  state: DesenhoInternalState,
  reason?: DesenhoTurnEndReason
): DesenhoInternalState {
  if (state.room.phase !== 'drawing') {
    return state;
  }
  if (
    reason === 'drawer_inactive' &&
    (state.room.hasDrawerStarted || state.room.elements.length > 0)
  ) {
    return state;
  }
  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      phase: 'turn_summary',
      phaseEndsAt: null,
      lastTurnEndReason: reason ?? 'timeout',
    },
  };
}

export function finishDesenhoMatchState(
  state: DesenhoInternalState
): DesenhoInternalState {
  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      phase: 'finished',
      phaseEndsAt: null,
    },
  };
}

export function restartDesenhoLobbyState(
  state: DesenhoInternalState
): DesenhoInternalState {
  return {
    ...state,
    secretWord: null,
    departedPlayersByNickname: {},
    room: {
      ...state.room,
      version: state.room.version + 1,
      phase: 'lobby',
      phaseEndsAt: null,
      currentRound: 1,
      drawerOrder: [],
      currentDrawerIndex: 0,
      currentDrawerId: null,
      currentCardCategory: null,
      currentSecretWord: null,
      usedCardIds: [],
      elements: [],
      guesses: [],
      hasDrawerStarted: false,
      nudgeCount: 0,
      lastNudgedBy: null,
      lastTurnEndReason: null,
      players: state.room.players.map((p) => ({
        ...p,
        score: 0,
        drawingScore: 0,
        firstGuessCount: 0,
        hasGuessedCurrentTurn: false,
      })),
    },
  };
}
