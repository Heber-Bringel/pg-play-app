import {
  type CidadeDormeActionKind,
  type CidadeDormeActionRecord,
  type CidadeDormeAlignment,
  type CidadeDormeConfig,
  type CidadeDormeDawnReport,
  type CidadeDormeDetectiveVerdict,
  type CidadeDormeInternalState,
  type CidadeDormePhase,
  type CidadeDormePlayer,
  type CidadeDormeRole,
  type CidadeDormeRoom,
  type CidadeDormeVoteReport,
  normalizeText,
  RoomEngineError,
} from './roomTypes';

function evaluateWinner(
  players: CidadeDormePlayer[],
  secretRoles: Record<string, CidadeDormeRole>
): CidadeDormeAlignment | null {
  const alive = players.filter((p) => p.isAlive);
  const aliveAssassins = alive.filter(
    (p) => (secretRoles[p.id] ?? p.role) === 'assassino'
  ).length;
  const aliveInnocents = alive.length - aliveAssassins;
  if (aliveAssassins === 0) return 'cidade';
  if (aliveAssassins >= aliveInnocents) return 'infiltrados';
  return null;
}

function isNightRoleRevealedDead(
  room: CidadeDormeRoom,
  role: 'assassino' | 'anjo' | 'detetive',
  secretRoles: Record<string, CidadeDormeRole>
): boolean {
  if (!room.config.revealRoleOnDeath) return false;
  return !room.players.some(
    (p) => p.isAlive && (secretRoles[p.id] ?? p.role) === role
  );
}

function resolveNextActiveNightPhase(
  room: CidadeDormeRoom,
  currentPhase: 'night_assassin' | 'night_angel' | 'night_detective',
  secretRoles: Record<string, CidadeDormeRole>
): 'night_angel' | 'night_detective' | 'dawn' {
  if (currentPhase === 'night_assassin') {
    if (!isNightRoleRevealedDead(room, 'anjo', secretRoles)) {
      return 'night_angel';
    }
    if (!isNightRoleRevealedDead(room, 'detetive', secretRoles)) {
      return 'night_detective';
    }
    return 'dawn';
  }
  if (currentPhase === 'night_angel') {
    if (!isNightRoleRevealedDead(room, 'detetive', secretRoles)) {
      return 'night_detective';
    }
    return 'dawn';
  }
  return 'dawn';
}

function buildNightTransitionCaption(
  fromPhase: 'night_assassin' | 'night_angel',
  nextPhase: 'night_angel' | 'night_detective'
): string {
  const sleepPart =
    fromPhase === 'night_assassin'
      ? 'Assassino, volte a dormir e feche os olhos.'
      : 'Anjo, volte a dormir e feche os olhos.';
  const wakePart =
    nextPhase === 'night_angel'
      ? 'Anjo, acorde e escolha quem você deseja proteger esta noite.'
      : 'Detetive, acorde e aponte um suspeito para investigar.';
  return `${sleepPart} ${wakePart}`;
}

function recordAction(
  state: CidadeDormeInternalState,
  roundNumber: number,
  playerId: string,
  kind: CidadeDormeActionKind,
  targetId: string | null
): CidadeDormeInternalState {
  const nextCounter = state.actionCounter + 1;
  const filtered = state.actions.filter(
    (a) =>
      !(
        a.roundNumber === roundNumber &&
        a.playerId === playerId &&
        a.kind === kind
      )
  );
  const record: CidadeDormeActionRecord = {
    id: `cd-act-${nextCounter}`,
    roomId: state.room.id,
    roundNumber,
    playerId,
    kind,
    targetId,
    createdAt: new Date().toISOString(),
  };
  return {
    ...state,
    actionCounter: nextCounter,
    actions: [...filtered, record],
  };
}

