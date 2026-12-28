import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';

export type RoomConnectionStatus =
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'closed'
  | 'kicked';

export type RoomConnectionEvent = {
  status: RoomConnectionStatus;
  reason?: string;
  attempt?: number;
};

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

/** Pacotes de uma sala nova e de salas antigas sem `selectedPacks` (#234). */
export const DEFAULT_ADEDONHA_PACKS: AdedonhaPack[] = ['Adedonha Clássica'];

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

export type AdedonhaSubmissionSyncStatus =
  | 'idle'
  | 'sending'
  | 'confirmed'
  | 'failed';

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

export type AdedonhaAwards = {
  generalChampion: AdedonhaPlayer | null;
  fastestHand: AdedonhaPlayer | null;
  rareVocabulary: AdedonhaPlayer | null;
};

export type AdedonhaPlayerRoundSummary = {
  playerId: string;
  /** Pontos conquistados apenas na rodada atual (`room.currentRound`). */
  roundPointsDelta: number;
  /** Variação de posição em relação à rodada anterior (`> 0` subiu, `< 0` caiu, `0` manteve). */
  rankDelta: number;
  /** Indica se há outro jogador com exatamente a mesma pontuação total. */
  isTied: boolean;
};

export type AdedonhaRoundStandings = {
  rankedPlayers: AdedonhaPlayer[];
  summaryByPlayerId: Record<string, AdedonhaPlayerRoundSummary>;
  hasTie: boolean;
  tieBreakCriterion: string;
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

export type CidadeDormeVoiceProfile = 'masculina' | 'feminina';

export type CidadeDormePhase =
  | 'lobby'
  | 'role_reveal'
  | 'night_assassin'
  | 'night_angel'
  | 'night_detective'
  | 'day_debate'
  | 'day_voting'
  | 'vote_result'
  | 'finished';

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

/** Duração padrão (em segundos) da janela de votação secreta no Cidade Dorme (#192). */
export const CIDADE_DORME_VOTING_SECONDS = 45;

/** Legenda do narrador quando o Moderador encerra o debate antes do cronômetro zerar (#192). */
export const CIDADE_DORME_EARLY_DEBATE_END_CAPTION =
  'O Moderador encerrou o debate antecipadamente. Votem pelo celular em quem vocês acreditam ser o Assassino.';

/**
 * Andamento da votação secreta (#192). Lista só QUEM ainda não votou,
 * nunca em quem cada jogador votou (sigilo do voto).
 */
export type CidadeDormeVotingProgress = {
  votesCast: number;
  aliveCount: number;
  missingVoters: { id: string; nickname: string }[];
  isComplete: boolean;
};

export type CidadeDormeDetectiveVerdict = {
  targetPlayerId: string;
  targetNickname: string;
  isAssassin: boolean;
  roundNumber: number;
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

export type CidadeDormePlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  /** Presença em tempo real projetada pelo servidor; ausente = conectado. */
  isConnected?: boolean;
  isAlive: boolean;
  isReady: boolean;
  role: CidadeDormeRole | null;
  hasVoted: boolean;
  isSpectator?: boolean;
};

export type CidadeDormeRoom = {
  id: string;
  code: string;
  gameType: 'cidade-dorme';
  hostId: string;
  phase: CidadeDormePhase;
  version: number;
  config: CidadeDormeConfig;
  currentRound: number;
  phaseEndsAt: string | null;
  narratorCaption: string;
  players: CidadeDormePlayer[];
  allyAssassinIds?: string[];
  nightTargetId: string | null;
  nightProtectedId: string | null;
  detectiveVerdict: CidadeDormeDetectiveVerdict | null;
  votesByPlayerId: Record<string, string>;
  dawnReport: CidadeDormeDawnReport | null;
  voteReport: CidadeDormeVoteReport | null;
  winner: CidadeDormeAlignment | null;
};

export type DesenhoPhase = 'lobby' | 'drawing' | 'turn_summary' | 'finished';

export type DesenhoTurnEndReason =
  | 'timeout'
  | 'all_guessed'
  | 'drawer_left'
  | 'drawer_inactive';

export type DesenhoTurnDuration = 60 | 90 | 120;

export type DesenhoConfig = {
  turnDurationSeconds: DesenhoTurnDuration;
  totalRounds: number;
  categories: DesenhoCategory[];
};

export type DesenhoPlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  /** Presença em tempo real projetada pelo servidor; ausente = conectado. */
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

export type DesenhoAwards = {
  generalChampion: DesenhoPlayer | null;
  bestArtist: DesenhoPlayer | null;
  eagleEye: DesenhoPlayer | null;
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

/**
 * Pausa reservada no início de cada rodada da Adedonha para a Roleta
 * Expressiva revelar a letra (issue #209). O prazo da rodada
 * (`phaseEndsAt`) é marcado a partir do fim dessa revelação, então o
 * cronômetro não corre durante a animação.
 */
export const ADEDONHA_LETTER_REVEAL_SECONDS = 5;

/**
 * Janela de tolerância (em ms) após o início da Apuração para aceitar
 * respostas atrasadas por instabilidade de rede antes do primeiro julgamento (#194).
 */
export const ADEDONHA_LATE_SUBMISSION_GRACE_MS = 3_000;

/**
 * Tempo mínimo (em segundos) após a revelação da letra antes de liberar
 * o botão ADEDONHA! para evitar encerramentos prematuros (#189).
 */
export const ADEDONHA_MIN_STOP_ELAPSED_SECONDS = 15;

export const MULTIPLAYER_ROOM_FINISHED_MESSAGE =
  'Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente.';

/**
 * Resolve o timestamp (ms) em que o grito ADEDONHA! é liberado.
 * Usa `stopAvailableAt` quando enviado pelo servidor e faz fallback por
 * `phaseEndsAt - roundDurationSeconds` para manter compatibilidade com
 * workers que ainda não enviam `stopAvailableAt` (#189).
 */
export function resolveAdedonhaStopUnlockMs(
  room: AdedonhaRoom
): number | null {
  if (room.stopAvailableAt) {
    const explicitMs = Date.parse(room.stopAvailableAt);
    if (!Number.isNaN(explicitMs)) {
      return explicitMs;
    }
  }
  if (room.phase === 'filling' && room.phaseEndsAt) {
    const endsAtMs = Date.parse(room.phaseEndsAt);
    if (!Number.isNaN(endsAtMs)) {
      const fillingStartedAtMs =
        endsAtMs - room.config.roundDurationSeconds * 1000;
      return fillingStartedAtMs + ADEDONHA_MIN_STOP_ELAPSED_SECONDS * 1000;
    }
  }
  return null;
}
