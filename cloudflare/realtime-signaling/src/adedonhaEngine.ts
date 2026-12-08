import {
  type AdedonhaConfig,
  type AdedonhaPhase,
  type AdedonhaPlayer,
  type AdedonhaRoom,
  type AdedonhaSubmission,
  type AdedonhaTallyVerdict,
  normalizeText,
  RoomEngineError,
} from './roomTypes';

/**
 * Pausa para a Roleta Expressiva revelar a letra antes do cronômetro da
 * rodada começar (issue #209). Mesmo valor de
 * `ADEDONHA_LETTER_REVEAL_SECONDS` em `src/model/entities/multiplayerSession.ts`.
 */
export const ADEDONHA_LETTER_REVEAL_SECONDS = 5;

export const DEFAULT_ADEDONHA_COLUMNS: string[] = [
  'Personagem Bíblico',
  'Livro da Bíblia',
  'Cidade, Monte ou Rio Bíblico',
];

function recalculatePlayersScore(
  players: AdedonhaPlayer[],
  submissions: AdedonhaSubmission[]
): AdedonhaPlayer[] {
  return players.map((player) => {
    const playerSubs = submissions.filter((s) => s.playerId === player.id);
    const totalScore = playerSubs.reduce((acc, s) => acc + s.points, 0);
    const uniqueCount = playerSubs.filter((s) => s.status === 'unique').length;
    return {
      ...player,
      score: totalScore,
      uniqueAnswersCount: uniqueCount,
    };
  });
}

export function createAdedonhaRoom(
  code: string,
  hostId: string,
  hostNickname: string,
  initialColumns?: string[]
): AdedonhaRoom {
  const cleanNickname = hostNickname.trim();
  if (cleanNickname.length < 2 || cleanNickname.length > 20) {
    throw new RoomEngineError(
      'Informe um apelido entre 2 e 20 caracteres.',
      400,
      'validation'
    );
  }

  const columns =
    initialColumns && initialColumns.length >= 2
      ? initialColumns.map((c) => c.trim()).filter(Boolean)
      : [...DEFAULT_ADEDONHA_COLUMNS];

  return {
    id: code,
    code,
    gameType: 'adedonha',
    hostId,
    phase: 'lobby',
    version: 1,
    phaseEndsAt: null,
    config: {
      columns,
      selectedPacks: ['Bíblico'],
      roundDurationSeconds: 90,
      totalRounds: 5,
      excludeHardLetters: true,
    },
    currentRound: 1,
    currentLetter: null,
    usedLetters: [],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    players: [
      {
        id: hostId,
        nickname: cleanNickname,
        isHost: true,
        score: 0,
        stopCount: 0,
        uniqueAnswersCount: 0,
      },
    ],
    submissions: [],
  };
}

export function joinAdedonhaRoom(
  room: AdedonhaRoom,
  playerId: string,
  nickname: string
): { room: AdedonhaRoom; player: AdedonhaPlayer } {
  const cleanNickname = nickname.trim();
  if (cleanNickname.length < 2 || cleanNickname.length > 20) {
    throw new RoomEngineError(
      'Informe um apelido entre 2 e 20 caracteres.',
      400,
      'validation'
    );
  }

  const existing = room.players.find(
    (p) => normalizeText(p.nickname) === normalizeText(cleanNickname)
  );
  if (existing) {
    throw new RoomEngineError(
      `O apelido "${cleanNickname}" já está em uso nesta sala. Escolha outro apelido e tente novamente.`,
      409,
      'duplicate_nickname'
    );
  }

  if (room.players.length >= 16) {
    throw new RoomEngineError(
      'Esta sala já atingiu o limite máximo de 16 jogadores.',
      409,
      'conflict'
    );
  }

  const newPlayer: AdedonhaPlayer = {
    id: playerId,
    nickname: cleanNickname,
    isHost: false,
    score: 0,
    stopCount: 0,
    uniqueAnswersCount: 0,
  };

  return {
    player: newPlayer,
    room: {
      ...room,
      version: room.version + 1,
      players: [...room.players, newPlayer],
    },
  };
}