export function projectCidadeDormeForViewer(
  state: CidadeDormeInternalState,
  viewerPlayerId?: string
): CidadeDormeRoom {
  const { room, secretRoles, verdictsByPlayerId } = state;
  // Sem jogador autenticado o espectador é um convidado: não vê nenhum papel (RNF11).
  const effectiveViewerId = viewerPlayerId ?? '';
  const viewerRole = effectiveViewerId
    ? (secretRoles[effectiveViewerId] ?? null)
    : null;
  const isFinished = room.phase === 'finished';

  const filteredPlayers: CidadeDormePlayer[] = room.players.map((p) => {
    const actualRole = secretRoles[p.id] ?? p.role ?? null;
    const canReveal =
      isFinished ||
      p.id === effectiveViewerId ||
      (!p.isAlive && room.config.revealRoleOnDeath);
    return {
      ...p,
      role: canReveal ? actualRole : null,
    };
  });

  const allyAssassinIds =
    viewerRole === 'assassino'
      ? room.players
          .filter(
            (p) =>
              p.id !== effectiveViewerId &&
              (secretRoles[p.id] ?? p.role) === 'assassino'
          )
          .map((p) => p.id)
      : [];

  const rawVerdict = verdictsByPlayerId[effectiveViewerId] ?? null;
  const detectiveVerdict =
    viewerRole === 'detetive' &&
    rawVerdict &&
    rawVerdict.roundNumber === room.currentRound
      ? { ...rawVerdict }
      : null;

  return {
    ...room,
    players: filteredPlayers,
    allyAssassinIds,
    nightTargetId: null,
    nightProtectedId: null,
    detectiveVerdict,
    votesByPlayerId: {},
  };
}

