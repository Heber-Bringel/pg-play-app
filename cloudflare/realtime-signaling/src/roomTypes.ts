export type GameType = 'adedonha' | 'cidade_dorme' | 'desenho';

export type RoomEngineErrorCode =
  | 'validation'
  | 'conflict'
  | 'room_finished'
  | 'not_found'
  | 'unauthorized'
  | 'duplicate_nickname'
  | 'wrong_game'
  | 'player_kicked';

export class RoomEngineError extends Error {
  readonly status: number;
  readonly code: RoomEngineErrorCode;

  constructor(
    message: string,
    status = 400,
    code: RoomEngineErrorCode = 'validation'
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'RoomEngineError';
    this.status = status;
    this.code = code;
  }
}

export type AdedonhaPhase =
  | 'lobby'
  | 'roulette'
  | 'filling'
  | 'stop_countdown'
  | 'tally'
  | 'round_summary'
  | 'finished';

export type AdedonhaSubmissionStatus =
  | 'pending'
  | 'unique'
  | 'repeated'
  | 'invalid';

export type AdedonhaTallyVerdict = 'valid' | 'invalid';

export type AdedonhaPack =
  | 'Adedonha Clássica'
  | 'Entretenimento & Cultura'
  | 'Bíblico';

export type AdedonhaRoundDuration = 45 | 60 | 90 | 120;
export type AdedonhaTotalRounds = 3 | 5 | 7 | 10;

export type AdedonhaConfig = {
  columns: string[];
  selectedPacks?: AdedonhaPack[];
  roundDurationSeconds: AdedonhaRoundDuration;
  totalRounds: AdedonhaTotalRounds;
  excludeHardLetters: boolean;
};

export type AdedonhaStopReason = 'stop' | 'timeout';

export type AdedonhaPlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  isConnected?: boolean;
  score: number;
  stopCount: number;
  uniqueAnswersCount: number;
};

export type AdedonhaSubmission = {
  id: string;
  roomId: string;
  roundNumber: number;
  playerId: string;
  playerNickname: string;
  columnName: string;
  answerText: string;
  status: AdedonhaSubmissionStatus;
  doubtCount: number;
  doubtPlayerIds?: string[];
  points: number;
};

export type AdedonhaDepartedPlayerSnapshot = {
  previousPlayerId: string;
  score: number;
  stopCount: number;
  uniqueAnswersCount: number;
};

export type AdedonhaRoom = {
  id: string;
  code: string;
  gameType: 'adedonha';
  hostId: string;
  phase: AdedonhaPhase;
  version: number;
  phaseEndsAt: string | null;
  stopAvailableAt?: string | null;
  tallyStartedAt?: string | null;
  tallyLocked?: boolean;
  config: AdedonhaConfig;
  currentRound: number;
  currentLetter: string | null;
  usedLetters: string[];
  currentTallyColumnIndex: number;
  stopTriggeredBy: string | null;
  players: AdedonhaPlayer[];
  submissions: AdedonhaSubmission[];
  departedPlayersByNickname?: Record<string, AdedonhaDepartedPlayerSnapshot>;
};

export type CidadeDormeRole = 'cidadao' | 'assassino' | 'anjo' | 'detetive';

export type CidadeDormeActionKind =
  | 'ready'
  | 'night_assassin'
  | 'night_angel'
  | 'night_detective'
  | 'vote';

export type CidadeDormeActionRecord = {
  id: string;
  roomId: string;
  roundNumber: number;
  playerId: string;
  kind: CidadeDormeActionKind;
  targetId: string | null;
  createdAt: string;
};

export type CidadeDormeAlignment = 'cidade' | 'infiltrados';

export type CidadeDormePhase =
  | 'lobby'
  | 'role_reveal'
  | 'night_assassin'
  | 'night_angel'
  | 'night_detective'
  | 'dawn'
  | 'day_debate'
  | 'day_voting'
  | 'vote_result'
  | 'finished';

export type CidadeDormeVoiceProfile = 'masculina' | 'feminina';

export type CidadeDormeDayDebateDuration = 60 | 120 | 180;
export type CidadeDormeNightTurnDuration = 30 | 45 | 60;
export type CidadeDormeAssassinCount = 1 | 2 | 3;

export type CidadeDormeConfig = {
  narratorVoice: CidadeDormeVoiceProfile;
  assassinCount: CidadeDormeAssassinCount;
  dayDebateSeconds: CidadeDormeDayDebateDuration;
  nightTurnSeconds: CidadeDormeNightTurnDuration;
  revealRoleOnDeath: boolean;
};

