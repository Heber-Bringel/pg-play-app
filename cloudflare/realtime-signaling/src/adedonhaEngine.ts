import {
  type AdedonhaConfig,
  type AdedonhaPhase,
  type AdedonhaPlayer,
  type AdedonhaRoom,
  type AdedonhaStopReason,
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

/**
 * Tempo mínimo (em segundos) após a revelação da letra antes de liberar
 * o grito ADEDONHA! (#189).
 */
export const ADEDONHA_MIN_STOP_ELAPSED_SECONDS = 15;

/**
 * Janela de tolerância (em ms) após o início da Apuração para aceitar
 * respostas atrasadas por rede instável antes do primeiro julgamento (#194).
 */
export const ADEDONHA_LATE_SUBMISSION_GRACE_MS = 3_000;

const ADEDONHA_UNIQUE_POINTS = 10;
const ADEDONHA_REPEATED_POINTS = 5;
const ADEDONHA_INVALID_POINTS = 0;

function normalizeAdedonhaAnswer(text: string): string {
  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

export function classifyRoundSubmissions(
  submissions: AdedonhaSubmission[],
  roundNumber: number,
  roundLetter: string | null
): AdedonhaSubmission[] {
  const targetLetter = roundLetter ? normalizeAdedonhaAnswer(roundLetter) : '';
  const frequencyByColumnAndWord = new Map<string, number>();

  for (const sub of submissions) {
    if (sub.roundNumber !== roundNumber) continue;
    const normWord = normalizeAdedonhaAnswer(sub.answerText);
    const isValidInitial =
      normWord.length >= 2 &&
      targetLetter.length === 1 &&
      normWord.startsWith(targetLetter);

    if (isValidInitial) {
      const key = `${normalizeAdedonhaAnswer(sub.columnName)}::${normWord}`;
      frequencyByColumnAndWord.set(
        key,
        (frequencyByColumnAndWord.get(key) ?? 0) + 1
      );
    }
  }

  return submissions.map((sub) => {
    if (sub.roundNumber !== roundNumber) {
      return { ...sub };
    }

    const normWord = normalizeAdedonhaAnswer(sub.answerText);
    const isValidInitial =
      normWord.length >= 2 &&
      targetLetter.length === 1 &&
      normWord.startsWith(targetLetter);

    if (!isValidInitial) {
      return {
        ...sub,
        status: 'invalid',
        points: ADEDONHA_INVALID_POINTS,
      };
    }

    const key = `${normalizeAdedonhaAnswer(sub.columnName)}::${normWord}`;
    const count = frequencyByColumnAndWord.get(key) ?? 0;

    if (count === 1) {
      return {
        ...sub,
        status: 'unique',
        points: ADEDONHA_UNIQUE_POINTS,
      };
    }

    return {
      ...sub,
      status: 'repeated',
      points: ADEDONHA_REPEATED_POINTS,
    };
  });
}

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
    stopAvailableAt: null,
    tallyStartedAt: null,
    tallyLocked: false,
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

  if (room.phase === 'finished') {
    throw new RoomEngineError(
      'Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente.',
      409,
      'room_finished'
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

  const nickKey = normalizeText(cleanNickname);
  const departedMap = room.departedPlayersByNickname ?? {};
  const snapshot = departedMap[nickKey];
  const nextDeparted = { ...departedMap };
  let nextSubmissions = room.submissions;

  if (snapshot) {
    delete nextDeparted[nickKey];
    nextSubmissions = room.submissions.map((sub) => {
      const migratedDoubtIds = sub.doubtPlayerIds?.map((id) =>
        id === snapshot.previousPlayerId ? playerId : id
      );
      if (sub.playerId === snapshot.previousPlayerId) {
        return {
          ...sub,
          playerId,
          playerNickname: cleanNickname,
          ...(migratedDoubtIds ? { doubtPlayerIds: migratedDoubtIds } : {}),
        };
      }
      if (migratedDoubtIds) {
        return { ...sub, doubtPlayerIds: migratedDoubtIds };
      }
      return sub;
    });
  }

  const newPlayer: AdedonhaPlayer = {
    id: playerId,
    nickname: cleanNickname,
    isHost: false,
    score: snapshot?.score ?? 0,
    stopCount: snapshot?.stopCount ?? 0,
    uniqueAnswersCount: snapshot?.uniqueAnswersCount ?? 0,
  };

  return {
    player: newPlayer,
    room: {
      ...room,
      version: room.version + 1,
      players: [...room.players, newPlayer],
      submissions: nextSubmissions,
      departedPlayersByNickname: nextDeparted,
    },
  };
}

export function leaveAdedonhaRoom(
  room: AdedonhaRoom,
  playerId: string
): AdedonhaRoom | null {
  const leavingPlayer = room.players.find((p) => p.id === playerId);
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

  const nextDeparted = { ...(room.departedPlayersByNickname ?? {}) };
  if (
    leavingPlayer &&
    room.phase !== 'finished' &&
    (room.phase !== 'lobby' ||
      room.currentRound > 1 ||
      leavingPlayer.score > 0 ||
      leavingPlayer.stopCount > 0)
  ) {
    nextDeparted[normalizeText(leavingPlayer.nickname)] = {
      previousPlayerId: leavingPlayer.id,
      score: leavingPlayer.score,
      stopCount: leavingPlayer.stopCount,
      uniqueAnswersCount: leavingPlayer.uniqueAnswersCount,
    };
  }

  return {
    ...room,
    version: room.version + 1,
    hostId: newHostId,
    players: updatedPlayers,
    departedPlayersByNickname: nextDeparted,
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
    stopAvailableAt: null,
    tallyStartedAt: null,
    tallyLocked: false,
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
  expectedPhase?: AdedonhaPhase,
  nowMs = Date.now()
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
      nowMs +
        (ADEDONHA_LETTER_REVEAL_SECONDS + room.config.roundDurationSeconds) * 1000
    ).toISOString(),
    // O grito ADEDONHA! só é liberado após o tempo mínimo de preenchimento (#189).
    stopAvailableAt: new Date(
      nowMs +
        (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) * 1000
    ).toISOString(),
  };
}

export function submitPlayerAnswers(
  room: AdedonhaRoom,
  playerId: string,
  answers: Record<string, string>,
  nowMs = Date.now()
): AdedonhaRoom {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    throw new RoomEngineError(
      'Jogador não encontrado na sala.',
      404,
      'not_found'
    );
  }

  const isCollecting =
    room.phase === 'filling' || room.phase === 'stop_countdown';
  const startedAtMs = room.tallyStartedAt
    ? Date.parse(room.tallyStartedAt)
    : NaN;
  const isWithinTallyGrace =
    room.phase === 'tally' &&
    !room.tallyLocked &&
    room.currentTallyColumnIndex === 0 &&
    !Number.isNaN(startedAtMs) &&
    nowMs - startedAtMs <= ADEDONHA_LATE_SUBMISSION_GRACE_MS;

  if (!isCollecting && !isWithinTallyGrace) {
    const message =
      room.phase === 'tally'
        ? 'A apuração já começou e o prazo de envio desta rodada foi encerrado.'
        : 'Envio de respostas encerrado para esta rodada.';
    throw new RoomEngineError(message, 409, 'conflict');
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

  const merged = [...filteredExisting, ...newSubs];
  if (isWithinTallyGrace) {
    const classified = classifyRoundSubmissions(
      merged,
      room.currentRound,
      room.currentLetter
    );
    return {
      ...room,
      version: room.version + 1,
      submissions: classified,
      players: recalculatePlayersScore(room.players, classified),
    };
  }

  return {
    ...room,
    version: room.version + 1,
    submissions: merged,
  };
}

export function triggerAdedonhaStop(
  room: AdedonhaRoom,
  playerId: string,
  reason: AdedonhaStopReason = 'stop',
  nowMs = Date.now()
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

  const isTimeout = reason === 'timeout';
  if (!isTimeout) {
    let unlockMs: number | null = null;
    if (room.stopAvailableAt) {
      const parsed = Date.parse(room.stopAvailableAt);
      if (!Number.isNaN(parsed)) unlockMs = parsed;
    } else if (room.phase === 'filling' && room.phaseEndsAt) {
      const endsAtMs = Date.parse(room.phaseEndsAt);
      if (!Number.isNaN(endsAtMs)) {
        unlockMs =
          endsAtMs -
          room.config.roundDurationSeconds * 1000 +
          ADEDONHA_MIN_STOP_ELAPSED_SECONDS * 1000;
      }
    }
    if (unlockMs !== null && nowMs < unlockMs) {
      const waitSeconds = Math.max(1, Math.ceil((unlockMs - nowMs) / 1000));
      throw new RoomEngineError(
        `Aguarde mais ${waitSeconds}s antes de gritar ADEDONHA!`,
        409,
        'conflict'
      );
    }
  }

  return {
    ...room,
    version: room.version + 1,
    phase: 'stop_countdown',
    phaseEndsAt: new Date(nowMs + 5000).toISOString(),
    stopTriggeredBy: isTimeout ? null : player.nickname,
    players: isTimeout
      ? room.players
      : room.players.map((p) =>
          p.id === playerId ? { ...p, stopCount: p.stopCount + 1 } : p
        ),
  };
}

export function startTallyPhase(
  room: AdedonhaRoom,
  fallbackClassifiedSubmissions?: AdedonhaSubmission[],
  expectedPhase?: AdedonhaPhase,
  nowMs = Date.now()
): AdedonhaRoom {
  if (expectedPhase && room.phase !== expectedPhase) {
    throw new RoomEngineError(
      'A sala já avançou para outra fase.',
      409,
      'conflict'
    );
  }
  if (room.phase === 'tally') {
    return room;
  }

  // Preserva integralmente as submissões já recebidas pelo servidor; só
  // complementa com eventuais itens legados ausentes em `room.submissions`.
  const merged = room.submissions.map((s) => ({ ...s }));
  if (Array.isArray(fallbackClassifiedSubmissions)) {
    const existingKeys = new Set(
      merged
        .filter((s) => s.roundNumber === room.currentRound)
        .map((s) => `${s.playerId}::${normalizeAdedonhaAnswer(s.columnName)}`)
    );
    for (const sub of fallbackClassifiedSubmissions) {
      if (sub.roundNumber !== room.currentRound) continue;
      const key = `${sub.playerId}::${normalizeAdedonhaAnswer(sub.columnName)}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        merged.push({ ...sub });
      }
    }
  }

  const classified = classifyRoundSubmissions(
    merged,
    room.currentRound,
    room.currentLetter
  );
  return {
    ...room,
    version: room.version + 1,
    phase: 'tally',
    phaseEndsAt: null,
    tallyStartedAt: new Date(nowMs).toISOString(),
    tallyLocked: false,
    currentTallyColumnIndex: 0,
    submissions: classified,
    players: recalculatePlayersScore(room.players, classified),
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

function recalculateColumnDuplicity(
  submissions: AdedonhaSubmission[],
  roundNumber: number,
  columnName: string
): AdedonhaSubmission[] {
  const targetColumnKey = normalizeAdedonhaAnswer(columnName);
  const frequencyByWord = new Map<string, number>();

  for (const sub of submissions) {
    if (
      sub.roundNumber !== roundNumber ||
      normalizeAdedonhaAnswer(sub.columnName) !== targetColumnKey ||
      sub.status === 'invalid' ||
      sub.answerText.trim().length === 0
    ) {
      continue;
    }
    const normWord = normalizeAdedonhaAnswer(sub.answerText);
    frequencyByWord.set(normWord, (frequencyByWord.get(normWord) ?? 0) + 1);
  }

  return submissions.map((sub) => {
    if (
      sub.roundNumber !== roundNumber ||
      normalizeAdedonhaAnswer(sub.columnName) !== targetColumnKey
    ) {
      return sub;
    }

    if (sub.status === 'invalid' || sub.answerText.trim().length === 0) {
      return {
        ...sub,
        status: 'invalid',
        points: ADEDONHA_INVALID_POINTS,
      };
    }

    const normWord = normalizeAdedonhaAnswer(sub.answerText);
    const count = frequencyByWord.get(normWord) ?? 0;
    if (count <= 1) {
      return {
        ...sub,
        status: 'unique',
        points: ADEDONHA_UNIQUE_POINTS,
      };
    }

    return {
      ...sub,
      status: 'repeated',
      points: ADEDONHA_REPEATED_POINTS,
    };
  });
}

export function judgeSubmission(
  room: AdedonhaRoom,
  submissionId: string,
  verdict: AdedonhaTallyVerdict
): AdedonhaRoom {
  if (room.phase !== 'tally') {
    throw new RoomEngineError(
      'O julgamento de respostas só é permitido durante a fase de apuração.',
      409,
      'conflict'
    );
  }

  if (verdict !== 'valid' && verdict !== 'invalid') {
    throw new RoomEngineError(
      'Veredito inválido para julgamento.',
      400,
      'validation'
    );
  }

  const target = room.submissions.find((s) => s.id === submissionId);
  if (!target) {
    throw new RoomEngineError(
      'Resposta não encontrada para julgamento.',
      404,
      'not_found'
    );
  }

  if (verdict === 'valid' && target.answerText.trim().length === 0) {
    throw new RoomEngineError(
      'Não é possível validar uma resposta em branco.',
      400,
      'validation'
    );
  }

  const withVerdict = room.submissions.map((s) =>
    s.id === submissionId
      ? {
          ...s,
          status: (verdict === 'valid' ? 'unique' : 'invalid') as AdedonhaSubmission['status'],
          points:
            verdict === 'valid'
              ? ADEDONHA_UNIQUE_POINTS
              : ADEDONHA_INVALID_POINTS,
        }
      : s
  );

  const updatedSubmissions = recalculateColumnDuplicity(
    withVerdict,
    target.roundNumber,
    target.columnName
  );

  return {
    ...room,
    version: room.version + 1,
    tallyLocked: true,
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
      tallyLocked: true,
      currentTallyColumnIndex: nextIndex,
    };
  }

  const isLastRound = room.currentRound >= room.config.totalRounds;
  return {
    ...room,
    version: room.version + 1,
    tallyLocked: true,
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
    stopAvailableAt: null,
    tallyStartedAt: null,
    tallyLocked: false,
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
    stopAvailableAt: null,
    tallyStartedAt: null,
    tallyLocked: false,
    usedLetters: [],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    submissions: [],
    departedPlayersByNickname: {},
    players: room.players.map((p) => ({
      ...p,
      score: 0,
      stopCount: 0,
      uniqueAnswersCount: 0,
    })),
  };
}