export function createCidadeDormeState(
  code: string,
  hostId: string,
  hostNickname: string
): CidadeDormeInternalState {
  const cleanNickname = hostNickname.trim();
  if (cleanNickname.length < 2 || cleanNickname.length > 20) {
    throw new RoomEngineError(
      'Informe um apelido entre 2 e 20 caracteres.',
      400,
      'validation'
    );
  }

  const room: CidadeDormeRoom = {
    id: code,
    code,
    gameType: 'cidade-dorme',
    hostId,
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    currentRound: 1,
    narratorCaption:
      'Aguardando jogadores entrarem na roda para o Narrador iniciar a história.',
    config: {
      assassinCount: 1,
      revealRoleOnDeath: true,
      narratorVoice: 'masculina',
      nightTurnSeconds: 30,
      dayDebateSeconds: 120,
    },
    players: [
      {
        id: hostId,
        nickname: cleanNickname,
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

  return {
    room,
    secretRoles: {},
    actions: [],
    verdictsByPlayerId: {},
    actionCounter: 0,
  };
}

export function joinCidadeDormeState(
  state: CidadeDormeInternalState,
  playerId: string,
  nickname: string
): { state: CidadeDormeInternalState; player: CidadeDormePlayer } {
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
      'Esta sala atingiu o máximo de 16 jogadores.',
      409,
      'conflict'
    );
  }

  const isMidGame = state.room.phase !== 'lobby';
  const newPlayer: CidadeDormePlayer = {
    id: playerId,
    nickname: cleanNickname,
    isHost: false,
    isAlive: !isMidGame,
    role: null,
    hasVoted: false,
    isReady: isMidGame,
    isSpectator: isMidGame,
  };

  return {
    player: newPlayer,
    state: {
      ...state,
      room: {
        ...state.room,
        version: state.room.version + 1,
        players: [...state.room.players, newPlayer],
      },
    },
  };
}

export function leaveCidadeDormeState(
  state: CidadeDormeInternalState,
  playerId: string
): CidadeDormeInternalState | null {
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

  return {
    ...state,
    room: {
      ...state.room,
      version: state.room.version + 1,
      hostId: newHostId,
      players: updatedPlayers,
    },
  };
}

export function updateCidadeDormeConfigState(
  state: CidadeDormeInternalState,
  partialConfig: Partial<CidadeDormeConfig>
): CidadeDormeInternalState {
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

export function saveCidadeDormeRoomState(
  state: CidadeDormeInternalState,
  incomingRoom: CidadeDormeRoom
): CidadeDormeInternalState {
  const nextSecretRoles = { ...state.secretRoles };
  for (const p of incomingRoom.players) {
    if (p.role) {
      nextSecretRoles[p.id] = p.role;
    }
  }
  const nextVerdicts = { ...state.verdictsByPlayerId };
  if (incomingRoom.phase === 'lobby') {
    for (const key of Object.keys(nextSecretRoles)) {
      delete nextSecretRoles[key];
    }
    for (const key of Object.keys(nextVerdicts)) {
      delete nextVerdicts[key];
    }
  }

  return {
    ...state,
    secretRoles: nextSecretRoles,
    verdictsByPlayerId: nextVerdicts,
    actions: incomingRoom.phase === 'lobby' ? [] : state.actions,
    room: {
      ...incomingRoom,
      version: state.room.version + 1,
      players: incomingRoom.players.map((p) => ({
        ...p,
        role: nextSecretRoles[p.id] ?? p.role ?? null,
      })),
    },
  };
}

export function startCidadeDormeMatchState(
  state: CidadeDormeInternalState,
  assignedRolesByPlayerId: Record<string, CidadeDormeRole>,
  narratorCaption: string
): CidadeDormeInternalState {
  if (state.room.players.length < 5) {
    throw new RoomEngineError(
      'São necessários pelo menos 5 jogadores para iniciar o Cidade Dorme.',
      400,
      'validation'
    );
  }

  const nextSecretRoles: Record<string, CidadeDormeRole> = {};
  const updatedPlayers: CidadeDormePlayer[] = state.room.players.map((p) => {
    const role = assignedRolesByPlayerId[p.id] ?? 'cidadao';
    nextSecretRoles[p.id] = role;
    return {
      ...p,
      isAlive: true,
      role,
      hasVoted: false,
      isReady: false,
      isSpectator: false,
    };
  });

  return {
    room: {
      ...state.room,
      version: state.room.version + 1,
      phase: 'role_reveal',
      phaseEndsAt: null,
      currentRound: 1,
      narratorCaption,
      players: updatedPlayers,
      allyAssassinIds: [],
      nightTargetId: null,
      nightProtectedId: null,
      dawnReport: null,
      voteReport: null,
      detectiveVerdict: null,
      votesByPlayerId: {},
      winner: null,
    },
    secretRoles: nextSecretRoles,
    actions: [],
    verdictsByPlayerId: {},
    actionCounter: state.actionCounter,
  };
}

export function markCidadeDormePlayerReadyState(
  state: CidadeDormeInternalState,
  playerId: string,
  options?: {
    markCompanionsReady?: boolean;
    nightTurnEndsAt?: string | null;
    nightCaption?: string;
  }
): CidadeDormeInternalState {
  let nextState = state;
  const player = nextState.room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado na sala do Cidade Dorme.',
      404,
      'not_found'
    );
  }

  if (nextState.room.phase !== 'role_reveal') {
    return nextState;
  }

  nextState = recordAction(
    nextState,
    nextState.room.currentRound,
    playerId,
    'ready',
    null
  );

  let updatedPlayers = nextState.room.players.map((p) =>
    p.id === playerId ? { ...p, isReady: true } : { ...p }
  );

  if (options?.markCompanionsReady) {
    updatedPlayers = updatedPlayers.map((p) =>
      p.id.startsWith('companion-') ? { ...p, isReady: true } : p
    );
  }

  const allReady = updatedPlayers.every((p) => p.isReady);

  return {
    ...nextState,
    room: {
      ...nextState.room,
      version: nextState.room.version + 1,
      phase: allReady ? 'night_assassin' : nextState.room.phase,
      phaseEndsAt: allReady
        ? (options?.nightTurnEndsAt ??
          new Date(
            Date.now() + nextState.room.config.nightTurnSeconds * 1000
          ).toISOString())
        : nextState.room.phaseEndsAt,
      narratorCaption:
        allReady && options?.nightCaption
          ? options.nightCaption
          : nextState.room.narratorCaption,
      players: updatedPlayers,
    },
  };
}