export type CidadeDormePlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  isConnected?: boolean;
  isAlive: boolean;
  role: CidadeDormeRole | null;
  hasVoted: boolean;
  isReady: boolean;
  isSpectator?: boolean;
};

export type CidadeDormeDawnReport = {
  roundNumber: number;
  attackedPlayerId: string | null;
  attackedNickname: string | null;
  savedByAngel: boolean;
  eliminatedPlayerId: string | null;
  eliminatedNickname: string | null;
  eliminatedRole: CidadeDormeRole | null;
};

export type CidadeDormeVoteReport = {
  roundNumber: number;
  eliminatedPlayerId: string | null;
  eliminatedNickname: string | null;
  eliminatedRole: CidadeDormeRole | null;
  tieOrSkipped: boolean;
  voteCounts: Record<string, number>;
  skipCount: number;
};

export type CidadeDormeDetectiveVerdict = {
  roundNumber: number;
  targetPlayerId: string;
  targetNickname: string;
  isAssassin: boolean;
};

export type CidadeDormeRoom = {
  id: string;
  code: string;
  gameType: 'cidade-dorme';
  hostId: string;
  phase: CidadeDormePhase;
  version: number;
  phaseEndsAt: string | null;
  currentRound: number;
  narratorCaption: string;
  config: CidadeDormeConfig;
  players: CidadeDormePlayer[];
  allyAssassinIds: string[];
  nightTargetId: string | null;
  nightProtectedId: string | null;
  dawnReport: CidadeDormeDawnReport | null;
  voteReport: CidadeDormeVoteReport | null;
  detectiveVerdict: CidadeDormeDetectiveVerdict | null;
  votesByPlayerId: Record<string, string>;
  winner: CidadeDormeAlignment | null;
};

export type CidadeDormeInternalState = {
  room: CidadeDormeRoom;
  secretRoles: Record<string, CidadeDormeRole>;
  actions: CidadeDormeActionRecord[];
  verdictsByPlayerId: Record<string, CidadeDormeDetectiveVerdict>;
  actionCounter: number;
};

export type DesenhoCategory = string;

export type DrawingPenColorId =
  | 'ink'
  | 'white'
  | 'coral'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'brown';

export type DrawingStrokeWidthId = 'thin' | 'medium' | 'thick' | 'xthick';

export type DrawingShapeToolId = 'line' | 'rectangle' | 'circle' | 'triangle';

export type DrawingFillMode = 'stroke' | 'fill';

export type DrawingElement =
  | {
      id: string;
      tool: 'freehand';
      points: Array<{ x: number; y: number }>;
      colorId: DrawingPenColorId;
      widthId: DrawingStrokeWidthId;
    }
  | {
      id: string;
      tool: 'eraser';
      points: Array<{ x: number; y: number }>;
      widthId: DrawingStrokeWidthId;
    }
  | {
      id: string;
      tool: DrawingShapeToolId;
      start: { x: number; y: number };
      end: { x: number; y: number };
      fillMode: DrawingFillMode;
      colorId: DrawingPenColorId;
      widthId: DrawingStrokeWidthId;
    };

export type DesenhoPhase = 'lobby' | 'drawing' | 'turn_summary' | 'finished';

export type DesenhoTurnEndReason =
  | 'timeout'
  | 'all_guessed'
  | 'drawer_left'
  | 'drawer_inactive';

export type DesenhoConfig = {
  categories: DesenhoCategory[];
  turnDurationSeconds: 60 | 90 | 120;
  totalRounds: number;
};

export type DesenhoPlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  isConnected?: boolean;
  score: number;
  drawingScore: number;
  firstGuessCount: number;
  hasGuessedCurrentTurn: boolean;
};

export type DesenhoGuess = {
  id: string;
  playerId: string;
  playerNickname: string;
  text: string;
  isCorrect: boolean;
  isClose: boolean;
  pointsAwarded: number;
  createdAt: string;
};

export type DesenhoRoom = {
  id: string;
  code: string;
  gameType: 'desenho';
  hostId: string;
  phase: DesenhoPhase;
  version: number;
  phaseEndsAt: string | null;
  serverNow?: string | null;
  config: DesenhoConfig;
  currentRound: number;
  drawerOrder: string[];
  currentDrawerIndex: number;
  currentDrawerId: string | null;
  currentCardCategory: DesenhoCategory | null;
  currentSecretWord: string | null;
  usedCardIds: string[];
  elements: DrawingElement[];
  guesses: DesenhoGuess[];
  players: DesenhoPlayer[];
  hasDrawerStarted?: boolean;
  nudgeCount?: number;
  lastNudgedBy?: string | null;
  lastTurnEndReason?: DesenhoTurnEndReason | null;
};

