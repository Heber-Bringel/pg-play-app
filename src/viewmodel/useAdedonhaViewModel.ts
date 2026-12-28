import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  adedonhaUseCases,
  contentPackUseCases,
  gameFeedbackUseCases,
  isOnlineMultiplayerEnabled,
  multiplayerEntryPreferenceUseCases,
} from '@/di/container';
import type {
  ErrorFieldTarget,
  ErrorVisualKind,
} from '@/model/entities/errorFeedback';
import {
  ADEDONHA_MIN_STOP_ELAPSED_SECONDS,
  resolveAdedonhaStopUnlockMs,
  type AdedonhaAwards,
  type AdedonhaConfig,
  DEFAULT_ADEDONHA_PACKS,
  type AdedonhaPack,
  type AdedonhaPhase,
  type AdedonhaPlayer,
  type AdedonhaPlayerRoundSummary,
  type AdedonhaRoom,
  type AdedonhaRoundStandings,
  type AdedonhaSubmission,
  type AdedonhaSubmissionSyncStatus,
  type AdedonhaTallyVerdict,
  type RoomConnectionEvent,
  type RoomConnectionStatus,
} from '@/model/entities/multiplayerSession';
import {
  ConflictError,
  DomainError,
  ValidationError,
  toErrorVisualKind,
  toMultiplayerFieldTarget,
} from '@/model/errors';
import type { IAdedonhaUseCases } from '@/usecase/iAdedonhaUseCases';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import type { IMultiplayerEntryPreferenceUseCases } from '@/usecase/iMultiplayerEntryPreferenceUseCases';
import {
  useHostModerationViewModel,
} from '@/viewmodel/useHostModerationViewModel';
import {
  useProgressiveRequestViewModel,
  useSlowPendingFlag,
} from '@/viewmodel/useProgressiveRequestViewModel';

const ADEDONHA_STOP_COUNTDOWN_SECONDS = 5;
const PIN_COPIED_FEEDBACK_MS = 2_000;
const LOBBY_JOIN_FEEDBACK_MS = 3_000;
const TECHNICAL_CODE_REGEX = /\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b/;
const ROUND_SUBMISSION_CLOSED_MESSAGE = 'O tempo de envio desta rodada acabou.';
const AUTO_SUBMIT_RETRY_DELAY_MS = 600;
const DEFAULT_TIE_BREAK_CRITERION =
  'Desempate: maior pontuação → mais respostas únicas → mais gritos ADEDONHA!';

function rollbackAdedonhaRoom(
  current: AdedonhaRoom | null,
  previous: AdedonhaRoom
): AdedonhaRoom | null {
  if (!current || current.id !== previous.id) return current;
  if ((current.version ?? 0) > (previous.version ?? 0)) return current;
  return previous;
}

function formatAdedonhaError(err: unknown, fallback: string): string {
  if (!(err instanceof DomainError)) {
    return fallback;
  }
  const raw = err.message.trim();
  if (
    /conflict_phase/i.test(raw) ||
    (err instanceof ConflictError && /envio.*encerrado|outra fase/i.test(raw))
  ) {
    return ROUND_SUBMISSION_CLOSED_MESSAGE;
  }
  const withoutPrefix = raw
    .replace(/^\s*[A-Z]{2,}(?:_[A-Z0-9]+)+\s*:\s*/g, '')
    .trim();
  if (!withoutPrefix || TECHNICAL_CODE_REGEX.test(withoutPrefix)) {
    return fallback;
  }
  return withoutPrefix;
}

function buildRoundKey(targetRoom: AdedonhaRoom): string {
  return `${targetRoom.currentRound}:${targetRoom.currentLetter ?? ''}`;
}

function hasPlayerSubmittedForRound(
  targetRoom: AdedonhaRoom,
  playerId: string | null
): boolean {
  if (!playerId) return false;
  return targetRoom.submissions.some(
    (s) => s.roundNumber === targetRoom.currentRound && s.playerId === playerId
  );
}

export type AdedonhaPendingAction =
  | 'config'
  | 'columns'
  | 'remove_player'
  | 'spin'
  | 'stop'
  | 'finalize_stop'
  | 'doubt'
  | 'judge'
  | 'advance_tally'
  | 'next_round'
  | 'restart'
  | null;

export type AdedonhaState = {
  reduceMotion: boolean;
  room: AdedonhaRoom | null;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  hostNickname: string | null;
  nextHostNickname: string | null;
  moderatorLabel: string;
  hostTransferNotice: string | null;
  exitConfirmDescription: string;
  isRealtimeEnabled: boolean;
  savedNickname: string;
  savedRoomCode: string;
  isRestoringSession: boolean;
  loading: boolean;
  isLoadingVisible: boolean;
  isSlow: boolean;
  /** Jogada durante a partida passou de 4 s sem resposta do servidor. */
  isActionSlow: boolean;
  canRetry: boolean;
  pendingAction: AdedonhaPendingAction;
  isLobbySettingsOpen: boolean;
  pinCopied: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  errorFieldTarget: ErrorFieldTarget | null;
  connectionStatus: RoomConnectionStatus;
  roomClosedMessage: string | null;
  /** Sala encerrada no servidor: a tela some com as ações da partida. */
  isRoomClosed: boolean;
  availablePacks: AdedonhaPack[];
  selectedPacks: AdedonhaPack[];
  suggestedColumns: string[];
  availableLetters: string[];
  answers: Record<string, string>;
  fieldErrors: Record<string, string | null>;
  canTriggerAdedonha: boolean;
  secondsRemaining: number;
  stopLockSecondsRemaining: number;
  lostStopRaceWinner: string | null;
  incompleteColumnsOnStop: string[];
  submissionSyncStatus: AdedonhaSubmissionSyncStatus;
  submissionSyncError: string | null;
  submittedPlayersCount: number;
  missingTallyPlayers: AdedonhaPlayer[];
  currentTallyColumnName: string | null;
  currentColumnSubmissions: AdedonhaSubmission[];
  rankedPlayers: AdedonhaPlayer[];
  roundSummaryByPlayerId: Record<string, AdedonhaPlayerRoundSummary>;
  hasTie: boolean;
  tieBreakCriterion: string;
  lastJoinedPlayerName: string | null;
  recentlyJoinedPlayerIds: string[];
  awards: AdedonhaAwards;
  confirmingExit: boolean;
};

export type AdedonhaActions = {
  setReduceMotion: (enabled: boolean) => void;
  handleCreateRoom: (hostNickname: string) => Promise<boolean>;
  handleJoinRoom: (code: string, nickname: string) => Promise<boolean>;
  handleJoinDemoRoom: () => Promise<boolean>;
  handleOpenLobbySettings: () => void;
  handleCloseLobbySettings: () => void;
  handleCopyPin: () => void;
  handleRemovePlayer: (playerId: string) => Promise<void>;
  handleAddColumn: (columnName: string) => Promise<boolean>;
  handleRemoveColumn: (columnName: string) => Promise<void>;
  handleTogglePack: (pack: AdedonhaPack) => Promise<void>;
  handleUpdateConfig: (
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ) => Promise<void>;
  handleSpinRoulette: (preferredLetter?: string) => Promise<void>;
  handleChangeAnswer: (columnName: string, value: string) => void;
  handleTriggerAdedonha: () => Promise<void>;
  handleRetrySubmitAnswers: () => Promise<void>;
  handleFinalizeStopNow: () => Promise<void>;
  handleTimeOut: () => Promise<void>;
  handleRaiseDoubt: (submissionId: string) => Promise<void>;
  handleJudgeSubmission: (
    submissionId: string,
    verdict: AdedonhaTallyVerdict
  ) => Promise<void>;
  handleAdvanceTallyColumn: () => Promise<void>;
  handleAdvanceToNextRound: () => Promise<void>;
  handleRestartMatch: () => Promise<void>;
  handleGoToScoreboard: () => void;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleExitArena: () => void;
  handleReturnToEntry: () => void;
  /** "Tentar novamente" do aviso de sem conexão: reconecta o tempo real agora. */
  handleReconnect: () => void;
  handleDismissError: () => void;
  handleDismissHostTransferNotice: () => void;
  handleRetry: () => Promise<void>;
  handleCancelRequest: () => void;
  /** Roleta (issue #209): o rolo começou a girar. */
  handleRouletteSpin: () => void;
  /** Roleta (issue #209): o rolo travou na letra sorteada. */
  handleRouletteLock: () => void;
  /** Roleta (issue #209): a letra salta e explode em partículas. */
  handleLetterReveal: () => void;
};