export function submitCidadeDormeNightActionState(
  state: CidadeDormeInternalState,
  actorPlayerId: string,
  kind: 'night_assassin' | 'night_angel' | 'night_detective',
  targetPlayerId: string | null
): CidadeDormeInternalState {
  const room = state.room;
  const actor = room.players.find((p) => p.id === actorPlayerId);
  if (!actor || !actor.isAlive) {
    throw new RoomEngineError(
      'Apenas jogadores vivos podem agir durante a noite.',
      400,
      'validation'
    );
  }

  const actorRole = state.secretRoles[actorPlayerId] ?? actor.role;
  const expectedRoleByKind: Record<typeof kind, CidadeDormeRole> = {
    night_assassin: 'assassino',
    night_angel: 'anjo',
    night_detective: 'detetive',
  };
  if (actorRole !== expectedRoleByKind[kind]) {
    throw new RoomEngineError(
      'Seu papel não tem permissão para esta ação noturna.',
      403,
      'unauthorized'
    );
  }

  if (targetPlayerId) {
    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!target || !target.isAlive) {
      throw new RoomEngineError(
        'Escolha um jogador vivo válido para esta ação.',
        400,
        'validation'
      );
    }
    if (kind === 'night_assassin' && target.id === actorPlayerId) {
      throw new RoomEngineError(
        'O Assassino não pode escolher a si mesmo como alvo.',
        400,
        'validation'
      );
    }
    if (kind === 'night_detective' && target.id === actorPlayerId) {
      throw new RoomEngineError(
        'Escolha outro jogador para investigar.',
        400,
        'validation'
      );
    }
  }

  let nextState = recordAction(
    state,
    room.currentRound,
    actorPlayerId,
    kind,
    targetPlayerId
  );

  let nightTargetId = room.nightTargetId;
  let nightProtectedId = room.nightProtectedId;
  const nextVerdicts = { ...nextState.verdictsByPlayerId };

  if (kind === 'night_assassin') {
    nightTargetId = targetPlayerId;
  } else if (kind === 'night_angel') {
    nightProtectedId = targetPlayerId;
  } else if (kind === 'night_detective' && targetPlayerId) {
    const target = room.players.find((p) => p.id === targetPlayerId)!;
    const targetRole = state.secretRoles[target.id] ?? target.role;
    const verdict: CidadeDormeDetectiveVerdict = {
      roundNumber: room.currentRound,
      targetPlayerId: target.id,
      targetNickname: target.nickname,
      isAssassin: targetRole === 'assassino',
    };
    nextVerdicts[actorPlayerId] = verdict;
  }

  return {
    ...nextState,
    verdictsByPlayerId: nextVerdicts,
    room: {
      ...room,
      version: room.version + 1,
      nightTargetId,
      nightProtectedId,
    },
  };
}

export function submitCidadeDormeVoteState(
  state: CidadeDormeInternalState,
  voterPlayerId: string,
  targetPlayerIdOrSkip: string
): CidadeDormeInternalState {
  const room = state.room;
  if (room.phase !== 'day_voting') {
    throw new RoomEngineError(
      'A votação não está aberta neste momento.',
      409,
      'conflict'
    );
  }
  const voter = room.players.find((p) => p.id === voterPlayerId);
  if (!voter || !voter.isAlive) {
    throw new RoomEngineError(
      'Apenas jogadores vivos podem votar na assembleia.',
      400,
      'validation'
    );
  }
  if (
    targetPlayerIdOrSkip !== 'skip' &&
    !room.players.some((p) => p.id === targetPlayerIdOrSkip && p.isAlive)
  ) {
    throw new RoomEngineError(
      'Escolha um jogador vivo válido ou abstenção para votar.',
      400,
      'validation'
    );
  }

  const nextState = recordAction(
    state,
    room.currentRound,
    voterPlayerId,
    'vote',
    targetPlayerIdOrSkip
  );

  return {
    ...nextState,
    room: {
      ...room,
      version: room.version + 1,
      players: room.players.map((p) =>
        p.id === voterPlayerId ? { ...p, hasVoted: true } : { ...p }
      ),
      votesByPlayerId: {
        ...room.votesByPlayerId,
        [voterPlayerId]: targetPlayerIdOrSkip,
      },
    },
  };
}

