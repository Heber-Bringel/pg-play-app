import { type GameType, RoomEngineError } from './roomTypes';

/**
 * Ações que somente o moderador (host) da sala pode executar.
 * Ações disparadas por temporizador em qualquer cliente (ex.: fim de turno
 * do Desenho, avanço noturno e amanhecer do Cidade Dorme) ficam de fora,
 * pois são idempotentes e protegidas por `expectedPhase`/`expectedRound`.
 */
const HOST_ONLY_ACTIONS: Record<GameType, ReadonlySet<string>> = {
  adedonha: new Set([
    'removePlayer',
    'updateColumns',
    'updateConfig',
    'spinRoulette',
    'openFilling',
    'startTally',
    'judgeSubmission',
    'advanceTallyColumn',
    'advanceNextRound',
    'restartMatch',
  ]),
  cidade_dorme: new Set(['updateConfig', 'startMatch', 'saveRoom', 'tallyVotes']),
  desenho: new Set(['updateConfig', 'startTurn', 'finishMatch', 'restartLobby']),
};

/**
 * Ações que o jogador só pode executar em nome próprio. O valor é o campo do
 * corpo da requisição que carrega o id do jogador (precisa coincidir com o
 * jogador autenticado pelo `X-Player-Token`).
 */
const SELF_ACTION_FIELDS: Record<GameType, Readonly<Record<string, string>>> = {
  adedonha: {
    leave: 'playerId',
    submitAnswers: 'playerId',
    triggerStop: 'playerId',
    raiseDoubt: 'playerId',
  },
  cidade_dorme: {
    leave: 'playerId',
    markReady: 'playerId',
    submitNightAction: 'actorPlayerId',
    submitVote: 'voterPlayerId',
  },
  desenho: {
    leave: 'playerId',
    addElement: 'drawerId',
    undoElement: 'drawerId',
    clearCanvas: 'drawerId',
    submitGuess: 'playerId',
    nudgeDrawer: 'playerId',
  },
};

export type AuthorizeRoomActionInput = {
  gameType: GameType;
  action: string;
  body: Record<string, unknown>;
  /** Jogador resolvido exclusivamente a partir do `X-Player-Token`. */
  actorId: string | undefined;
  hostId: string;
  playerIds: readonly string[];
};

/**
 * Valida se o jogador autenticado pode executar a ação e devolve o id que
 * deve ser usado como autor (nunca o id vindo do corpo da requisição).
 */
export function authorizeRoomAction(input: AuthorizeRoomActionInput): string {
  const { gameType, action, body, actorId, hostId, playerIds } = input;

  if (!actorId || !playerIds.includes(actorId)) {
    throw new RoomEngineError(
      'Sua sessão nesta sala não foi reconhecida. Entre novamente com o código PIN.',
      401,
      'unauthorized'
    );
  }

  if (HOST_ONLY_ACTIONS[gameType].has(action) && actorId !== hostId) {
    throw new RoomEngineError(
      'Apenas o moderador da sala pode fazer isso.',
      403,
      'unauthorized'
    );
  }

  const selfField = SELF_ACTION_FIELDS[gameType][action];
  if (selfField) {
    const claimed = body[selfField];
    if (claimed !== undefined && claimed !== null && claimed !== actorId) {
      throw new RoomEngineError(
        'Você só pode fazer esta jogada em seu próprio nome.',
        403,
        'unauthorized'
      );
    }
  }

  return actorId;
}