export type DesenhoDepartedPlayerSnapshot = {
  score: number;
  drawingScore: number;
  firstGuessCount: number;
  guessedTurnKey: string | null;
};

export type DesenhoInternalState = {
  room: DesenhoRoom;
  secretWord: string | null;
  guessCounter: number;
  departedPlayersByNickname?: Record<string, DesenhoDepartedPlayerSnapshot>;
};

export type StartDesenhoTurnInput = {
  drawerId: string;
  drawerOrder: string[];
  currentDrawerIndex: number;
  currentRound: number;
  cardId: string;
  secretWord: string;
  category: DesenhoCategory;
  usedCardIds: string[];
  phaseEndsAt?: string;
  expectedPhase?: DesenhoPhase;
};

export type SubmitDesenhoGuessResult = {
  room: DesenhoRoom;
  isCorrect: boolean;
  isClose: boolean;
  pointsAwarded: number;
};

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeOsaDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = best;
    }
  }

  return dp[m][n];
}

/**
 * Palavras de ligação ignoradas ao procurar palavras principais de uma frase
 * (#200): "Jonas e a Baleia" tem como palavras principais "jonas" e "baleia".
 */
const DESENHO_LINK_WORDS: ReadonlySet<string> = new Set(
  ['a', 'o', 'e', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'com', 'um', 'uma', 'uns', 'umas', 'na', 'no', 'nas', 'nos', 'em', 'para', 'por', 'pelo', 'pela', 'ao', 'aos']
);

function extractKeywords(normalized: string): string[] {
  return normalized
    .split(' ')
    .filter((w) => w.length >= 3 && !DESENHO_LINK_WORDS.has(w));
}

/** Artigos ignorados no começo do palpite e da resposta: "o sol" vale "Sol" (#200). */
const DESENHO_LEADING_ARTICLES: ReadonlySet<string> = new Set(
  ['a', 'o', 'as', 'os', 'um', 'uma', 'uns', 'umas']
);

/** Texto normalizado sem o artigo inicial e sem espaços ("uma girafa" -> "girafa"). */
function compactWithoutArticle(normalized: string): string {
  const words = normalized.split(' ');
  const rest =
    words.length > 1 && DESENHO_LEADING_ARTICLES.has(words[0])
      ? words.slice(1)
      : words;
  return rest.join('');
}

function isTypo(guess: string, target: string): boolean {
  if (guess.length < 3 || target.length <= 3) {
    return false;
  }
  if (
    guess === `${target}s` ||
    guess === `${target}es` ||
    target === `${guess}s` ||
    target === `${guess}es`
  ) {
    return true;
  }
  const maxDist = target.length <= 6 ? 1 : 2;
  if (Math.abs(guess.length - target.length) > maxDist) {
    return false;
  }
  return computeOsaDistance(guess, target) <= maxDist;
}

/**
 * Acerto do Desenho: a frase inteira, ignorando acentos, maiúsculas, pontuação,
 * espaços e um artigo no começo (#200).
 */
export function isExactGuess(guess: string, secret: string): boolean {
  const normGuess = normalizeText(guess);
  const normSecret = normalizeText(secret);
  if (!normGuess || !normSecret) {
    return false;
  }
  return (
    normGuess.replace(/\s+/g, '') === normSecret.replace(/\s+/g, '') ||
    compactWithoutArticle(normGuess) === compactWithoutArticle(normSecret)
  );
}

/**
 * "Quase" do Desenho (#126 e #200): erro de digitação da frase inteira ou, quando o
 * segredo é uma frase, uma palavra principal dela. Espelha
 * `evaluateDesenhoGuessProximity` de `src/usecase/desenhoUseCases.ts`.
 */
export function isCloseGuess(guess: string, secret: string): boolean {
  const normGuess = normalizeText(guess);
  const normSecret = normalizeText(secret);
  const compactGuess = normGuess.replace(/\s+/g, '');
  const compactSecret = normSecret.replace(/\s+/g, '');
  if (!compactGuess || !compactSecret || isExactGuess(guess, secret)) {
    return false;
  }
  if (
    isTypo(compactGuess, compactSecret) ||
    isTypo(compactWithoutArticle(normGuess), compactWithoutArticle(normSecret))
  ) {
    return true;
  }
  if (!normSecret.includes(' ')) {
    return false;
  }
  const secretKeywords = extractKeywords(normSecret);
  return extractKeywords(normGuess).some((word) =>
    secretKeywords.some((keyword) => word === keyword || isTypo(word, keyword))
  );
}