function resolveDawnInternal(
  state: CidadeDormeInternalState,
  debateEndsAt?: string | null
): CidadeDormeInternalState {
  const { room, secretRoles, actions } = state;
  if (
    room.phase !== 'night_assassin' &&
    room.phase !== 'night_angel' &&
    room.phase !== 'night_detective'
  ) {
    throw new RoomEngineError(
      'O amanhecer só ocorre após a conclusão dos turnos da noite.',
      400,
      'validation'
    );
  }
  if (resolveNextActiveNightPhase(room, room.phase, secretRoles) !== 'dawn') {
    throw new RoomEngineError(
      'O amanhecer só ocorre após a conclusão dos turnos da noite.',
      400,
      'validation'
    );
  }

  const roundActions = actions.filter((a) => a.roundNumber === room.currentRound);
  const assassinActions = roundActions.filter(
    (a) => a.kind === 'night_assassin'
  );
  const angelActions = roundActions.filter((a) => a.kind === 'night_angel');

  const nightTargetId =
    assassinActions.length > 0
      ? assassinActions[assassinActions.length - 1].targetId
      : room.nightTargetId;
  const nightProtectedId =
    angelActions.length > 0
      ? angelActions[angelActions.length - 1].targetId
      : room.nightProtectedId;

  const attacked = nightTargetId
    ? room.players.find((p) => p.id === nightTargetId) ?? null
    : null;
  const savedByAngel = Boolean(
    attacked && nightProtectedId && attacked.id === nightProtectedId
  );

  const updatedPlayers = room.players.map((p) => {
    if (!savedByAngel && attacked && p.id === attacked.id) {
      return { ...p, isAlive: false, hasVoted: false };
    }
    return { ...p, hasVoted: false };
  });

  const attackedRole = attacked
    ? secretRoles[attacked.id] ?? attacked.role ?? null
    : null;

  const dawnReport: CidadeDormeDawnReport = {
    roundNumber: room.currentRound,
    attackedPlayerId: attacked?.id ?? null,
    attackedNickname: attacked?.nickname ?? null,
    savedByAngel,
    eliminatedPlayerId: savedByAngel ? null : (attacked?.id ?? null),
    eliminatedNickname: savedByAngel ? null : (attacked?.nickname ?? null),
    eliminatedRole:
      !savedByAngel && attacked && room.config.revealRoleOnDeath
        ? attackedRole
        : null,
  };

  const winner = evaluateWinner(updatedPlayers, secretRoles);
  let caption: string;

  if (winner === 'infiltrados') {
    caption = attacked
      ? `A cidade acorda! Triste notícia na cidade: ${attacked.nickname} foi eliminado durante a noite. Os Assassinos atingiram a paridade e venceram a partida!`
      : 'A cidade acorda! Os Assassinos atingiram a paridade numérica e venceram a partida!';
  } else if (winner === 'cidade') {
    caption =
      'A cidade acorda! Todos os Assassinos foram neutralizados. Vitória da Cidade!';
  } else if (savedByAngel) {
    caption =
      'A cidade acorda! Todos podem abrir os olhos. A madrugada foi tensa, mas o Anjo protegeu a vítima a tempo! Ninguém foi eliminado!';
  } else if (attacked) {
    caption = `A cidade acorda! Todos podem abrir os olhos. Triste notícia na cidade: ${attacked.nickname} foi eliminado durante a noite.`;
  } else {
    caption =
      'A cidade acorda! Todos podem abrir os olhos. Nenhuma vítima foi escolhida a tempo durante a noite.';
  }

  return {
    ...state,
    room: {
      ...room,
      version: room.version + 1,
      phase: winner ? 'finished' : 'day_debate',
      phaseEndsAt: winner ? null : (debateEndsAt ?? null),
      narratorCaption: caption,
      players: updatedPlayers,
      nightTargetId: null,
      nightProtectedId: null,
      dawnReport,
      voteReport: null,
      votesByPlayerId: {},
      winner,
    },
  };
}

export function resolveCidadeDormeDawnState(
  state: CidadeDormeInternalState,
  debateEndsAt?: string | null
): CidadeDormeInternalState {
  return resolveDawnInternal(state, debateEndsAt ?? null);
}

export function advanceCidadeDormeNightTurnState(
  state: CidadeDormeInternalState,
  options?: {
    expectedPhase?: CidadeDormePhase;
    expectedRound?: number;
    nowMs?: number;
  }
): CidadeDormeInternalState {
  const { room, secretRoles } = state;
  if (
    options?.expectedPhase !== undefined &&
    room.phase !== options.expectedPhase
  ) {
    return state;
  }
  if (
    options?.expectedRound !== undefined &&
    room.currentRound !== options.expectedRound
  ) {
    return state;
  }
  if (
    room.phase !== 'night_assassin' &&
    room.phase !== 'night_angel' &&
    room.phase !== 'night_detective'
  ) {
    if (options?.expectedPhase !== undefined) {
      return state;
    }
    throw new RoomEngineError(
      'O avanço automático só está disponível durante os turnos da noite.',
      400,
      'validation'
    );
  }

  const nextPhase = resolveNextActiveNightPhase(room, room.phase, secretRoles);
  const nowMs = options?.nowMs ?? Date.now();

  if (nextPhase === 'dawn') {
    const debateEndsAt = new Date(
      nowMs + room.config.dayDebateSeconds * 1000
    ).toISOString();
    return resolveDawnInternal(state, debateEndsAt);
  }

  const currentNightPhase = room.phase as 'night_assassin' | 'night_angel';
  const caption = buildNightTransitionCaption(currentNightPhase, nextPhase);
  const nextEndsAt = new Date(
    nowMs + room.config.nightTurnSeconds * 1000
  ).toISOString();

  return {
    ...state,
    room: {
      ...room,
      version: room.version + 1,
      phase: nextPhase,
      phaseEndsAt: nextEndsAt,
      narratorCaption: caption,
    },
  };
}