export function leaveAdedonhaRoom(
  room: AdedonhaRoom,
  playerId: string
): AdedonhaRoom | null {
  const remaining = room.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) {
    return null;
  }

  let newHostId = room.hostId;
  const updatedPlayers = remaining.map((p, index) => {
    if (room.hostId === playerId && index === 0) {
      newHostId = p.id;
      return { ...p, isHost: true };
    }
    return { ...p };
  });

  return {
    ...room,
    version: room.version + 1,
    hostId: newHostId,
    players: updatedPlayers,
  };
}

export function removeAdedonhaPlayer(
  room: AdedonhaRoom,
  playerId: string
): AdedonhaRoom {
  if (room.hostId === playerId) {
    throw new RoomEngineError(
      'O Moderador não pode ser removido da própria sala.',
      400,
      'validation'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    players: room.players.filter((p) => p.id !== playerId),
  };
}

export function updateAdedonhaColumns(
  room: AdedonhaRoom,
  columns: string[]
): AdedonhaRoom {
  const clean = columns.map((c) => c.trim()).filter(Boolean);
  if (clean.length < 2 || clean.length > 6) {
    throw new RoomEngineError(
      'Mantenha entre 2 e 6 colunas na partida.',
      400,
      'validation'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    config: {
      ...room.config,
      columns: clean,
    },
  };
}

export function updateAdedonhaConfig(
  room: AdedonhaRoom,
  partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
): AdedonhaRoom {
  return {
    ...room,
    version: room.version + 1,
    config: {
      ...room.config,
      ...partialConfig,
    },
  };
}

export function spinAlphabetRoulette(
  room: AdedonhaRoom,
  drawnLetter: string
): AdedonhaRoom {
  const upper = drawnLetter.trim().toUpperCase();
  if (!/^[A-Z]$/.test(upper)) {
    throw new RoomEngineError(
      'Letra inválida para a roleta.',
      400,
      'validation'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    phase: 'roulette',
    phaseEndsAt: null,
    currentLetter: upper,
    usedLetters: room.usedLetters.includes(upper)
      ? room.usedLetters
      : [...room.usedLetters, upper],
    stopTriggeredBy: null,
    currentTallyColumnIndex: 0,
  };
}

export function openRoundFilling(
  room: AdedonhaRoom,
  expectedPhase?: AdedonhaPhase
): AdedonhaRoom {
  if (expectedPhase && room.phase !== expectedPhase) {
    throw new RoomEngineError(
      'A sala já avançou para outra fase.',
      409,
      'conflict'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    phase: 'filling',
    // O cronômetro só começa depois da revelação da letra pela roleta (#209).
    phaseEndsAt: new Date(
      Date.now() +
        (ADEDONHA_LETTER_REVEAL_SECONDS + room.config.roundDurationSeconds) * 1000
    ).toISOString(),
  };
}

export function submitPlayerAnswers(
  room: AdedonhaRoom,
  playerId: string,
  answers: Record<string, string>
): AdedonhaRoom {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado na sala.',
      404,
      'not_found'
    );
  }

  const filteredExisting = room.submissions.filter(
    (s) => !(s.roundNumber === room.currentRound && s.playerId === playerId)
  );

  const newSubs: AdedonhaSubmission[] = room.config.columns.map(
    (columnName) => ({
      id: `sub-${room.currentRound}-${playerId}-${normalizeText(columnName)}`,
      roomId: room.id,
      roundNumber: room.currentRound,
      playerId,
      playerNickname: player.nickname,
      columnName,
      answerText: (answers[columnName] ?? '').trim(),
      status: 'pending',
      doubtCount: 0,
      doubtPlayerIds: [],
      points: 0,
    })
  );

  return {
    ...room,
    version: room.version + 1,
    submissions: [...filteredExisting, ...newSubs],
  };
}

export function triggerAdedonhaStop(
  room: AdedonhaRoom,
  playerId: string
): AdedonhaRoom {
  if (room.phase === 'stop_countdown') {
    return room;
  }
  if (room.phase !== 'filling') {
    throw new RoomEngineError(
      'ADEDONHA só pode ser acionado durante o preenchimento.',
      409,
      'conflict'
    );
  }

  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado para acionar ADEDONHA.',
      404,
      'not_found'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    phase: 'stop_countdown',
    phaseEndsAt: new Date(Date.now() + 5000).toISOString(),
    stopTriggeredBy: player.nickname,
    players: room.players.map((p) =>
      p.id === playerId ? { ...p, stopCount: p.stopCount + 1 } : p
    ),
  };
}

export function startTallyPhase(
  room: AdedonhaRoom,
  classifiedSubmissions: AdedonhaSubmission[],
  expectedPhase?: AdedonhaPhase
): AdedonhaRoom {
  if (expectedPhase && room.phase !== expectedPhase) {
    throw new RoomEngineError(
      'A sala já avançou para outra fase.',
      409,
      'conflict'
    );
  }

  const submissions = classifiedSubmissions.map((s) => ({ ...s }));
  return {
    ...room,
    version: room.version + 1,
    phase: 'tally',
    phaseEndsAt: null,
    currentTallyColumnIndex: 0,
    submissions,
    players: recalculatePlayersScore(room.players, submissions),
  };
}

export function raiseDoubt(
  room: AdedonhaRoom,
  submissionId: string,
  playerId: string
): AdedonhaRoom {
  const target = room.submissions.find((s) => s.id === submissionId);
  if (!target) {
    throw new RoomEngineError(
      'Resposta não encontrada para levantar dúvida.',
      404,
      'not_found'
    );
  }
  if (target.playerId === playerId) {
    throw new RoomEngineError(
      'Você não pode levantar dúvida sobre a própria resposta.',
      400,
      'validation'
    );
  }
  const existingDoubters = target.doubtPlayerIds ?? [];
  if (existingDoubters.includes(playerId)) {
    throw new RoomEngineError(
      'Você já levantou dúvida sobre esta resposta.',
      409,
      'conflict'
    );
  }

  return {
    ...room,
    version: room.version + 1,
    submissions: room.submissions.map((s) =>
      s.id === submissionId
        ? {
            ...s,
            doubtCount: s.doubtCount + 1,
            doubtPlayerIds: [...(s.doubtPlayerIds ?? []), playerId],
          }
        : s
    ),
  };
}

export function judgeSubmission(
  room: AdedonhaRoom,
  submissionId: string,
  verdict: AdedonhaTallyVerdict,
  points: number
): AdedonhaRoom {
  const target = room.submissions.find((s) => s.id === submissionId);
  if (!target) {
    throw new RoomEngineError(
      'Resposta não encontrada para julgamento.',
      404,
      'not_found'
    );
  }

  const updatedSubmissions = room.submissions.map((s) =>
    s.id === submissionId ? { ...s, status: verdict, points } : s
  );

  return {
    ...room,
    version: room.version + 1,
    submissions: updatedSubmissions,
    players: recalculatePlayersScore(room.players, updatedSubmissions),
  };
}

export function advanceTallyColumn(room: AdedonhaRoom): AdedonhaRoom {
  const nextIndex = room.currentTallyColumnIndex + 1;
  if (nextIndex < room.config.columns.length) {
    return {
      ...room,
      version: room.version + 1,
      currentTallyColumnIndex: nextIndex,
    };
  }

  const isLastRound = room.currentRound >= room.config.totalRounds;
  return {
    ...room,
    version: room.version + 1,
    phase: isLastRound ? 'finished' : 'round_summary',
  };
}

export function advanceToNextRound(
  room: AdedonhaRoom,
  expectedPhase?: AdedonhaPhase
): AdedonhaRoom {
  if (expectedPhase && room.phase !== expectedPhase) {
    throw new RoomEngineError(
      'A rodada já foi avançada.',
      409,
      'conflict'
    );
  }

  if (room.currentRound >= room.config.totalRounds) {
    return {
      ...room,
      version: room.version + 1,
      phase: 'finished',
    };
  }

  return {
    ...room,
    version: room.version + 1,
    phase: 'lobby',
    currentRound: room.currentRound + 1,
    currentLetter: null,
    phaseEndsAt: null,
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
  };
}

export function restartAdedonhaMatch(room: AdedonhaRoom): AdedonhaRoom {
  return {
    ...room,
    version: room.version + 1,
    phase: 'lobby',
    currentRound: 1,
    currentLetter: null,
    phaseEndsAt: null,
    usedLetters: [],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    submissions: [],
    players: room.players.map((p) => ({
      ...p,
      score: 0,
      stopCount: 0,
      uniqueAnswersCount: 0,
    })),
  };
}