/**
 * Durante a revelação da letra (#209) o prazo do servidor ainda está além da
 * duração da rodada: o cronômetro fica parado na duração cheia até a letra cair.
 */
function clampToRoundDuration(room: AdedonhaRoom, seconds: number): number {
  return room.phase === 'filling'
    ? Math.min(room.config.roundDurationSeconds, seconds)
    : seconds;
}

function computeSecondsRemaining(room: AdedonhaRoom): number {
  if (room.phaseEndsAt) {
    const endsAtMs = Date.parse(room.phaseEndsAt);
    if (!Number.isNaN(endsAtMs)) {
      return clampToRoundDuration(
        room,
        Math.max(0, Math.ceil((endsAtMs - Date.now()) / 1000))
      );
    }
  }
  if (room.phase === 'stop_countdown') {
    return ADEDONHA_STOP_COUNTDOWN_SECONDS;
  }
  return room.config.roundDurationSeconds;
}

function computeStopLockSecondsRemaining(room: AdedonhaRoom): number {
  if (room.phase !== 'filling') {
    return 0;
  }
  const unlockMs = resolveAdedonhaStopUnlockMs(room);
  if (unlockMs === null) {
    return 0;
  }
  const remaining = Math.max(0, Math.ceil((unlockMs - Date.now()) / 1000));
  return Math.min(ADEDONHA_MIN_STOP_ELAPSED_SECONDS, remaining);
}