export function tallyCidadeDormeVotesState(
  state: CidadeDormeInternalState
): CidadeDormeInternalState {
  const { room, secretRoles, actions } = state;
  if (room.phase !== 'day_voting') {
    throw new RoomEngineError(
      'A apuração só pode ser realizada durante a fase de votação.',
      400,
      'validation'
    );
  }

  const voteActions = actions.filter(
    (a) => a.roundNumber === room.currentRound && a.kind === 'vote'
  );
  const voteEntries: Array<[string, string]> =
    voteActions.length > 0
      ? voteActions.map((a) => [a.playerId, a.targetId ?? 'skip'])
      : Object.entries(room.votesByPlayerId);

  if (voteEntries.length === 0) {
    throw new RoomEngineError(
      'Registre pelo menos um voto antes de apurar a votação.',
      400,
      'validation'
    );
  }

  const voteCounts: Record<string, number> = {};
  let skipCount = 0;

  for (const [, targetId] of voteEntries) {
    if (targetId === 'skip') {
      skipCount += 1;
    } else {
      voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1;
    }
  }

  let maxVotes = 0;
  let leaders: string[] = [];
  for (const [candidateId, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [candidateId];
    } else if (count === maxVotes && count > 0) {
      leaders.push(candidateId);
    }
  }

  const tieOrSkipped =
    maxVotes === 0 || leaders.length !== 1 || skipCount >= maxVotes;
  const eliminatedPlayer = !tieOrSkipped
    ? room.players.find((p) => p.id === leaders[0]) ?? null
    : null;

  const updatedPlayers = room.players.map((p) => {
    if (eliminatedPlayer && p.id === eliminatedPlayer.id) {
      return { ...p, isAlive: false };
    }
    return { ...p };
  });

  const eliminatedRole = eliminatedPlayer
    ? secretRoles[eliminatedPlayer.id] ?? eliminatedPlayer.role ?? null
    : null;

  const voteReport: CidadeDormeVoteReport = {
    roundNumber: room.currentRound,
    eliminatedPlayerId: eliminatedPlayer?.id ?? null,
    eliminatedNickname: eliminatedPlayer?.nickname ?? null,
    eliminatedRole:
      eliminatedPlayer && room.config.revealRoleOnDeath
        ? eliminatedRole
        : null,
    tieOrSkipped,
    voteCounts,
    skipCount,
  };

  const winner = evaluateWinner(updatedPlayers, secretRoles);
  let caption: string;

  if (winner === 'cidade') {
    caption = eliminatedPlayer
      ? `A cidade votou e eliminou ${eliminatedPlayer.nickname}! Todos os Assassinos foram descobertos: Vitória da Cidade!`
      : 'Todos os Assassinos foram descobertos: Vitória da Cidade!';
  } else if (winner === 'infiltrados') {
    caption = eliminatedPlayer
      ? `A cidade eliminou ${eliminatedPlayer.nickname}, e os Assassinos atingiram paridade numérica: Vitória dos Assassinos!`
      : 'Os Assassinos atingiram paridade numérica com os inocentes: Vitória dos Assassinos!';
  } else if (tieOrSkipped || !eliminatedPlayer) {
    caption =
      'A cidade não chegou a um consenso na votação. Ninguém foi eliminado hoje!';
  } else {
    caption = `A cidade decidiu por maioria simples: ${eliminatedPlayer.nickname} foi eliminado na votação!`;
  }

  return {
    ...state,
    room: {
      ...room,
      version: room.version + 1,
      phase: winner ? 'finished' : 'vote_result',
      phaseEndsAt: null,
      narratorCaption: caption,
      players: updatedPlayers,
      voteReport,
      votesByPlayerId: {},
      winner,
    },
  };
}