export function useAdedonhaViewModel(
  useCase: IAdedonhaUseCases = adedonhaUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  entryPreferenceUseCase: IMultiplayerEntryPreferenceUseCases = multiplayerEntryPreferenceUseCases,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [AdedonhaState, AdedonhaActions] {
  const router = useRouter();

  const [reduceMotion, setReduceMotionState] = useState<boolean>(false);
  const [room, setRoom] = useState<AdedonhaRoom | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [requestState, requestActions] = useProgressiveRequestViewModel();
  const [pendingAction, setPendingAction] =
    useState<AdedonhaPendingAction>(null);
  const isActionSlow = useSlowPendingFlag(pendingAction !== null);
  const [isLobbySettingsOpen, setIsLobbySettingsOpen] =
    useState<boolean>(false);
  const [pinCopied, setPinCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [errorFieldTarget, setErrorFieldTarget] =
    useState<ErrorFieldTarget | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<RoomConnectionStatus>('connected');
  const [roomClosedMessage, setRoomClosedMessage] = useState<string | null>(
    null
  );
  // Sala cujo estado de conexão está sendo exibido; recarregar a mesma sala
  // não pode esconder um aviso de "sem conexão" ou "sala encerrada".
  const connectionRoomIdRef = useRef<string | null>(null);
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(90);
  const [stopLockSecondsRemaining, setStopLockSecondsRemaining] =
    useState<number>(0);
  const [lostStopRaceWinner, setLostStopRaceWinner] = useState<string | null>(
    null
  );
  const [submissionSyncStatus, setSubmissionSyncStatus] =
    useState<AdedonhaSubmissionSyncStatus>('idle');
  const [submissionSyncError, setSubmissionSyncError] = useState<string | null>(
    null
  );
  const [lastJoinedPlayerName, setLastJoinedPlayerName] = useState<
    string | null
  >(null);
  const [recentlyJoinedPlayerIds, setRecentlyJoinedPlayerIds] = useState<
    string[]
  >([]);
  const [savedNickname, setSavedNickname] = useState<string>('');
  const [savedRoomCode, setSavedRoomCode] = useState<string>('');
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(
    Boolean(entryPreferenceUseCase)
  );
  const hasAttemptedRestoreRef = useRef<boolean>(false);

  const clearSavedRoomPin = useCallback((): void => {
    setSavedRoomCode('');
    if (!entryPreferenceUseCase) return;
    void entryPreferenceUseCase.clearRoomPin('adedonha').catch(() => {
      // Limpeza best-effort: sessão em memória já foi invalidada.
    });
  }, [entryPreferenceUseCase]);

  const pendingActionRef = useRef<AdedonhaPendingAction>(null);
  const pinCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lobbyJoinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retrySubmitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const knownRoomIdForJoinRef = useRef<string | null>(null);
  const knownPlayerIdsRef = useRef<Set<string>>(new Set());
  const notifiedStopRoundKeyRef = useRef<string | null>(null);
  const notifiedStopTickKeyRef = useRef<string | null>(null);
  const notifiedVictoryMatchRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const lastRoundKeyRef = useRef<string | null>(null);
  const lastStopKeyRef = useRef<string | null>(null);
  const lastPhaseRef = useRef<AdedonhaPhase | null>(null);
  const submittedRoundKeyRef = useRef<string | null>(null);
  const inFlightSubmitRoundKeyRef = useRef<string | null>(null);
  const lastVersionRef = useRef<number>(-1);
  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;
  const roomRef = useRef<AdedonhaRoom | null>(null);
  roomRef.current = room;
  const secondsRemainingRef = useRef<number>(secondsRemaining);
  secondsRemainingRef.current = secondsRemaining;
  const currentPlayerIdRef = useRef<string | null>(currentPlayerId);
  currentPlayerIdRef.current = currentPlayerId;
  const hasLeftRoomRef = useRef<boolean>(false);

  const clearError = useCallback(() => {
    setError(null);
    setErrorVisualKind(null);
    setErrorFieldTarget(null);
  }, []);

  const applyError = useCallback(
    (
      err: unknown,
      fallback: string,
      overrideFieldTarget?: ErrorFieldTarget
    ) => {
      if (err instanceof DomainError && err.code === 'PLAYER_KICKED') {
        hasLeftRoomRef.current = true;
        currentPlayerIdRef.current = null;
        setRoom(null);
        setCurrentPlayerId(null);
        setIsLobbySettingsOpen(false);
        clearSavedRoomPin();
        setError('Você foi removido da sala pelo Moderador.');
        setErrorVisualKind('auth');
        setErrorFieldTarget('general');
        return;
      }
      const message = formatAdedonhaError(err, fallback);
      if (
        message === ROUND_SUBMISSION_CLOSED_MESSAGE &&
        roomRef.current?.phase === 'filling' &&
        secondsRemainingRef.current > 0
      ) {
        clearError();
        return;
      }
      setError(message);
      setErrorVisualKind(toErrorVisualKind(err));
      setErrorFieldTarget(
        overrideFieldTarget ?? toMultiplayerFieldTarget(err)
      );
    },
    [clearError, clearSavedRoomPin]
  );

  const setPending = useCallback((next: AdedonhaPendingAction) => {
    pendingActionRef.current = next;
    setPendingAction(next);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (pinCopiedTimeoutRef.current !== null) {
        clearTimeout(pinCopiedTimeoutRef.current);
      }
      if (retrySubmitTimeoutRef.current !== null) {
        clearTimeout(retrySubmitTimeoutRef.current);
      }
    };
  }, []);

  const resetSubmissionSync = useCallback(() => {
    submittedRoundKeyRef.current = null;
    inFlightSubmitRoundKeyRef.current = null;
    setSubmissionSyncStatus('idle');
    setSubmissionSyncError(null);
  }, []);

  const applyRoomState = useCallback(
    async (loadedRoom: AdedonhaRoom) => {
      const localId = await useCase.getLocalPlayerId(loadedRoom.id);
      const resolvedId = localId ?? loadedRoom.hostId;
      const roundKey = buildRoundKey(loadedRoom);
      hasLeftRoomRef.current = false;
      currentPlayerIdRef.current = resolvedId;
      setCurrentPlayerId(resolvedId);
      if (connectionRoomIdRef.current !== loadedRoom.id) {
        connectionRoomIdRef.current = loadedRoom.id;
        setConnectionStatus('connected');
        setRoomClosedMessage(null);
      }
      setRoom(loadedRoom);
      lastVersionRef.current = loadedRoom.version;
      setSecondsRemaining(computeSecondsRemaining(loadedRoom));
      setStopLockSecondsRemaining(computeStopLockSecondsRemaining(loadedRoom));
      setLostStopRaceWinner(null);
      lastRoundKeyRef.current = roundKey;
      if (hasPlayerSubmittedForRound(loadedRoom, resolvedId)) {
        submittedRoundKeyRef.current = roundKey;
        setSubmissionSyncStatus('confirmed');
        setSubmissionSyncError(null);
      } else if (
        loadedRoom.phase === 'stop_countdown' ||
        loadedRoom.phase === 'tally'
      ) {
        // Entrada tardia já na parada/apuração: não envia respostas em branco automaticamente (#191).
        resetSubmissionSync();
        submittedRoundKeyRef.current = roundKey;
      } else {
        resetSubmissionSync();
      }
    },
    [resetSubmissionSync, useCase]
  );

  // Recarregar a página/tela não pode "deslogar" da sala: com o PIN salvo e a
  // sessão persistida (token), recupera o snapshot e reassina o tempo real.
  useEffect(() => {
    if (!entryPreferenceUseCase) {
      setIsRestoringSession(false);
      return undefined;
    }
    if (hasAttemptedRestoreRef.current) return undefined;
    hasAttemptedRestoreRef.current = true;
    let active = true;

    const bootstrap = async (): Promise<void> => {
      try {
        let pref: Awaited<
          ReturnType<typeof entryPreferenceUseCase.getEntryPreference>
        >;
        try {
          pref = await entryPreferenceUseCase.getEntryPreference();
        } catch {
          if (active) setIsRestoringSession(false);
          return;
        }
        if (!active) return;
        if (pref.lastNickname) setSavedNickname(pref.lastNickname);
        const savedPin = pref.lastPinByGame.adedonha ?? '';
        if (!savedPin) {
          if (active) setIsRestoringSession(false);
          return;
        }
        setSavedRoomCode(savedPin);

        let localId: string | null = null;
        try {
          localId = await useCase.getLocalPlayerId(savedPin);
        } catch {
          localId = null;
        }
        if (!active) return;
        if (!localId) {
          if (active) setIsRestoringSession(false);
          return;
        }

        try {
          const restored = await useCase.getRoom(savedPin);
          if (!active) return;
          const belongs =
            restored.hostId === localId ||
            restored.players.some((player) => player.id === localId);
          if (!belongs) {
            await entryPreferenceUseCase.clearRoomPin('adedonha').catch(() => {});
            if (!active) return;
            setSavedRoomCode('');
            setError(
              'Sua sessão anterior não está mais ativa nesta sala. Entre novamente com o PIN ou crie outra sala.'
            );
            setErrorVisualKind('generic');
            setErrorFieldTarget('general');
            return;
          }
          await applyRoomState(restored);
        } catch (err: unknown) {
          if (!active) return;
          if (
            err instanceof DomainError &&
            (err.code === 'NOT_FOUND' || err.code === 'PLAYER_KICKED')
          ) {
            await entryPreferenceUseCase.clearRoomPin('adedonha').catch(() => {});
            if (!active) return;
            setSavedRoomCode('');
            setError(
              err.code === 'PLAYER_KICKED'
                ? err.message
                : 'Sua sala anterior foi encerrada. Crie uma nova ou entre com outro PIN.'
            );
            setErrorVisualKind(toErrorVisualKind(err));
            setErrorFieldTarget('general');
          } else {
            setError(
              'Não foi possível reconectar à sua sala anterior. Verifique sua internet e toque em "Entrar na Sala" para tentar novamente.'
            );
            setErrorVisualKind('connection');
            setErrorFieldTarget('general');
          }
        }
      } finally {
        if (active) setIsRestoringSession(false);
      }
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, [applyRoomState, entryPreferenceUseCase, useCase]);

  // Desfaz no servidor uma criação/entrada que a tela abandonou (Cancelar ou
  // timeout), evitando jogador "fantasma" e apelido bloqueado ao tentar de novo.
  const leaveAbandonedRoom = useCallback(
    async (abandonedRoom: AdedonhaRoom): Promise<void> => {
      const playerId = await useCase.getLocalPlayerId(abandonedRoom.id);
      if (playerId) {
        await useCase.leaveRoom(abandonedRoom.id, playerId);
      }
    },
    [useCase]
  );

  const handleCreateRoom = useCallback(
    async (hostNickname: string): Promise<boolean> => {
      clearError();
      const outcome = await requestActions.run(
        () => useCase.createRoom(hostNickname),
        {
          onLateSuccess: leaveAbandonedRoom,
          onSuccess: async (created) => {
            await applyRoomState(created);
            if (!entryPreferenceUseCase) return;
            void entryPreferenceUseCase
              .saveEntryPreference('adedonha', hostNickname, created.code)
              .then((pref) => {
                if (pref.lastNickname) setSavedNickname(pref.lastNickname);
                if (pref.lastPinByGame.adedonha) {
                  setSavedRoomCode(pref.lastPinByGame.adedonha);
                }
              })
              .catch(() => {});
          },
          onError: (err) => {
            applyError(
              err,
              'Não foi possível criar a sala da Adedonha. Tente novamente.'
            );
          },
        }
      );
      return outcome.status === 'success';
    },
    [applyError, applyRoomState, clearError, entryPreferenceUseCase, leaveAbandonedRoom, requestActions, useCase]
  );

  const handleJoinRoom = useCallback(
    async (code: string, nickname: string): Promise<boolean> => {
      clearError();
      const outcome = await requestActions.run(
        () => useCase.joinRoom(code, nickname),
        {
          onLateSuccess: leaveAbandonedRoom,
          onSuccess: async (joined) => {
            await applyRoomState(joined);
            if (!entryPreferenceUseCase) return;
            void entryPreferenceUseCase
              .saveEntryPreference('adedonha', nickname, joined.code)
              .then((pref) => {
                if (pref.lastNickname) setSavedNickname(pref.lastNickname);
                if (pref.lastPinByGame.adedonha) {
                  setSavedRoomCode(pref.lastPinByGame.adedonha);
                }
              })
              .catch(() => {});
          },
          onError: (err) => {
            applyError(
              err,
              'Não foi possível entrar na sala informada. Confira o PIN e tente novamente.'
            );
          },
        }
      );
      return outcome.status === 'success';
    },
    [applyError, applyRoomState, clearError, entryPreferenceUseCase, leaveAbandonedRoom, requestActions, useCase]
  );

  const handleJoinDemoRoom = useCallback(async (): Promise<boolean> => {
    clearError();
    const outcome = await requestActions.run(() => useCase.getRoom(), {
      onSuccess: async (demoRoom) => {
        await applyRoomState(demoRoom);
      },
      onError: (err) => {
        applyError(
          err,
          'Não foi possível carregar a partida de exemplo. Tente novamente.'
        );
      },
    });
    return outcome.status === 'success';
  }, [applyError, applyRoomState, clearError, requestActions, useCase]);

  useEffect(() => {
    if (!room?.id) return;
    const unsubscribe = useCase.subscribeToRoom(
      room.id,
      (updatedRoom) => {
        const trackedId = currentPlayerIdRef.current;
        if (
          !hasLeftRoomRef.current &&
          trackedId &&
          trackedId !== updatedRoom.hostId &&
          !updatedRoom.players.some((p) => p.id === trackedId)
        ) {
          hasLeftRoomRef.current = true;
          currentPlayerIdRef.current = null;
          setRoom(null);
          setCurrentPlayerId(null);
          setConnectionStatus('connected');
          setRoomClosedMessage(null);
          setIsLobbySettingsOpen(false);
          setError('Você foi removido da sala pelo Moderador.');
          setErrorVisualKind('auth');
          setErrorFieldTarget('general');
          return;
        }
        if (updatedRoom.version < lastVersionRef.current) {
          return;
        }
        lastVersionRef.current = updatedRoom.version;
        if (lastPhaseRef.current !== updatedRoom.phase) {
          lastPhaseRef.current = updatedRoom.phase;
          clearError();
        }
        const roundKey = buildRoundKey(updatedRoom);
        if (
          (updatedRoom.phase === 'roulette' || updatedRoom.phase === 'filling') &&
          lastRoundKeyRef.current !== roundKey
        ) {
          lastRoundKeyRef.current = roundKey;
          lastStopKeyRef.current = null;
          resetSubmissionSync();
          setLostStopRaceWinner(null);
          setAnswers({});
          setSecondsRemaining(computeSecondsRemaining(updatedRoom));
          setStopLockSecondsRemaining(
            computeStopLockSecondsRemaining(updatedRoom)
          );
        } else if (
          updatedRoom.phase === 'stop_countdown' &&
          lastStopKeyRef.current !== roundKey
        ) {
          lastStopKeyRef.current = roundKey;
          setSecondsRemaining(computeSecondsRemaining(updatedRoom));
          setStopLockSecondsRemaining(0);
        } else if (updatedRoom.phase === 'lobby') {
          lastRoundKeyRef.current = null;
          setAnswers({});
          resetSubmissionSync();
          setLostStopRaceWinner(null);
          setSecondsRemaining(computeSecondsRemaining(updatedRoom));
          setStopLockSecondsRemaining(0);
        } else if (updatedRoom.phase !== 'filling') {
          setStopLockSecondsRemaining(0);
        }
        if (hasPlayerSubmittedForRound(updatedRoom, trackedId)) {
          submittedRoundKeyRef.current = roundKey;
          setSubmissionSyncStatus('confirmed');
          setSubmissionSyncError(null);
        }
        if (updatedRoom.phase !== 'lobby') {
          setIsLobbySettingsOpen(false);
        }
        setRoom(updatedRoom);
      },
      (event: RoomConnectionEvent) => {
        if (event.status === 'closed') {
          setConnectionStatus('closed');
          setRoomClosedMessage(event.reason ?? null);
          setPending(null);
          return;
        }
        if (event.status === 'kicked') {
          hasLeftRoomRef.current = true;
          currentPlayerIdRef.current = null;
          setRoom(null);
          setCurrentPlayerId(null);
          setConnectionStatus('connected');
          setRoomClosedMessage(null);
          setIsLobbySettingsOpen(false);
          setPending(null);
          clearSavedRoomPin();
          setError(event.reason ?? 'Você foi removido da sala pelo Moderador.');
          setErrorVisualKind('auth');
          setErrorFieldTarget('general');
          return;
        }
        setConnectionStatus(event.status);
      }
    );
    return () => unsubscribe();
  }, [clearError, clearSavedRoomPin, resetSubmissionSync, room?.id, setPending, useCase]);

  const activePlayerId = currentPlayerId ?? room?.hostId ?? '';
  const activePlayerIdRef = useRef<string>(activePlayerId);
  activePlayerIdRef.current = activePlayerId;

  const submitAnswersWithRetry = useCallback(
    async (
      targetRoomId: string,
      targetRoundKey: string,
      isManualRetry = false
    ): Promise<AdedonhaRoom | null> => {
      const playerId = activePlayerIdRef.current;
      if (!playerId) return null;
      if (
        !isManualRetry &&
        (submittedRoundKeyRef.current === targetRoundKey ||
          inFlightSubmitRoundKeyRef.current === targetRoundKey)
      ) {
        return null;
      }

      inFlightSubmitRoundKeyRef.current = targetRoundKey;
      setSubmissionSyncStatus('sending');
      setSubmissionSyncError(null);

      const attemptSubmit = async (): Promise<AdedonhaRoom> => {
        const updated = await useCase.submitAnswers(
          targetRoomId,
          playerId,
          answersRef.current
        );
        return updated;
      };

      try {
        let updated: AdedonhaRoom;
        try {
          updated = await attemptSubmit();
        } catch (firstErr: unknown) {
          const isPermanent =
            firstErr instanceof ConflictError ||
            firstErr instanceof ValidationError;
          if (isPermanent || isManualRetry || !isMountedRef.current) {
            throw firstErr;
          }
          await new Promise<void>((resolve) => {
            retrySubmitTimeoutRef.current = setTimeout(() => {
              retrySubmitTimeoutRef.current = null;
              resolve();
            }, AUTO_SUBMIT_RETRY_DELAY_MS);
          });
          if (!isMountedRef.current) return null;
          const latestRoom = roomRef.current;
          if (
            !latestRoom ||
            latestRoom.id !== targetRoomId ||
            buildRoundKey(latestRoom) !== targetRoundKey
          ) {
            return null;
          }
          updated = await attemptSubmit();
        }

        if (!isMountedRef.current) return updated;
        submittedRoundKeyRef.current = targetRoundKey;
        setSubmissionSyncStatus('confirmed');
        setSubmissionSyncError(null);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
        return updated;
      } catch (err: unknown) {
        if (!isMountedRef.current) return null;
        const latestRoom = roomRef.current;
        if (
          latestRoom &&
          hasPlayerSubmittedForRound(latestRoom, activePlayerIdRef.current) &&
          buildRoundKey(latestRoom) === targetRoundKey
        ) {
          submittedRoundKeyRef.current = targetRoundKey;
          setSubmissionSyncStatus('confirmed');
          setSubmissionSyncError(null);
          return latestRoom;
        }
        setSubmissionSyncStatus('failed');
        setSubmissionSyncError(
          err instanceof DomainError
            ? err.message
            : 'Não foi possível confirmar o envio das suas respostas. Tente reenviar agora.'
        );
        return null;
      } finally {
        if (inFlightSubmitRoundKeyRef.current === targetRoundKey) {
          inFlightSubmitRoundKeyRef.current = null;
        }
      }
    },
    [useCase]
  );

  // Envio imediato ao entrar em stop_countdown (sem esperar os 5s) e dentro
  // da tolerância inicial de tally se o jogador ainda não tiver confirmado.
  useEffect(() => {
    if (!room) return;
    const roundKey = buildRoundKey(room);
    const shouldAutoSubmit =
      room.phase === 'stop_countdown' ||
      (room.phase === 'tally' &&
        !room.tallyLocked &&
        room.currentTallyColumnIndex === 0 &&
        !hasPlayerSubmittedForRound(room, activePlayerIdRef.current));

    if (!shouldAutoSubmit) return;
    if (
      submittedRoundKeyRef.current === roundKey ||
      inFlightSubmitRoundKeyRef.current === roundKey
    ) {
      return;
    }
    if (hasPlayerSubmittedForRound(room, activePlayerIdRef.current)) {
      submittedRoundKeyRef.current = roundKey;
      setSubmissionSyncStatus('confirmed');
      setSubmissionSyncError(null);
      return;
    }

    void submitAnswersWithRetry(room.id, roundKey, false);
  }, [
    room?.id,
    room?.phase,
    room?.currentRound,
    room?.currentLetter,
    room?.tallyLocked,
    room?.currentTallyColumnIndex,
    submitAnswersWithRetry,
  ]);

  const handleRetrySubmitAnswers = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom) return;
    await submitAnswersWithRetry(
      currentRoom.id,
      buildRoundKey(currentRoom),
      true
    );
  }, [submitAnswersWithRetry]);

  const handleTimeOut = useCallback(async () => {
    const currentRoom = roomRef.current;
    if (!currentRoom) return;
    const roundKey = buildRoundKey(currentRoom);
    try {
      setError(null);
      const isHost =
        !currentPlayerId || currentRoom.hostId === currentPlayerId;
      if (isHost) {
        if (currentRoom.phase === 'roulette') {
          const opened = await useCase.ensureRoundFillingOpen(currentRoom.id);
          lastVersionRef.current = Math.max(
            lastVersionRef.current,
            opened.version
          );
          setSecondsRemaining(computeSecondsRemaining(opened));
          setStopLockSecondsRemaining(computeStopLockSecondsRemaining(opened));
          setRoom(opened);
          if (opened.phase === 'filling') {
            return;
          }
        }
        const updated = await useCase.startTimeOutCountdown(
          currentRoom.id,
          activePlayerId,
          answersRef.current
        );
        if (hasPlayerSubmittedForRound(updated, activePlayerId)) {
          submittedRoundKeyRef.current = roundKey;
          setSubmissionSyncStatus('confirmed');
          setSubmissionSyncError(null);
        }
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setSecondsRemaining(computeSecondsRemaining(updated));
        setRoom(updated);
      } else {
        await submitAnswersWithRetry(currentRoom.id, roundKey, false);
      }
    } catch (err: unknown) {
      if (
        err instanceof ConflictError &&
        roomRef.current?.phase !== 'filling'
      ) {
        return;
      }
      applyError(
        err,
        'Não foi possível encerrar o tempo da rodada. Tente novamente.'
      );
    }
  }, [activePlayerId, applyError, currentPlayerId, submitAnswersWithRetry, useCase]);

  const handleFinalizeStopNow = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom || pendingActionRef.current) return;
    const roundKey = buildRoundKey(currentRoom);
    setPending('finalize_stop');
    try {
      clearError();
      if (
        submittedRoundKeyRef.current !== roundKey &&
        !hasPlayerSubmittedForRound(currentRoom, activePlayerId)
      ) {
        await submitAnswersWithRetry(currentRoom.id, roundKey, false);
      }
      const updated = await useCase.finalizeStopCountdown(currentRoom.id);
      lastVersionRef.current = Math.max(lastVersionRef.current, updated.version);
      setRoom(updated);
    } catch (err: unknown) {
      applyError(
        err,
        'Não foi possível iniciar a apuração da rodada. Tente novamente.'
      );
    } finally {
      setPending(null);
    }
  }, [activePlayerId, applyError, clearError, setPending, submitAnswersWithRetry, useCase]);

  const handleTimeOutRef = useRef(handleTimeOut);
  handleTimeOutRef.current = handleTimeOut;

  useEffect(() => {
    if (!room || room.phase !== 'filling') {
      setStopLockSecondsRemaining(0);
      return;
    }

    setStopLockSecondsRemaining(computeStopLockSecondsRemaining(room));
    const phaseEndsAtMs = room.phaseEndsAt ? Date.parse(room.phaseEndsAt) : NaN;
    const hasValidServerDeadline = !Number.isNaN(phaseEndsAtMs);

    if (hasValidServerDeadline) {
      const initial = Math.max(
        0,
        Math.ceil((phaseEndsAtMs - Date.now()) / 1000)
      );
      setSecondsRemaining(clampToRoundDuration(room, initial));
      if (initial <= 0) {
        void handleTimeOutRef.current();
        return;
      }
    }

    const timerId = setInterval(() => {
      setStopLockSecondsRemaining(computeStopLockSecondsRemaining(room));
      if (hasValidServerDeadline) {
        const remaining = Math.max(
          0,
          Math.ceil((phaseEndsAtMs - Date.now()) / 1000)
        );
        setSecondsRemaining(clampToRoundDuration(room, remaining));
        if (remaining <= 0) {
          clearInterval(timerId);
          void handleTimeOutRef.current();
        }
        return;
      }

      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          void handleTimeOutRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [
    room?.id,
    room?.phase,
    room?.phaseEndsAt,
    room?.stopAvailableAt,
    room?.config.roundDurationSeconds,
  ]);

  // Auto-recuperação caso `openRoundFilling` falhe após `spinAlphabetRoulette`
  // (ex.: escolha manual de letra em rede instável), evitando rodada congelada em 'roulette' (#189).
  useEffect(() => {
    if (!room || room.phase !== 'roulette') {
      return;
    }
    const isHost = !currentPlayerId || room.hostId === currentPlayerId;
    if (!isHost) {
      return;
    }

    const recoveryTimer = setTimeout(() => {
      if (pendingActionRef.current !== null) return;
      const latest = roomRef.current;
      if (!latest || latest.id !== room.id || latest.phase !== 'roulette') {
        return;
      }
      void useCase
        .ensureRoundFillingOpen(latest.id)
        .then((opened) => {
          if (!isMountedRef.current) return;
          lastVersionRef.current = Math.max(
            lastVersionRef.current,
            opened.version
          );
          setSecondsRemaining(computeSecondsRemaining(opened));
          setStopLockSecondsRemaining(computeStopLockSecondsRemaining(opened));
          setRoom(opened);
        })
        .catch(() => {
          // O próximo ciclo ou ação do host pode tentar novamente sem travar a tela.
        });
    }, 1200);

    return () => clearTimeout(recoveryTimer);
  }, [currentPlayerId, room?.hostId, room?.id, room?.phase, useCase]);

  useEffect(() => {
    if (!room || room.phase !== 'stop_countdown') {
      return;
    }

    const phaseEndsAtMs = room.phaseEndsAt ? Date.parse(room.phaseEndsAt) : NaN;
    const hasValidServerDeadline = !Number.isNaN(phaseEndsAtMs);

    const roundKey = buildRoundKey(room);
    const finalizeOnZero = () => {
      void (async () => {
        try {
          if (
            submittedRoundKeyRef.current !== roundKey &&
            !hasPlayerSubmittedForRound(room, activePlayerId)
          ) {
            await submitAnswersWithRetry(room.id, roundKey, false);
          }
          const isHost = !currentPlayerId || room.hostId === currentPlayerId;
          if (isHost) {
            const updated = await useCase.finalizeStopCountdown(room.id);
            lastVersionRef.current = Math.max(
              lastVersionRef.current,
              updated.version
            );
            setRoom(updated);
          }
        } catch (err: unknown) {
          if (
            err instanceof ConflictError &&
            roomRef.current?.phase !== 'stop_countdown'
          ) {
            return;
          }
          applyError(
            err,
            'Não foi possível encerrar a rodada automaticamente. Tente novamente.'
          );
        }
      })();
    };

    if (hasValidServerDeadline) {
      const initial = Math.max(
        0,
        Math.ceil((phaseEndsAtMs - Date.now()) / 1000)
      );
      setSecondsRemaining(initial);
      if (initial <= 0) {
        finalizeOnZero();
        return;
      }
    }

    const timerId = setInterval(() => {
      if (hasValidServerDeadline) {
        const remaining = Math.max(
          0,
          Math.ceil((phaseEndsAtMs - Date.now()) / 1000)
        );
        setSecondsRemaining(remaining);
        if (remaining <= 0) {
          clearInterval(timerId);
          finalizeOnZero();
        }
        return;
      }

      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          finalizeOnZero();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [activePlayerId, applyError, currentPlayerId, room?.id, room?.phase, room?.phaseEndsAt, room?.hostId, submitAnswersWithRetry, useCase]);

  const setReduceMotion = useCallback((enabled: boolean) => {
    setReduceMotionState(enabled);
  }, []);

  const handleOpenLobbySettings = useCallback(() => {
    setIsLobbySettingsOpen(true);
  }, []);

  const handleCloseLobbySettings = useCallback(() => {
    setIsLobbySettingsOpen(false);
  }, []);

  const handleCopyPin = useCallback(() => {
    const code = roomRef.current?.code;
    if (!code) return;
    try {
      const nav = (globalThis as {
        navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } };
      }).navigator;
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        void nav.clipboard.writeText(code).catch(() => {});
      }
    } catch {
      // Clipboard indisponível no ambiente atual.
    }
    setPinCopied(true);
    if (pinCopiedTimeoutRef.current !== null) {
      clearTimeout(pinCopiedTimeoutRef.current);
    }
    pinCopiedTimeoutRef.current = setTimeout(() => {
      pinCopiedTimeoutRef.current = null;
      setPinCopied(false);
    }, PIN_COPIED_FEEDBACK_MS);
  }, []);

  const handleRemovePlayer = useCallback(
    async (playerId: string): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const prevRoom = currentRoom;
      setPending('remove_player');
      setError(null);
      setRoom({
        ...currentRoom,
        players: currentRoom.players.filter((p) => p.id !== playerId),
      });
      try {
        const updated = await useCase.removePlayer(currentRoom.id, playerId);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(
          err,
          'Não foi possível remover o participante da sala. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, setPending, useCase]
  );

  const handleAddColumn = useCallback(
    async (columnName: string): Promise<boolean> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return false;
      const clean = columnName.trim();
      const prevRoom = currentRoom;
      setPending('columns');
      clearError();
      if (clean.length >= 2 && clean.length <= 40 && currentRoom.config.columns.length < 15) {
        setRoom({
          ...currentRoom,
          config: {
            ...currentRoom.config,
            columns: [...currentRoom.config.columns, clean],
          },
        });
      }
      try {
        const updated = await useCase.addColumn(currentRoom.id, columnName);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
        return true;
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(
          err,
          'Não foi possível adicionar a coluna. Tente novamente.',
          'columnName'
        );
        return false;
      } finally {
        setPending(null);
      }
    },
    [applyError, clearError, setPending, useCase]
  );

  const handleRemoveColumn = useCallback(
    async (columnName: string): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const prevRoom = currentRoom;
      setPending('columns');
      clearError();
      if (currentRoom.config.columns.length > 1) {
        setRoom({
          ...currentRoom,
          config: {
            ...currentRoom.config,
            columns: currentRoom.config.columns.filter((c) => c !== columnName),
          },
        });
      }
      try {
        const updated = await useCase.removeColumn(currentRoom.id, columnName);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(err, 'Não foi possível remover a coluna. Tente novamente.');
      } finally {
        setPending(null);
      }
    },
    [applyError, clearError, setPending, useCase]
  );

  const handleTogglePack = useCallback(
    async (pack: AdedonhaPack): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const prevRoom = currentRoom;
      const currentPacks: AdedonhaPack[] =
        currentRoom.config.selectedPacks &&
        currentRoom.config.selectedPacks.length > 0
          ? currentRoom.config.selectedPacks
          : DEFAULT_ADEDONHA_PACKS;
      setPending('config');
      setError(null);
      try {
        setRoom({
          ...currentRoom,
          config: {
            ...currentRoom.config,
            selectedPacks: contentPacks.toggleCategory(
              'adedonha',
              currentPacks,
              pack
            ),
          },
        });
        const updated = await useCase.togglePack(currentRoom.id, pack);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(
          err,
          'Não foi possível atualizar os pacotes da sala. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, contentPacks, setPending, useCase]
  );

  const handleUpdateConfig = useCallback(
    async (
      partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
    ): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const prevRoom = currentRoom;
      setPending('config');
      setError(null);
      setRoom({
        ...currentRoom,
        config: {
          ...currentRoom.config,
          ...partialConfig,
        },
      });
      if (partialConfig.roundDurationSeconds !== undefined) {
        setSecondsRemaining(partialConfig.roundDurationSeconds);
      }
      try {
        const updated = await useCase.updateConfig(
          currentRoom.id,
          partialConfig
        );
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
        if (partialConfig.roundDurationSeconds !== undefined) {
          setSecondsRemaining(partialConfig.roundDurationSeconds);
        }
      } catch (err: unknown) {
        const latestRoom = roomRef.current;
        if (
          latestRoom &&
          latestRoom.id === prevRoom.id &&
          (latestRoom.version ?? 0) > (prevRoom.version ?? 0)
        ) {
          setSecondsRemaining(computeSecondsRemaining(latestRoom));
        } else {
          setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
          setSecondsRemaining(computeSecondsRemaining(prevRoom));
        }
        applyError(
          err,
          'Não foi possível atualizar as configurações da sala. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, setPending, useCase]
  );

  const handleSpinRoulette = useCallback(
    async (preferredLetter?: string): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      setPending('spin');
      try {
        clearError();
        const updated = await useCase.spinRoulette(
          currentRoom.id,
          preferredLetter
        );
        lastRoundKeyRef.current = buildRoundKey(updated);
        lastStopKeyRef.current = null;
        resetSubmissionSync();
        setLostStopRaceWinner(null);
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setAnswers({});
        setIsLobbySettingsOpen(false);
        setSecondsRemaining(computeSecondsRemaining(updated));
        setStopLockSecondsRemaining(computeStopLockSecondsRemaining(updated));
        setRoom(updated);
      } catch (err: unknown) {
        applyError(
          err,
          'Não foi possível sortear a letra da rodada. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, clearError, setPending, useCase]
  );

  const handleChangeAnswer = useCallback(
    (columnName: string, value: string): void => {
      clearError();
      setAnswers((prev) => ({
        ...prev,
        [columnName]: value,
      }));
    },
    [clearError]
  );

  const handleTriggerAdedonha = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom || pendingActionRef.current) return;
    setPending('stop');
    try {
      clearError();
      const updated = await useCase.startStopCountdown(
        currentRoom.id,
        activePlayerId,
        answersRef.current
      );
      const roundKey = buildRoundKey(updated);
      const myNickname =
        updated.players.find((p) => p.id === activePlayerId)?.nickname ?? null;
      if (
        updated.stopTriggeredBy &&
        myNickname &&
        updated.stopTriggeredBy !== myNickname
      ) {
        setLostStopRaceWinner(updated.stopTriggeredBy);
      } else {
        setLostStopRaceWinner(null);
      }
      lastStopKeyRef.current = roundKey;
      submittedRoundKeyRef.current = roundKey;
      setSubmissionSyncStatus('confirmed');
      setSubmissionSyncError(null);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setSecondsRemaining(computeSecondsRemaining(updated));
      setStopLockSecondsRemaining(0);
      setRoom(updated);
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        const latest = await useCase.getRoom(currentRoom.id).catch(() => null);
        if (
          latest &&
          (latest.phase === 'stop_countdown' || latest.phase === 'tally')
        ) {
          const roundKey = buildRoundKey(latest);
          const myNickname =
            latest.players.find((p) => p.id === activePlayerId)?.nickname ??
            null;
          if (
            latest.stopTriggeredBy &&
            myNickname &&
            latest.stopTriggeredBy !== myNickname
          ) {
            setLostStopRaceWinner(latest.stopTriggeredBy);
          }
          lastVersionRef.current = Math.max(
            lastVersionRef.current,
            latest.version
          );
          setSecondsRemaining(computeSecondsRemaining(latest));
          setStopLockSecondsRemaining(0);
          setRoom(latest);
          if (!hasPlayerSubmittedForRound(latest, activePlayerId)) {
            void submitAnswersWithRetry(latest.id, roundKey, false);
          }
          return;
        }
      }
      applyError(
        err,
        'Não foi possível acionar o botão ADEDONHA! Tente novamente.'
      );
    } finally {
      setPending(null);
    }
  }, [activePlayerId, applyError, clearError, setPending, submitAnswersWithRetry, useCase]);

  const handleRaiseDoubt = useCallback(
    async (submissionId: string): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const voterId = currentPlayerId ?? currentRoom.hostId;
      const target = currentRoom.submissions.find((s) => s.id === submissionId);
      if (target && target.playerId === voterId) {
        setError('Você não pode levantar dúvida sobre a própria resposta.');
        setErrorVisualKind('validation');
        setErrorFieldTarget('general');
        return;
      }
      if (target && (target.doubtPlayerIds ?? []).includes(voterId)) {
        return;
      }

      const prevRoom = currentRoom;
      setPending('doubt');
      setError(null);
      setRoom({
        ...currentRoom,
        submissions: currentRoom.submissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                doubtCount: s.doubtCount + 1,
                doubtPlayerIds: [...(s.doubtPlayerIds ?? []), voterId],
              }
            : s
        ),
      });
      try {
        const updated = await useCase.raiseDoubt(
          currentRoom.id,
          submissionId,
          voterId
        );
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(
          err,
          'Não foi possível levantar dúvida sobre a resposta. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, currentPlayerId, setPending, useCase]
  );

  const handleJudgeSubmission = useCallback(
    async (
      submissionId: string,
      verdict: AdedonhaTallyVerdict
    ): Promise<void> => {
      const currentRoom = roomRef.current;
      if (!currentRoom || pendingActionRef.current) return;
      const prevRoom = currentRoom;
      const optimisticRoom = useCase.previewJudgeSubmission(
        currentRoom,
        submissionId,
        verdict
      );

      const target = currentRoom.submissions.find((s) => s.id === submissionId);

      setPending('judge');
      setError(null);
      setRoom(optimisticRoom);
      try {
        const updated = await useCase.judgeSubmission(
          currentRoom.id,
          submissionId,
          verdict,
          target?.answerText
        );
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackAdedonhaRoom(prev, prevRoom));
        applyError(
          err,
          'Não foi possível registrar o veredito do Moderador. Tente novamente.'
        );
      } finally {
        setPending(null);
      }
    },
    [applyError, setPending, useCase]
  );

  const handleAdvanceTallyColumn = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom || pendingActionRef.current) return;
    setPending('advance_tally');
    try {
      clearError();
      const updated = await useCase.advanceTallyColumn(currentRoom.id);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setRoom(updated);
    } catch (err: unknown) {
      applyError(
        err,
        'Não foi possível avançar para a próxima coluna. Tente novamente.'
      );
    } finally {
      setPending(null);
    }
  }, [applyError, clearError, setPending, useCase]);

  const handleAdvanceToNextRound = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom || pendingActionRef.current) return;
    setPending('next_round');
    try {
      clearError();
      const updated = await useCase.advanceToNextRound(currentRoom.id);
      lastRoundKeyRef.current = buildRoundKey(updated);
      lastStopKeyRef.current = null;
      resetSubmissionSync();
      setLostStopRaceWinner(null);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setAnswers({});
      setSecondsRemaining(computeSecondsRemaining(updated));
      setRoom(updated);
    } catch (err: unknown) {
      applyError(
        err,
        'Não foi possível iniciar a próxima rodada. Tente novamente.'
      );
    } finally {
      setPending(null);
    }
  }, [applyError, clearError, setPending, useCase]);

  const handleRestartMatch = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    if (!currentRoom || pendingActionRef.current) return;
    setPending('restart');
    try {
      clearError();
      const updated = await useCase.restartMatch(currentRoom.id);
      lastRoundKeyRef.current = `${updated.currentRound}:`;
      lastStopKeyRef.current = null;
      resetSubmissionSync();
      setLostStopRaceWinner(null);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setAnswers({});
      setIsLobbySettingsOpen(false);
      setSecondsRemaining(computeSecondsRemaining(updated));
      setRoom(updated);
    } catch (err: unknown) {
      applyError(err, 'Não foi possível reiniciar a partida. Tente novamente.');
    } finally {
      setPending(null);
    }
  }, [applyError, clearError, setPending, useCase]);

  const handleGoToScoreboard = useCallback((): void => {
    router.push('/scoreboard');
  }, [router]);

  const handleRequestExit = useCallback((): void => {
    setConfirmingExit(true);
  }, []);

  const handleCancelExit = useCallback((): void => {
    setConfirmingExit(false);
  }, []);

  const handleReturnToEntry = useCallback((): void => {
    requestActions.cancel();
    setConfirmingExit(false);
    hasLeftRoomRef.current = true;
    clearSavedRoomPin();
    setRoom(null);
    setCurrentPlayerId(null);
    currentPlayerIdRef.current = null;
    setConnectionStatus('connected');
    setRoomClosedMessage(null);
    setIsLobbySettingsOpen(false);
    setPending(null);
    clearError();
    resetSubmissionSync();
    setLostStopRaceWinner(null);
    setStopLockSecondsRemaining(0);
    setAnswers({});
  }, [clearError, clearSavedRoomPin, requestActions, resetSubmissionSync, setPending]);

  const handleReconnect = useCallback((): void => {
    if (!room?.id) return;
    useCase.reconnectToRoom(room.id);
  }, [room?.id, useCase]);

  const handleExitArena = useCallback((): void => {
    requestActions.cancel();
    setConfirmingExit(false);
    hasLeftRoomRef.current = true;
    clearSavedRoomPin();
    if (room?.id && activePlayerId) {
      void useCase.leaveRoom(room.id, activePlayerId).catch(() => {
        // Falha transitória na saída não impede retorno ao Hub.
      });
    }
    setRoom(null);
    setCurrentPlayerId(null);
    currentPlayerIdRef.current = null;
    setConnectionStatus('connected');
    setRoomClosedMessage(null);
    setIsLobbySettingsOpen(false);
    setPending(null);
    clearError();
    resetSubmissionSync();
    setLostStopRaceWinner(null);
    setStopLockSecondsRemaining(0);
    setAnswers({});
    router.replace('/hub');
  }, [activePlayerId, clearError, clearSavedRoomPin, requestActions, resetSubmissionSync, room?.id, router, setPending, useCase]);

  // Sons e vibração da Roleta Expressiva (issue #209); falhas de áudio nunca travam a partida.
  const handleRouletteSpin = useCallback((): void => {
    void gameFeedback.notifyRouletteSpin().catch(() => undefined);
  }, [gameFeedback]);

  const handleRouletteLock = useCallback((): void => {
    void gameFeedback.notifyRouletteLock({ reduceMotion }).catch(() => undefined);
  }, [gameFeedback, reduceMotion]);

  const handleLetterReveal = useCallback((): void => {
    void gameFeedback.notifyLetterReveal().catch(() => undefined);
  }, [gameFeedback]);

  const handleCancelRequest = useCallback((): void => {
    requestActions.cancel();
    clearError();
  }, [clearError, requestActions]);

  const handleRetry = useCallback(async (): Promise<void> => {
    if (!room) {
      if (requestState.canRetry) {
        clearError();
        await requestActions.retry();
        return;
      }
      clearError();
      return;
    }
    clearError();
    await requestActions.run(() => useCase.getRoom(room.id), {
      onSuccess: async (refreshed) => {
        await applyRoomState(refreshed);
      },
      onError: (err) => {
        applyError(
          err,
          'Não foi possível reconectar à sala da Adedonha. Verifique sua internet e tente novamente.'
        );
      },
    });
  }, [applyError, applyRoomState, clearError, requestActions, requestState.canRetry, room, useCase]);

  const [availablePacks] = useState<AdedonhaPack[]>(() =>
    contentPacks.listCategories('adedonha')
  );
  const selectedPacks: AdedonhaPack[] = useMemo(
    () =>
      room?.config.selectedPacks && room.config.selectedPacks.length > 0
        ? room.config.selectedPacks
        : DEFAULT_ADEDONHA_PACKS,
    [room?.config.selectedPacks]
  );
  const suggestedColumns = useMemo(
    () => useCase.getSuggestedColumns(selectedPacks),
    [selectedPacks, useCase]
  );
  const availableLetters = useMemo(
    () => (room ? useCase.getAvailableLetters(room) : []),
    [room, useCase]
  );
  const isCurrentPlayerHost = Boolean(
    room && (!currentPlayerId || room.hostId === currentPlayerId)
  );
  const [hostModerationState, hostModerationActions] =
    useHostModerationViewModel({
      room,
      isCurrentPlayerHost,
      defaultExitDescription:
        'A rodada continua para os outros jogadores da sala.',
    });

  const fieldErrors: Record<string, string | null> = useMemo(() => {
    const next: Record<string, string | null> = {};
    if (room) {
      for (const col of room.config.columns) {
        next[col] = useCase.validateAnswerInitial(
          answers[col] ?? '',
          room.currentLetter
        );
      }
    }
    return next;
  }, [answers, room, useCase]);

  const canTriggerAdedonha = useMemo(
    () =>
      room && stopLockSecondsRemaining === 0
        ? useCase.canTriggerStop(
            room.config.columns,
            answers,
            room.currentLetter
          )
        : false,
    [answers, room, stopLockSecondsRemaining, useCase]
  );

  const incompleteColumnsOnStop: string[] = useMemo(() => {
    if (!room) return [];
    return room.config.columns.filter(
      (col) =>
        (answers[col] ?? '').trim().length < 2 || fieldErrors[col] !== null
    );
  }, [answers, fieldErrors, room]);

  const currentTallyColumnName: string | null = room
    ? room.config.columns[room.currentTallyColumnIndex] ?? null
    : null;

  const {
    currentColumnSubmissions,
    submittedPlayersCount,
    missingTallyPlayers,
  } = useMemo(() => {
    if (!room) {
      return {
        currentColumnSubmissions: [] as AdedonhaSubmission[],
        submittedPlayersCount: 0,
        missingTallyPlayers: [] as AdedonhaPlayer[],
      };
    }
    const activePlayerIds = new Set(room.players.map((p) => p.id));
    const submittedIds = new Set<string>();
    const columnSubs: AdedonhaSubmission[] = [];
    for (const sub of room.submissions) {
      if (sub.roundNumber !== room.currentRound) continue;
      if (activePlayerIds.has(sub.playerId)) {
        submittedIds.add(sub.playerId);
      }
      if (currentTallyColumnName && sub.columnName === currentTallyColumnName) {
        columnSubs.push(sub);
      }
    }
    const missing = room.players.filter((p) => !submittedIds.has(p.id));
    return {
      currentColumnSubmissions: columnSubs,
      submittedPlayersCount: submittedIds.size,
      missingTallyPlayers: missing,
    };
  }, [currentTallyColumnName, room]);

  const roundStandings: AdedonhaRoundStandings = useMemo(
    () =>
      room
        ? useCase.getRoundStandings(room)
        : {
            rankedPlayers: [],
            summaryByPlayerId: {},
            hasTie: false,
            tieBreakCriterion: DEFAULT_TIE_BREAK_CRITERION,
          },
    [room, useCase]
  );
  const rankedPlayers: AdedonhaPlayer[] = roundStandings.rankedPlayers;

  // Rastreia entradas de novos participantes no lobby (#223) com toast e destaque breves.
  useEffect(() => {
    if (!room) {
      knownRoomIdForJoinRef.current = null;
      knownPlayerIdsRef.current = new Set();
      setLastJoinedPlayerName(null);
      setRecentlyJoinedPlayerIds([]);
      return;
    }

    const currentIds = new Set(room.players.map((p) => p.id));
    if (knownRoomIdForJoinRef.current !== room.id) {
      knownRoomIdForJoinRef.current = room.id;
      knownPlayerIdsRef.current = currentIds;
      setLastJoinedPlayerName(null);
      setRecentlyJoinedPlayerIds([]);
      return;
    }

    const newlyJoined = room.players.filter(
      (p) => !knownPlayerIdsRef.current.has(p.id)
    );
    knownPlayerIdsRef.current = currentIds;

    if (newlyJoined.length > 0 && room.phase === 'lobby') {
      const latest = newlyJoined[newlyJoined.length - 1];
      setLastJoinedPlayerName(latest.nickname);
      setRecentlyJoinedPlayerIds(newlyJoined.map((p) => p.id));
      if (lobbyJoinTimeoutRef.current !== null) {
        clearTimeout(lobbyJoinTimeoutRef.current);
      }
      lobbyJoinTimeoutRef.current = setTimeout(() => {
        lobbyJoinTimeoutRef.current = null;
        if (!isMountedRef.current) return;
        setLastJoinedPlayerName(null);
        setRecentlyJoinedPlayerIds([]);
      }, LOBBY_JOIN_FEEDBACK_MS);
    }
  }, [room]);

  // Sons e vibrações nos momentos decisivos da Adedonha (#223): grito, tique final e pódio.
  useEffect(() => {
    if (!room) {
      notifiedStopRoundKeyRef.current = null;
      notifiedStopTickKeyRef.current = null;
      notifiedVictoryMatchRef.current = false;
      return;
    }

    const roundKey = buildRoundKey(room);
    if (room.phase === 'stop_countdown') {
      if (notifiedStopRoundKeyRef.current !== roundKey) {
        notifiedStopRoundKeyRef.current = roundKey;
        void gameFeedback
          .notifyAdedonhaStop({ reduceMotion })
          .catch(() => undefined);
      }
      if (secondsRemaining >= 1 && secondsRemaining <= 3) {
        const tickKey = `${roundKey}:${secondsRemaining}`;
        if (notifiedStopTickKeyRef.current !== tickKey) {
          notifiedStopTickKeyRef.current = tickKey;
          void gameFeedback
            .notifyAdedonhaStopTick(secondsRemaining, { reduceMotion })
            .catch(() => undefined);
        }
      }
    }

    if (room.phase === 'finished') {
      if (!notifiedVictoryMatchRef.current) {
        notifiedVictoryMatchRef.current = true;
        void gameFeedback
          .notifyAdedonhaVictory({ reduceMotion })
          .catch(() => undefined);
      }
    } else {
      notifiedVictoryMatchRef.current = false;
    }
  }, [gameFeedback, reduceMotion, room, secondsRemaining]);

  useEffect(
    () => () => {
      if (lobbyJoinTimeoutRef.current !== null) {
        clearTimeout(lobbyJoinTimeoutRef.current);
        lobbyJoinTimeoutRef.current = null;
      }
    },
    []
  );

  const awards: AdedonhaAwards = useMemo(
    () =>
      room
        ? useCase.getAwards(room)
        : {
            generalChampion: null,
            fastestHand: null,
            rareVocabulary: null,
          },
    [room, useCase]
  );

  const visibleError =
    error === ROUND_SUBMISSION_CLOSED_MESSAGE &&
    room?.phase === 'filling' &&
    secondsRemaining > 0
      ? null
      : error;

  const state: AdedonhaState = {
    reduceMotion,
    room,
    currentPlayerId,
    isCurrentPlayerHost,
    hostNickname: hostModerationState.hostNickname,
    nextHostNickname: hostModerationState.nextHostNickname,
    moderatorLabel: hostModerationState.moderatorLabel,
    hostTransferNotice: hostModerationState.hostTransferNotice,
    exitConfirmDescription: hostModerationState.exitConfirmDescription,
    isRealtimeEnabled: isOnlineMultiplayerEnabled,
    savedNickname,
    savedRoomCode,
    isRestoringSession,
    loading: requestState.isRunning,
    isLoadingVisible: requestState.isLoadingVisible,
    isSlow: requestState.isSlow,
    isActionSlow,
    canRetry: requestState.canRetry,
    pendingAction,
    isLobbySettingsOpen,
    pinCopied,
    error: visibleError,
    errorVisualKind: visibleError ? errorVisualKind : null,
    errorFieldTarget: visibleError ? errorFieldTarget : null,
    connectionStatus,
    roomClosedMessage,
    isRoomClosed: connectionStatus === 'closed',
    availablePacks,
    selectedPacks,
    suggestedColumns,
    availableLetters,
    answers,
    fieldErrors,
    canTriggerAdedonha,
    secondsRemaining,
    stopLockSecondsRemaining,
    lostStopRaceWinner,
    incompleteColumnsOnStop,
    submissionSyncStatus,
    submissionSyncError,
    submittedPlayersCount,
    missingTallyPlayers,
    currentTallyColumnName,
    currentColumnSubmissions,
    rankedPlayers,
    roundSummaryByPlayerId: roundStandings.summaryByPlayerId,
    hasTie: roundStandings.hasTie,
    tieBreakCriterion: roundStandings.tieBreakCriterion,
    lastJoinedPlayerName,
    recentlyJoinedPlayerIds,
    awards,
    confirmingExit,
  };

  const actions: AdedonhaActions = {
    setReduceMotion,
    handleCreateRoom,
    handleJoinRoom,
    handleJoinDemoRoom,
    handleOpenLobbySettings,
    handleCloseLobbySettings,
    handleCopyPin,
    handleRemovePlayer,
    handleAddColumn,
    handleRemoveColumn,
    handleTogglePack,
    handleUpdateConfig,
    handleSpinRoulette,
    handleChangeAnswer,
    handleTriggerAdedonha,
    handleRetrySubmitAnswers,
    handleFinalizeStopNow,
    handleTimeOut,
    handleRaiseDoubt,
    handleJudgeSubmission,
    handleAdvanceTallyColumn,
    handleAdvanceToNextRound,
    handleRestartMatch,
    handleGoToScoreboard,
    handleRequestExit,
    handleCancelExit,
    handleExitArena,
    handleReturnToEntry,
    handleReconnect,
    handleDismissError: clearError,
    handleDismissHostTransferNotice:
      hostModerationActions.handleDismissHostTransferNotice,
    handleRetry,
    handleCancelRequest,
    handleRouletteSpin,
    handleRouletteLock,
    handleLetterReveal,
  };

  return [state, actions];
}
