import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  desenhoUseCases,
  gameFeedbackUseCases,
  isOnlineMultiplayerEnabled,
  multiplayerEntryPreferenceUseCases,
} from '@/di/container';
import type {
  DesenhoCategory,
  DrawingElement,
  DrawingElementDraft,
  DrawingFillMode,
  DrawingPenColorId,
  DrawingStrokeWidthId,
  DrawingToolId,
} from '@/model/entities/drawingChallenge';
import type {
  ErrorFieldTarget,
  ErrorVisualKind,
} from '@/model/entities/errorFeedback';
import type {
  DesenhoAwards,
  DesenhoGuess,
  DesenhoPlayer,
  DesenhoRoom,
  DesenhoTurnDuration,
  RoomConnectionEvent,
  RoomConnectionStatus,
  DesenhoTurnEndReason,
} from '@/model/entities/multiplayerSession';
import {
  DomainError,
  ValidationError,
  toErrorVisualKind,
  toMultiplayerFieldTarget,
} from '@/model/errors';
import {
  DESENHO_INACTIVITY_SKIP_SECONDS,
  DESENHO_INACTIVITY_WARNING_SECONDS,
  type IDesenhoUseCases,
} from '@/usecase/iDesenhoUseCases';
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

export const DESENHO_THEME_INITIAL_SECONDS = 5;
export const DESENHO_THEME_PEEK_SECONDS = 3;
export const DESENHO_NUDGE_COOLDOWN_MS = 5000;
const PIN_COPIED_FEEDBACK_MS = 2_000;

function rollbackDesenhoRoom(
  current: DesenhoRoom | null,
  previous: DesenhoRoom
): DesenhoRoom | null {
  if (!current || current.id !== previous.id) return current;
  if ((current.version ?? 0) > (previous.version ?? 0)) return current;
  return previous;
}

export type DesenhoGuessFeedbackTone = 'success' | 'warning' | 'info' | 'error';

export type DesenhoPendingAction =
  | 'starting_match'
  | 'submitting_guess'
  | 'advancing_turn'
  | 'restarting_lobby'
  | null;

export type DesenhoState = {
  room: DesenhoRoom | null;
  currentPlayerId: string | null;
  currentPlayer: DesenhoPlayer | null;
  currentDrawer: DesenhoPlayer | null;
  isCurrentPlayerHost: boolean;
  hostNickname: string | null;
  nextHostNickname: string | null;
  moderatorLabel: string;
  hostTransferNotice: string | null;
  exitConfirmDescription: string;
  isCurrentPlayerDrawer: boolean;
  isRealtimeEnabled: boolean;
  savedNickname: string;
  savedRoomCode: string;
  isRestoringSession: boolean;
  reduceMotion: boolean;
  secondsRemaining: number;
  isTurnTimeExpired: boolean;
  isGuessClosed: boolean;
  themeBannerSecondsLeft: number;
  isThemeBannerVisible: boolean;
  isPeekingTheme: boolean;
  isCanvasExpanded: boolean;
  hasDrawerStarted: boolean;
  isDrawerInactiveWarning: boolean;
  isNudgeOnCooldown: boolean;
  nudgeNotice: string | null;
  selectedTool: DrawingToolId;
  selectedFillMode: DrawingFillMode;
  selectedColor: DrawingPenColorId;
  selectedWidth: DrawingStrokeWidthId;
  canRedo: boolean;
  guessDraft: string;
  guessFeedback: string | null;
  guessFeedbackTone: DesenhoGuessFeedbackTone | null;
  rankedPlayers: DesenhoPlayer[];
  awards: DesenhoAwards;
  confirmingExit: boolean;
  isLobbySettingsOpen: boolean;
  pinCopied: boolean;
  pendingAction: DesenhoPendingAction;
  loading: boolean;
  isLoadingVisible: boolean;
  isSlow: boolean;
  /** Jogada durante a partida passou de 4 s sem resposta do servidor. */
  isActionSlow: boolean;
  canRetry: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  errorFieldTarget: ErrorFieldTarget | null;
  connectionStatus: RoomConnectionStatus;
  roomClosedMessage: string | null;
  /** Sala encerrada no servidor: a tela some com as ações da partida. */
  isRoomClosed: boolean;
  availableCategories: DesenhoCategory[];
  categoryWarning: string | null;
};

export type DesenhoActions = {
  handleSetReduceMotion: (enabled: boolean) => void;
  handleCreateRoom: (hostNickname: string) => Promise<boolean>;
  handleJoinRoom: (code: string, nickname: string) => Promise<boolean>;
  handleJoinDemoRoom: () => Promise<boolean>;
  handleOpenLobbySettings: () => void;
  handleCloseLobbySettings: () => void;
  handleCopyPin: () => void;
  handleSelectDuration: (seconds: DesenhoTurnDuration) => Promise<void>;
  handleSelectRounds: (rounds: number) => Promise<void>;
  handleToggleCategory: (category: DesenhoCategory) => Promise<void>;
  handleStartMatch: () => Promise<void>;
  handleSelectTool: (tool: DrawingToolId) => void;
  handleSelectFillMode: (fillMode: DrawingFillMode) => void;
  handleSelectColor: (colorId: DrawingPenColorId) => void;
  handleSelectWidth: (widthId: DrawingStrokeWidthId) => void;
  handleCompleteElement: (draft: DrawingElementDraft) => Promise<void>;
  handleUndoElement: () => Promise<void>;
  handleRedoElement: () => Promise<void>;
  handleClearCanvas: () => Promise<void>;
  handlePeekWord: () => void;
  handleChangeGuessDraft: (text: string) => void;
  handleSubmitGuess: () => Promise<void>;
  handleNudgeDrawer: () => Promise<void>;
  handleTick: () => void;
  handleFinishTurn: (reason?: DesenhoTurnEndReason) => Promise<void>;
  handleAdvanceTurn: () => Promise<void>;
  handleRestartLobby: () => Promise<void>;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleConfirmExit: () => Promise<void>;
  handleReturnToEntry: () => void;
  /** "Tentar novamente" do aviso de sem conexão: reconecta o tempo real agora. */
  handleReconnect: () => void;
  handleDismissError: () => void;
  handleDismissHostTransferNotice: () => void;
  handleRetry: () => Promise<void>;
  handleCancelRequest: () => void;
};

const EMPTY_AWARDS: DesenhoAwards = {
  generalChampion: null,
  bestArtist: null,
  eagleEye: null,
};

function toElementDraft(element: DrawingElement): DrawingElementDraft {
  if (element.tool === 'freehand') {
    return {
      tool: 'freehand',
      points: element.points.map((p) => ({ x: p.x, y: p.y })),
      colorId: element.colorId,
      widthId: element.widthId,
    };
  }
  if (element.tool === 'eraser') {
    return {
      tool: 'eraser',
      points: element.points.map((p) => ({ x: p.x, y: p.y })),
      widthId: element.widthId,
    };
  }
  return {
    tool: element.tool,
    start: { x: element.start.x, y: element.start.y },
    end: { x: element.end.x, y: element.end.y },
    fillMode: element.fillMode,
    colorId: element.colorId,
    widthId: element.widthId,
  };
}

function buildOptimisticElement(
  id: string,
  draft: DrawingElementDraft
): DrawingElement {
  if (draft.tool === 'freehand') {
    return {
      id,
      tool: 'freehand',
      points: draft.points.map((p) => ({ x: p.x, y: p.y })),
      colorId: draft.colorId,
      widthId: draft.widthId,
    };
  }
  if (draft.tool === 'eraser') {
    return {
      id,
      tool: 'eraser',
      points: draft.points.map((p) => ({ x: p.x, y: p.y })),
      widthId: draft.widthId,
    };
  }
  return {
    id,
    tool: draft.tool,
    start: { x: draft.start.x, y: draft.start.y },
    end: { x: draft.end.x, y: draft.end.y },
    fillMode: draft.tool === 'line' ? 'stroke' : draft.fillMode,
    colorId: draft.colorId,
    widthId: draft.widthId,
  };
}

function computeSecondsFromEndsAt(
  phaseEndsAt: string | null,
  fallbackSeconds: number,
  clockOffsetMs = 0,
  maxSeconds = fallbackSeconds
): number {
  if (!phaseEndsAt) {
    return fallbackSeconds;
  }
  const endsAtMs = Date.parse(phaseEndsAt);
  if (Number.isNaN(endsAtMs)) {
    return fallbackSeconds;
  }
  const diffMs = endsAtMs - (Date.now() + clockOffsetMs);
  const rawSeconds = Math.max(0, Math.ceil(diffMs / 1000));
  return Math.min(maxSeconds, rawSeconds);
}

function isDrawingTurnExpired(
  room: DesenhoRoom | null,
  secondsRemaining: number
): boolean {
  if (!room || room.phase !== 'drawing') {
    return false;
  }
  return (
    secondsRemaining <= 0 ||
    (room.phaseEndsAt !== null &&
      Date.now() >= new Date(room.phaseEndsAt).getTime())
  );
}

export function useDesenhoViewModel(
  useCase: IDesenhoUseCases = desenhoUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  entryPreferenceUseCase: IMultiplayerEntryPreferenceUseCases = multiplayerEntryPreferenceUseCases,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [DesenhoState, DesenhoActions] {
  const router = useRouter();

  const [room, setRoom] = useState<DesenhoRoom | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [reduceMotion, setReduceMotionState] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(90);
  const [syncedTurnKey, setSyncedTurnKey] = useState<string | null>(null);
  const [themeBannerSecondsLeft, setThemeBannerSecondsLeft] =
    useState<number>(0);
  const [isPeekingTheme, setIsPeekingTheme] = useState<boolean>(false);

  const [selectedTool, setSelectedTool] = useState<DrawingToolId>('freehand');
  const [selectedFillMode, setSelectedFillMode] =
    useState<DrawingFillMode>('stroke');
  const [selectedColor, setSelectedColor] = useState<DrawingPenColorId>('ink');
  const [selectedWidth, setSelectedWidth] =
    useState<DrawingStrokeWidthId>('thin');
  const [redoStack, setRedoStack] = useState<DrawingElement[]>([]);

  const [guessDraft, setGuessDraft] = useState<string>('');
  const [guessFeedback, setGuessFeedback] = useState<string | null>(null);
  const [guessFeedbackTone, setGuessFeedbackTone] =
    useState<DesenhoGuessFeedbackTone | null>(null);
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);
  const [isLobbySettingsOpen, setIsLobbySettingsOpen] =
    useState<boolean>(false);
  const [pinCopied, setPinCopied] = useState<boolean>(false);
  const [pendingAction, setPendingAction] =
    useState<DesenhoPendingAction>(null);
  const isActionSlow = useSlowPendingFlag(pendingAction !== null);
  const [requestState, requestActions] = useProgressiveRequestViewModel();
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
  const [availableCategories] = useState<DesenhoCategory[]>(() =>
    contentPacks.listCategories('desenho')
  );
  const [categoryWarning, setCategoryWarning] = useState<string | null>(null);
  const [savedNickname, setSavedNickname] = useState<string>('');
  const [savedRoomCode, setSavedRoomCode] = useState<string>('');
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(
    Boolean(entryPreferenceUseCase)
  );
  const hasAttemptedRestoreRef = useRef<boolean>(false);

  const clearSavedRoomPin = useCallback((): void => {
    setSavedRoomCode('');
    if (!entryPreferenceUseCase) return;
    void entryPreferenceUseCase.clearRoomPin('desenho').catch(() => {
      // Limpeza best-effort: sessão em memória já foi invalidada.
    });
  }, [entryPreferenceUseCase]);

  const [nudgeNotice, setNudgeNotice] = useState<string | null>(null);
  const [isNudgeOnCooldown, setIsNudgeOnCooldown] = useState<boolean>(false);

  const previousSecondsRef = useRef<number>(secondsRemaining);
  const lastTurnKeyRef = useRef<string | null>(null);
  const timedOutTurnKeyRef = useRef<string | null>(null);
  const drawerAlertedTurnKeyRef = useRef<string | null>(null);
  const inactivityWarnedTurnKeyRef = useRef<string | null>(null);
  const inactivitySkippedTurnKeyRef = useRef<string | null>(null);
  const lastSeenNudgeCountRef = useRef<number>(0);
  const nudgeCooldownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const pinCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const reduceMotionRef = useRef<boolean>(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const lastVersionRef = useRef<number>(-1);
  const roomRef = useRef<DesenhoRoom | null>(room);
  roomRef.current = room;
  const currentPlayerIdRef = useRef<string | null>(currentPlayerId);
  currentPlayerIdRef.current = currentPlayerId;
  const pendingActionRef = useRef<DesenhoPendingAction>(null);
  const hasLeftRoomRef = useRef<boolean>(false);
  const pendingElementsRef = useRef<DrawingElement[]>([]);
  const pendingGuessesRef = useRef<DesenhoGuess[]>([]);
  const optimisticCounterRef = useRef<number>(0);
  const clockOffsetMsRef = useRef<number>(0);

  const syncClockOffset = useCallback((incoming: DesenhoRoom) => {
    if (!incoming.serverNow) {
      return;
    }
    const serverMs = Date.parse(incoming.serverNow);
    if (!Number.isNaN(serverMs)) {
      clockOffsetMsRef.current = serverMs - Date.now();
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setErrorVisualKind(null);
    setErrorFieldTarget(null);
  }, []);

  const applyError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof DomainError && err.code === 'PLAYER_KICKED') {
        hasLeftRoomRef.current = true;
        currentPlayerIdRef.current = null;
        setRoom(null);
        setCurrentPlayerId(null);
        clearSavedRoomPin();
        setError('Você foi removido da sala pelo Moderador.');
        setErrorVisualKind('auth');
        setErrorFieldTarget('general');
        return;
      }
      const message = err instanceof DomainError ? err.message : fallback;
      setError(message);
      setErrorVisualKind(toErrorVisualKind(err));
      setErrorFieldTarget(toMultiplayerFieldTarget(err));
    },
    [clearSavedRoomPin]
  );

  const startPendingAction = useCallback(
    (action: Exclude<DesenhoPendingAction, null>): boolean => {
      if (pendingActionRef.current !== null) {
        return false;
      }
      pendingActionRef.current = action;
      setPendingAction(action);
      return true;
    },
    []
  );

  const clearPendingAction = useCallback(() => {
    pendingActionRef.current = null;
    setPendingAction(null);
  }, []);

  const roomId = room?.id ?? null;
  const roomPhase = room?.phase ?? null;
  const roomPhaseEndsAt = room?.phaseEndsAt ?? null;
  const roomTurnDuration = room?.config.turnDurationSeconds ?? 90;

  const mergePendingElements = useCallback(
    (incoming: DesenhoRoom): DesenhoRoom => {
      if (
        incoming.phase !== 'drawing' ||
        pendingElementsRef.current.length === 0
      ) {
        return incoming;
      }
      const existingIds = new Set(incoming.elements.map((el) => el.id));
      const stillPending = pendingElementsRef.current.filter(
        (el) => !existingIds.has(el.id)
      );
      if (stillPending.length === 0) {
        return incoming;
      }
      return {
        ...incoming,
        elements: [...incoming.elements, ...stillPending],
      };
    },
    []
  );

  const mergePendingGuesses = useCallback(
    (incoming: DesenhoRoom): DesenhoRoom => {
      if (pendingGuessesRef.current.length === 0) return incoming;
      const existingIds = new Set(incoming.guesses.map((guess) => guess.id));
      const stillPending = pendingGuessesRef.current.filter(
        (guess) => !existingIds.has(guess.id)
      );
      if (stillPending.length === 0) return incoming;
      return {
        ...incoming,
        guesses: [...incoming.guesses, ...stillPending],
      };
    },
    []
  );

  const currentPlayer: DesenhoPlayer | null = useMemo(
    () => room?.players.find((p) => p.id === currentPlayerId) ?? null,
    [room, currentPlayerId]
  );

  const currentDrawer: DesenhoPlayer | null = useMemo(
    () => room?.players.find((p) => p.id === room.currentDrawerId) ?? null,
    [room]
  );

  const isCurrentPlayerHost = Boolean(
    room && currentPlayerId && room.hostId === currentPlayerId
  );
  const [hostModerationState, hostModerationActions] =
    useHostModerationViewModel({
      room,
      isCurrentPlayerHost,
      defaultExitDescription:
        'Você será desconectado desta partida multiplayer.',
    });
  const isCurrentPlayerDrawer = Boolean(
    room && currentPlayerId && room.currentDrawerId === currentPlayerId
  );

  const currentTurnKey =
    room && room.phase === 'drawing'
      ? `${room.id}:${room.currentRound}:${room.currentDrawerIndex}:${room.currentDrawerId ?? ''}`
      : null;

  useEffect(() => {
    const previousSeconds = previousSecondsRef.current;
    previousSecondsRef.current = secondsRemaining;
    if (
      room?.phase === 'drawing' ||
      (room?.phase === 'turn_summary' &&
        previousSeconds > 0 &&
        secondsRemaining === 0)
    ) {
      void gameFeedback.notifyTimerTick(previousSeconds, secondsRemaining, {
        reduceMotion,
      });
    }
  }, [secondsRemaining, reduceMotion, gameFeedback, room?.phase]);

  const isTurnTimerSynced = Boolean(
    currentTurnKey && syncedTurnKey === currentTurnKey
  );
  const effectiveSecondsRemaining =
    roomPhase === 'drawing' && !isTurnTimerSynced
      ? computeSecondsFromEndsAt(
          roomPhaseEndsAt,
          roomTurnDuration,
          clockOffsetMsRef.current,
          roomTurnDuration
        )
      : secondsRemaining;
  const hasDrawerStarted = Boolean(
    room?.hasDrawerStarted || (room?.elements.length ?? 0) > 0
  );
  const elapsedSeconds =
    roomPhase === 'drawing' && isTurnTimerSynced
      ? Math.max(0, roomTurnDuration - secondsRemaining)
      : 0;
  const isDrawerInactiveWarning = Boolean(
    roomPhase === 'drawing' &&
      isTurnTimerSynced &&
      !hasDrawerStarted &&
      elapsedSeconds >= DESENHO_INACTIVITY_WARNING_SECONDS
  );

  useEffect(() => {
    if (roomPhase !== 'drawing' || !currentTurnKey) {
      lastTurnKeyRef.current = null;
      timedOutTurnKeyRef.current = null;
      drawerAlertedTurnKeyRef.current = null;
      inactivityWarnedTurnKeyRef.current = null;
      inactivitySkippedTurnKeyRef.current = null;
      lastSeenNudgeCountRef.current = 0;
      pendingElementsRef.current = [];
      pendingGuessesRef.current = [];
      if (nudgeCooldownTimeoutRef.current) {
        clearTimeout(nudgeCooldownTimeoutRef.current);
        nudgeCooldownTimeoutRef.current = null;
      }
      if (pinCopiedTimeoutRef.current !== null) {
        clearTimeout(pinCopiedTimeoutRef.current);
        pinCopiedTimeoutRef.current = null;
      }
      setSyncedTurnKey(null);
      setRedoStack([]);
      setThemeBannerSecondsLeft(0);
      setIsPeekingTheme(false);
      setNudgeNotice(null);
      setIsNudgeOnCooldown(false);
      return;
    }

    if (lastTurnKeyRef.current !== currentTurnKey) {
      lastTurnKeyRef.current = currentTurnKey;
      timedOutTurnKeyRef.current = null;
      inactivityWarnedTurnKeyRef.current = null;
      inactivitySkippedTurnKeyRef.current = null;
      lastSeenNudgeCountRef.current = roomRef.current?.nudgeCount ?? 0;
      pendingElementsRef.current = [];
      pendingGuessesRef.current = [];
      if (nudgeCooldownTimeoutRef.current) {
        clearTimeout(nudgeCooldownTimeoutRef.current);
        nudgeCooldownTimeoutRef.current = null;
      }
      if (pinCopiedTimeoutRef.current !== null) {
        clearTimeout(pinCopiedTimeoutRef.current);
        pinCopiedTimeoutRef.current = null;
      }
      setRedoStack([]);
      setGuessDraft('');
      setGuessFeedback(null);
      setGuessFeedbackTone(null);
      setNudgeNotice(null);
      setIsNudgeOnCooldown(false);
      setSecondsRemaining(
        computeSecondsFromEndsAt(
          roomPhaseEndsAt,
          roomTurnDuration,
          clockOffsetMsRef.current,
          roomTurnDuration
        )
      );
      setSyncedTurnKey(currentTurnKey);
      if (isCurrentPlayerDrawer) {
        setIsPeekingTheme(false);
        setThemeBannerSecondsLeft(DESENHO_THEME_INITIAL_SECONDS);
        if (drawerAlertedTurnKeyRef.current !== currentTurnKey) {
          drawerAlertedTurnKeyRef.current = currentTurnKey;
          void gameFeedback
            .notifyDrawerTurnStart({ reduceMotion: reduceMotionRef.current })
            .catch(() => {});
        }
      } else {
        setIsPeekingTheme(false);
        setThemeBannerSecondsLeft(0);
      }
    }
  }, [
    roomPhase,
    roomPhaseEndsAt,
    roomTurnDuration,
    currentTurnKey,
    isCurrentPlayerDrawer,
    gameFeedback,
  ]);

  useEffect(() => {
    if (hasDrawerStarted && nudgeNotice !== null) {
      setNudgeNotice(null);
    }
  }, [hasDrawerStarted, nudgeNotice]);

  useEffect(() => {
    if (roomPhase !== 'drawing' || !currentTurnKey || hasDrawerStarted) {
      return;
    }
    const incomingNudgeCount = room?.nudgeCount ?? 0;
    if (incomingNudgeCount > lastSeenNudgeCountRef.current) {
      lastSeenNudgeCountRef.current = incomingNudgeCount;
      if (isCurrentPlayerDrawer) {
        const senderPrefix = room?.lastNudgedBy
          ? `${room.lastNudgedBy} cutucou você! `
          : '';
        setNudgeNotice(
          `${senderPrefix}A sala está esperando seu primeiro traço!`
        );
        void gameFeedback
          .notifyDrawerNudge({ reduceMotion: reduceMotionRef.current })
          .catch(() => {});
      }
    }
  }, [
    currentTurnKey,
    gameFeedback,
    hasDrawerStarted,
    isCurrentPlayerDrawer,
    room?.lastNudgedBy,
    room?.nudgeCount,
    roomPhase,
  ]);

  const hasThemeCountdown =
    room?.phase === 'drawing' && themeBannerSecondsLeft > 0;

  useEffect(() => {
    if (!hasThemeCountdown) {
      return undefined;
    }
    const timerId = setInterval(() => {
      setThemeBannerSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsPeekingTheme(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [hasThemeCountdown]);

  useEffect(() => {
    if (!roomId) {
      return undefined;
    }
    const unsubscribe = useCase.subscribeToRoom(
      roomId,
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
          setError('Você foi removido da sala pelo Moderador.');
          setErrorVisualKind('auth');
          setErrorFieldTarget('general');
          return;
        }
        if (updatedRoom.version < lastVersionRef.current) {
          return;
        }
        syncClockOffset(updatedRoom);
        lastVersionRef.current = updatedRoom.version;
        setRoom(mergePendingGuesses(mergePendingElements(updatedRoom)));
      },
      (event: RoomConnectionEvent) => {
        if (event.status === 'closed') {
          setConnectionStatus('closed');
          setRoomClosedMessage(event.reason ?? null);
          setPendingAction(null);
          pendingActionRef.current = null;
          return;
        }
        if (event.status === 'kicked') {
          hasLeftRoomRef.current = true;
          currentPlayerIdRef.current = null;
          pendingElementsRef.current = [];
          pendingGuessesRef.current = [];
          setRoom(null);
          setCurrentPlayerId(null);
          setConnectionStatus('connected');
          setRoomClosedMessage(null);
          setPendingAction(null);
          pendingActionRef.current = null;
          clearSavedRoomPin();
          setError(event.reason ?? 'Você foi removido da sala pelo Moderador.');
          setErrorVisualKind('auth');
          setErrorFieldTarget('general');
          return;
        }
        setConnectionStatus(event.status);
      }
    );
    return unsubscribe;
  }, [clearSavedRoomPin, roomId, useCase, mergePendingElements, mergePendingGuesses, syncClockOffset]);

  const applyRoomState = useCallback(
    async (loadedRoom: DesenhoRoom) => {
      const localId = await useCase.getLocalPlayerId(loadedRoom.id);
      syncClockOffset(loadedRoom);
      hasLeftRoomRef.current = false;
      lastVersionRef.current = loadedRoom.version;
      setCurrentPlayerId(localId ?? loadedRoom.hostId);
      if (connectionRoomIdRef.current !== loadedRoom.id) {
        connectionRoomIdRef.current = loadedRoom.id;
        setConnectionStatus('connected');
        setRoomClosedMessage(null);
      }
      setRoom(loadedRoom);
      setSecondsRemaining(
        computeSecondsFromEndsAt(
          loadedRoom.phaseEndsAt,
          loadedRoom.config.turnDurationSeconds,
          clockOffsetMsRef.current,
          loadedRoom.config.turnDurationSeconds
        )
      );
    },
    [syncClockOffset, useCase]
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
        const savedPin = pref.lastPinByGame.desenho ?? '';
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
            await entryPreferenceUseCase.clearRoomPin('desenho').catch(() => {});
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
            await entryPreferenceUseCase.clearRoomPin('desenho').catch(() => {});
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

  useEffect(() => {
    return () => {
      if (nudgeCooldownTimeoutRef.current) {
        clearTimeout(nudgeCooldownTimeoutRef.current);
        nudgeCooldownTimeoutRef.current = null;
      }
      if (pinCopiedTimeoutRef.current !== null) {
        clearTimeout(pinCopiedTimeoutRef.current);
        pinCopiedTimeoutRef.current = null;
      }
      const activeRoom = roomRef.current;
      const activePlayerId = currentPlayerIdRef.current;
      if (activeRoom && activePlayerId && !hasLeftRoomRef.current) {
        hasLeftRoomRef.current = true;
        void useCase.leaveRoom(activeRoom.id, activePlayerId).catch(() => {
          // Ignora falha ao desmontar a tela.
        });
      }
    };
  }, [useCase]);

  const handleSetReduceMotion = useCallback((enabled: boolean) => {
    setReduceMotionState(enabled);
  }, []);

  // Desfaz no servidor uma criação/entrada que a tela abandonou (Cancelar ou
  // timeout), evitando jogador "fantasma" e apelido bloqueado ao tentar de novo.
  const leaveAbandonedRoom = useCallback(
    async (abandonedRoom: DesenhoRoom): Promise<void> => {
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
              .saveEntryPreference('desenho', hostNickname, created.code)
              .then((pref) => {
                if (pref.lastNickname) setSavedNickname(pref.lastNickname);
                if (pref.lastPinByGame.desenho) {
                  setSavedRoomCode(pref.lastPinByGame.desenho);
                }
              })
              .catch(() => {});
          },
          onError: (err) => {
            applyError(
              err,
              'Não foi possível criar a sala de Desenho Relâmpago. Tente novamente.'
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
              .saveEntryPreference('desenho', nickname, joined.code)
              .then((pref) => {
                if (pref.lastNickname) setSavedNickname(pref.lastNickname);
                if (pref.lastPinByGame.desenho) {
                  setSavedRoomCode(pref.lastPinByGame.desenho);
                }
              })
              .catch(() => {});
          },
          onError: (err) => {
            applyError(
              err,
              'Não foi possível entrar na sala de Desenho Relâmpago. Confira o PIN e tente novamente.'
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
      onSuccess: async (demo) => {
        await applyRoomState(demo);
      },
      onError: (err) => {
        applyError(
          err,
          'Não foi possível abrir a partida de exemplo. Tente novamente.'
        );
      },
    });
    return outcome.status === 'success';
  }, [applyError, applyRoomState, clearError, requestActions, useCase]);

  const handleSelectDuration = useCallback(
    async (seconds: DesenhoTurnDuration) => {
      if (!room) return;
      const previousRoom = room;
      clearError();
      setRoom((prev) =>
        prev && prev.id === previousRoom.id
          ? {
              ...prev,
              config: { ...prev.config, turnDurationSeconds: seconds },
            }
          : prev
      );
      setSecondsRemaining(seconds);
      try {
        const updated = await useCase.updateConfig(previousRoom.id, {
          turnDurationSeconds: seconds,
        });
        lastVersionRef.current = updated.version;
        setRoom(updated);
        setSecondsRemaining(updated.config.turnDurationSeconds);
      } catch (err: unknown) {
        const latestRoom = roomRef.current;
        if (
          latestRoom &&
          latestRoom.id === previousRoom.id &&
          (latestRoom.version ?? 0) > (previousRoom.version ?? 0)
        ) {
          setSecondsRemaining(latestRoom.config.turnDurationSeconds);
        } else {
          setRoom((prev) => rollbackDesenhoRoom(prev, previousRoom));
          setSecondsRemaining(previousRoom.config.turnDurationSeconds);
        }
        applyError(
          err,
          'Não foi possível atualizar o tempo por turno. Tente novamente.'
        );
      }
    },
    [applyError, clearError, room, useCase]
  );

  const handleSelectRounds = useCallback(
    async (rounds: number) => {
      if (!room) return;
      const previousRoom = room;
      clearError();
      setRoom((prev) =>
        prev && prev.id === previousRoom.id
          ? {
              ...prev,
              config: { ...prev.config, totalRounds: rounds },
            }
          : prev
      );
      try {
        const updated = await useCase.updateConfig(previousRoom.id, {
          totalRounds: rounds,
        });
        lastVersionRef.current = updated.version;
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackDesenhoRoom(prev, previousRoom));
        applyError(
          err,
          'Não foi possível atualizar a quantidade de rodadas. Tente novamente.'
        );
      }
    },
    [applyError, clearError, room, useCase]
  );

  const handleToggleCategory = useCallback(
    async (category: DesenhoCategory) => {
      if (!room) return;
      const previousRoom = room;
      setCategoryWarning(null);
      clearError();
      try {
        const nextCategories = contentPacks.toggleCategory(
          'desenho',
          previousRoom.config.categories,
          category
        );
        setRoom((prev) =>
          prev && prev.id === previousRoom.id
            ? {
                ...prev,
                config: { ...prev.config, categories: nextCategories },
              }
            : prev
        );
        const updated = await useCase.updateConfig(previousRoom.id, {
          categories: nextCategories,
        });
        lastVersionRef.current = updated.version;
        setRoom(updated);
      } catch (err: unknown) {
        setRoom((prev) => rollbackDesenhoRoom(prev, previousRoom));
        if (err instanceof ValidationError) {
          setCategoryWarning(err.message);
        } else if (err instanceof DomainError) {
          applyError(
            err,
            'Não foi possível atualizar os pacotes de categorias. Tente novamente.'
          );
        } else {
          setCategoryWarning(
            'Não foi possível atualizar os pacotes de categorias. Tente novamente.'
          );
        }
      }
    },
    [applyError, clearError, contentPacks, room, useCase]
  );

  useEffect(() => {
    if (room?.phase !== 'lobby') {
      setIsLobbySettingsOpen(false);
    }
  }, [room?.phase]);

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
        navigator?: {
          clipboard?: { writeText?: (value: string) => Promise<void> };
        };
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

  const handleStartMatch = useCallback(async () => {
    if (!room || room.phase !== 'lobby') return;
    if (!startPendingAction('starting_match')) return;
    clearError();
    setCategoryWarning(null);
    try {
      const started = await useCase.startMatch(room.id);
      syncClockOffset(started);
      lastVersionRef.current = started.version;
      setIsLobbySettingsOpen(false);
      setRoom(started);
    } catch (err: unknown) {
      applyError(
        err,
        'Não foi possível iniciar a partida de Desenho Relâmpago. Tente novamente.'
      );
    } finally {
      clearPendingAction();
    }
  }, [
    applyError,
    clearError,
    clearPendingAction,
    room,
    startPendingAction,
    syncClockOffset,
    useCase,
  ]);

  const handleSelectTool = useCallback((tool: DrawingToolId) => {
    setSelectedTool(tool);
  }, []);

  const handleSelectFillMode = useCallback((fillMode: DrawingFillMode) => {
    setSelectedFillMode(fillMode);
  }, []);

  const handleSelectColor = useCallback((colorId: DrawingPenColorId) => {
    setSelectedColor(colorId);
  }, []);

  const handleSelectWidth = useCallback((widthId: DrawingStrokeWidthId) => {
    setSelectedWidth(widthId);
  }, []);

  const submitElementDraft = useCallback(
    async (draft: DrawingElementDraft) => {
      const activeRoom = roomRef.current;
      if (!activeRoom || !currentPlayerId || activeRoom.phase !== 'drawing') {
        return;
      }
      if (!isCurrentPlayerDrawer || confirmingExit) return;

      const isRenderableDraft =
        draft.tool === 'freehand' || draft.tool === 'eraser'
          ? draft.points.length > 0
          : Math.abs(draft.end.x - draft.start.x) >= 2 ||
            Math.abs(draft.end.y - draft.start.y) >= 2;

      let optimisticId: string | null = null;
      if (isRenderableDraft) {
        optimisticCounterRef.current += 1;
        optimisticId = `optimistic-${Date.now()}-${optimisticCounterRef.current}`;
        const optimisticElement = buildOptimisticElement(optimisticId, draft);

        pendingElementsRef.current = [
          ...pendingElementsRef.current,
          optimisticElement,
        ];
        setRoom((prev) =>
          prev && prev.id === activeRoom.id && prev.phase === 'drawing'
            ? {
                ...prev,
                hasDrawerStarted: true,
                elements: [...prev.elements, optimisticElement],
              }
            : prev
        );
      }

      try {
        setError(null);
        const updated = await useCase.addElement(
          activeRoom.id,
          currentPlayerId,
          draft
        );
        if (optimisticId) {
          pendingElementsRef.current = pendingElementsRef.current.filter(
            (el) => el.id !== optimisticId
          );
        }
        lastVersionRef.current = Math.max(
          lastVersionRef.current,
          updated.version
        );
        setRoom(mergePendingElements(updated));
      } catch (err: unknown) {
        if (optimisticId) {
          const rollbackId = optimisticId;
          pendingElementsRef.current = pendingElementsRef.current.filter(
            (el) => el.id !== rollbackId
          );
          setRoom((prev) =>
            prev
              ? {
                  ...prev,
                  elements: prev.elements.filter((el) => el.id !== rollbackId),
                }
              : prev
          );
        }
        applyError(
          err,
          'Não foi possível sincronizar o desenho. Tente novamente.'
        );
      }
    },
    [
      applyError,
      confirmingExit,
      currentPlayerId,
      isCurrentPlayerDrawer,
      mergePendingElements,
      useCase,
    ]
  );

  const handleCompleteElement = useCallback(
    async (draft: DrawingElementDraft) => {
      const activeRoom = roomRef.current;
      if (!activeRoom || !currentPlayerId || activeRoom.phase !== 'drawing') {
        return;
      }
      if (!isCurrentPlayerDrawer || confirmingExit) return;
      setRedoStack([]);
      await submitElementDraft(draft);
    },
    [currentPlayerId, isCurrentPlayerDrawer, confirmingExit, submitElementDraft]
  );

  const handleUndoElement = useCallback(async () => {
    const activeRoom = roomRef.current;
    if (!activeRoom || !currentPlayerId || !isCurrentPlayerDrawer) return;
    const previousElements = activeRoom.elements;
    const undoneElement =
      previousElements.length > 0
        ? previousElements[previousElements.length - 1]
        : null;
    if (undoneElement) {
      setRedoStack((prev) => [...prev, undoneElement]);
      setRoom((prev) =>
        prev && prev.id === activeRoom.id && prev.elements.length > 0
          ? { ...prev, elements: prev.elements.slice(0, -1) }
          : prev
      );
    }
    try {
      const updated = await useCase.undoElement(activeRoom.id, currentPlayerId);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setRoom(mergePendingElements(updated));
    } catch (err: unknown) {
      if (undoneElement) {
        setRedoStack((prev) =>
          prev[prev.length - 1]?.id === undoneElement.id
            ? prev.slice(0, -1)
            : prev
        );
      }
      setRoom((prev) =>
        prev && prev.id === activeRoom.id
          ? { ...prev, elements: previousElements }
          : prev
      );
      applyError(
        err,
        'Não foi possível desfazer o último traço. Tente novamente.'
      );
    }
  }, [
    applyError,
    currentPlayerId,
    isCurrentPlayerDrawer,
    mergePendingElements,
    useCase,
  ]);

  const handleRedoElement = useCallback(async () => {
    const activeRoom = roomRef.current;
    if (
      !activeRoom ||
      !currentPlayerId ||
      !isCurrentPlayerDrawer ||
      activeRoom.phase !== 'drawing' ||
      confirmingExit ||
      redoStack.length === 0
    ) {
      return;
    }
    const elementToRedo = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    await submitElementDraft(toElementDraft(elementToRedo));
  }, [
    currentPlayerId,
    isCurrentPlayerDrawer,
    confirmingExit,
    redoStack,
    submitElementDraft,
  ]);

  const handleClearCanvas = useCallback(async () => {
    const activeRoom = roomRef.current;
    if (!activeRoom || !currentPlayerId || !isCurrentPlayerDrawer) return;
    const previousElements = activeRoom.elements;
    const previousPending = pendingElementsRef.current;
    const previousRedoStack = redoStack;
    pendingElementsRef.current = [];
    setRedoStack([]);
    setRoom((prev) =>
      prev && prev.id === activeRoom.id ? { ...prev, elements: [] } : prev
    );
    try {
      const updated = await useCase.clearCanvas(activeRoom.id, currentPlayerId);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setRoom(mergePendingElements(updated));
    } catch (err: unknown) {
      pendingElementsRef.current = previousPending;
      setRedoStack(previousRedoStack);
      setRoom((prev) =>
        prev && prev.id === activeRoom.id
          ? { ...prev, elements: previousElements }
          : prev
      );
      applyError(
        err,
        'Não foi possível limpar a folha de desenho. Tente novamente.'
      );
    }
  }, [
    applyError,
    currentPlayerId,
    isCurrentPlayerDrawer,
    mergePendingElements,
    redoStack,
    useCase,
  ]);

  const handlePeekWord = useCallback(() => {
    if (!room || room.phase !== 'drawing' || !isCurrentPlayerDrawer) return;
    setIsPeekingTheme(true);
    setThemeBannerSecondsLeft(DESENHO_THEME_PEEK_SECONDS);
  }, [room, isCurrentPlayerDrawer]);

  const handleChangeGuessDraft = useCallback(
    (text: string) => {
      if (isDrawingTurnExpired(room, secondsRemaining)) {
        return;
      }
      setGuessDraft(text);
      setGuessFeedback(null);
      setGuessFeedbackTone(null);
    },
    [room, secondsRemaining]
  );

  const handleSubmitGuess = useCallback(async () => {
    if (!room || !currentPlayerId || room.phase !== 'drawing') return;
    if (isDrawingTurnExpired(room, secondsRemaining)) {
      setGuessFeedback('Tempo esgotado! Aguarde o próximo turno.');
      setGuessFeedbackTone('info');
      return;
    }
    if (!startPendingAction('submitting_guess')) return;
    const draftToSend = guessDraft;
    const activeRoomId = room.id;
    let optimisticGuessId: string | null = null;
    if (draftToSend.trim().length > 0) {
      optimisticCounterRef.current += 1;
      optimisticGuessId = `optimistic-guess-${Date.now()}-${optimisticCounterRef.current}`;
      const sender = room.players.find((p) => p.id === currentPlayerId);
      const optimisticGuess: DesenhoGuess = {
        id: optimisticGuessId,
        playerId: currentPlayerId,
        playerNickname: sender?.nickname ?? 'Você',
        text: draftToSend.trim(),
        isCorrect: false,
        isClose: false,
        pointsAwarded: 0,
        createdAt: new Date().toISOString(),
      };
      pendingGuessesRef.current = [
        ...pendingGuessesRef.current,
        optimisticGuess,
      ];
      setRoom((prev) =>
        prev && prev.id === activeRoomId
          ? { ...prev, guesses: [...prev.guesses, optimisticGuess] }
          : prev
      );
    }
    setError(null);
    setGuessFeedback(null);
    setGuessFeedbackTone(null);
    if (draftToSend.trim().length > 0) {
      setGuessDraft('');
    }
    try {
      const result = await useCase.submitGuess(
        activeRoomId,
        currentPlayerId,
        draftToSend
      );
      if (optimisticGuessId) {
        const confirmedId = optimisticGuessId;
        pendingGuessesRef.current = pendingGuessesRef.current.filter(
          (guess) => guess.id !== confirmedId
        );
      }
      lastVersionRef.current = result.room.version;
      setRoom(mergePendingGuesses(result.room));
      setGuessDraft('');
      // Vibração do palpite (#200): sucesso no acerto, toque curto no "quase" e erro no resto.
      if (result.isCorrect) {
        setGuessFeedback(`Acertou! +${result.pointsAwarded} pts`);
        setGuessFeedbackTone('success');
        void gameFeedback.notifyAnswer('correct');
      } else if (result.isClose) {
        setGuessFeedback('É quase isso! Você está muito perto.');
        setGuessFeedbackTone('warning');
        void gameFeedback.notifyAnswer('close');
      } else {
        setGuessFeedback('Não é isso. Tente outro palpite!');
        setGuessFeedbackTone('info');
        void gameFeedback.notifyAnswer('wrong');
      }
    } catch (err: unknown) {
      if (optimisticGuessId) {
        const rollbackId = optimisticGuessId;
        pendingGuessesRef.current = pendingGuessesRef.current.filter(
          (guess) => guess.id !== rollbackId
        );
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                guesses: prev.guesses.filter(
                  (guess) => guess.id !== rollbackId
                ),
              }
            : prev
        );
      }
      if (err instanceof DomainError && err.code === 'PLAYER_KICKED') {
        applyError(err, 'Você foi removido da sala pelo Moderador.');
        return;
      }
      if (!(err instanceof ValidationError) && draftToSend.trim().length > 0) {
        setGuessDraft((prev) => (prev === '' ? draftToSend : prev));
      }
      if (err instanceof DomainError) {
        setGuessFeedback(err.message);
      } else {
        setGuessFeedback(
          'Não foi possível enviar seu palpite. Verifique sua conexão e tente novamente.'
        );
      }
      setGuessFeedbackTone('error');
    } finally {
      clearPendingAction();
    }
  }, [
    applyError,
    clearPendingAction,
    currentPlayerId,
    gameFeedback,
    secondsRemaining,
    guessDraft,
    mergePendingGuesses,
    room,
    startPendingAction,
    useCase,
  ]);

  const handleNudgeDrawer = useCallback(async () => {
    const activeRoom = roomRef.current;
    if (
      !activeRoom ||
      !currentPlayerId ||
      activeRoom.phase !== 'drawing' ||
      isCurrentPlayerDrawer ||
      hasDrawerStarted ||
      isNudgeOnCooldown
    ) {
      return;
    }
    clearError();
    setIsNudgeOnCooldown(true);
    if (nudgeCooldownTimeoutRef.current) {
      clearTimeout(nudgeCooldownTimeoutRef.current);
    }
    nudgeCooldownTimeoutRef.current = setTimeout(() => {
      setIsNudgeOnCooldown(false);
      nudgeCooldownTimeoutRef.current = null;
    }, DESENHO_NUDGE_COOLDOWN_MS);

    try {
      const updated = await useCase.nudgeDrawer(activeRoom.id, currentPlayerId);
      syncClockOffset(updated);
      lastVersionRef.current = Math.max(
        lastVersionRef.current,
        updated.version
      );
      setRoom(mergePendingElements(updated));
    } catch (err: unknown) {
      if (nudgeCooldownTimeoutRef.current) {
        clearTimeout(nudgeCooldownTimeoutRef.current);
        nudgeCooldownTimeoutRef.current = null;
      }
      if (pinCopiedTimeoutRef.current !== null) {
        clearTimeout(pinCopiedTimeoutRef.current);
        pinCopiedTimeoutRef.current = null;
      }
      setIsNudgeOnCooldown(false);
      applyError(
        err,
        'Não foi possível cutucar o desenhista agora. Tente novamente.'
      );
    }
  }, [
    applyError,
    clearError,
    currentPlayerId,
    hasDrawerStarted,
    isCurrentPlayerDrawer,
    isNudgeOnCooldown,
    mergePendingElements,
    syncClockOffset,
    useCase,
  ]);

  const handleFinishTurn = useCallback(
    async (reason: DesenhoTurnEndReason = 'timeout') => {
      if (!roomId || roomPhase !== 'drawing') return;
      try {
        const updated = await useCase.finishTurn(roomId, reason);
        syncClockOffset(updated);
        lastVersionRef.current = updated.version;
        setRoom(updated);
      } catch (err: unknown) {
        applyError(
          err,
          'Não foi possível encerrar o turno automaticamente. Tente novamente.'
        );
      }
    },
    [applyError, roomId, roomPhase, syncClockOffset, useCase]
  );

  useEffect(() => {
    if (
      roomPhase !== 'drawing' ||
      !currentTurnKey ||
      !isTurnTimerSynced ||
      hasDrawerStarted
    ) {
      return;
    }
    if (
      elapsedSeconds >= DESENHO_INACTIVITY_WARNING_SECONDS &&
      isCurrentPlayerDrawer &&
      inactivityWarnedTurnKeyRef.current !== currentTurnKey
    ) {
      inactivityWarnedTurnKeyRef.current = currentTurnKey;
      setNudgeNotice('A sala está esperando seu primeiro traço!');
      void gameFeedback
        .notifyDrawerNudge({ reduceMotion: reduceMotionRef.current })
        .catch(() => {});
    }
    if (
      effectiveSecondsRemaining > 0 &&
      elapsedSeconds >= DESENHO_INACTIVITY_SKIP_SECONDS &&
      inactivitySkippedTurnKeyRef.current !== currentTurnKey &&
      timedOutTurnKeyRef.current !== currentTurnKey
    ) {
      inactivitySkippedTurnKeyRef.current = currentTurnKey;
      timedOutTurnKeyRef.current = currentTurnKey;
      void handleFinishTurn('drawer_inactive');
    }
  }, [
    currentTurnKey,
    effectiveSecondsRemaining,
    elapsedSeconds,
    gameFeedback,
    handleFinishTurn,
    hasDrawerStarted,
    isCurrentPlayerDrawer,
    isTurnTimerSynced,
    roomPhase,
  ]);

  const handleTick = useCallback(() => {
    if (roomPhaseEndsAt) {
      const nextSeconds = computeSecondsFromEndsAt(
        roomPhaseEndsAt,
        roomTurnDuration,
        clockOffsetMsRef.current,
        roomTurnDuration
      );
      setSecondsRemaining(nextSeconds);
      if (
        nextSeconds <= 0 &&
        currentTurnKey &&
        timedOutTurnKeyRef.current !== currentTurnKey
      ) {
        timedOutTurnKeyRef.current = currentTurnKey;
        void handleFinishTurn();
      }
      return;
    }

    setSecondsRemaining((prev) => {
      if (prev <= 1) {
        if (currentTurnKey && timedOutTurnKeyRef.current !== currentTurnKey) {
          timedOutTurnKeyRef.current = currentTurnKey;
          void handleFinishTurn();
        }
        return 0;
      }
      return prev - 1;
    });
  }, [currentTurnKey, handleFinishTurn, roomPhaseEndsAt, roomTurnDuration]);

  useEffect(() => {
    if (roomPhase !== 'drawing') {
      return undefined;
    }
    const timerId = setInterval(() => {
      handleTick();
    }, 1000);
    return () => clearInterval(timerId);
  }, [roomPhase, handleTick]);

  const handleAdvanceTurn = useCallback(async () => {
    if (!room || room.phase !== 'turn_summary') return;
    if (!startPendingAction('advancing_turn')) return;
    setError(null);
    try {
      const updated = await useCase.advanceTurn(room.id);
      syncClockOffset(updated);
      lastVersionRef.current = updated.version;
      setRoom(updated);
    } catch (err: unknown) {
      applyError(
        err,
        'Não foi possível avançar para o próximo desenhista. Tente novamente.'
      );
    } finally {
      clearPendingAction();
    }
  }, [
    applyError,
    clearPendingAction,
    room,
    startPendingAction,
    syncClockOffset,
    useCase,
  ]);

  const handleRestartLobby = useCallback(async () => {
    if (!room || room.phase !== 'finished') return;
    if (!startPendingAction('restarting_lobby')) return;
    clearError();
    try {
      const restarted = await useCase.restartLobby(room.id);
      lastVersionRef.current = restarted.version;
      setRoom(restarted);
    } catch (err: unknown) {
      applyError(err, 'Não foi possível reiniciar a sala. Tente novamente.');
    } finally {
      clearPendingAction();
    }
  }, [applyError, clearError, clearPendingAction, room, startPendingAction, useCase]);

  const handleRequestExit = useCallback(() => {
    setConfirmingExit(true);
  }, []);

  const handleCancelExit = useCallback(() => {
    setConfirmingExit(false);
  }, []);

  const handleReturnToEntry = useCallback(() => {
    requestActions.cancel();
    setConfirmingExit(false);
    hasLeftRoomRef.current = true;
    currentPlayerIdRef.current = null;
    lastVersionRef.current = -1;
    pendingElementsRef.current = [];
    pendingGuessesRef.current = [];
    clearSavedRoomPin();
    setRoom(null);
    setCurrentPlayerId(null);
    setConnectionStatus('connected');
    setRoomClosedMessage(null);
    setPendingAction(null);
    pendingActionRef.current = null;
    clearError();
  }, [clearError, clearSavedRoomPin, requestActions]);

  const handleReconnect = useCallback(() => {
    if (!roomId) return;
    useCase.reconnectToRoom(roomId);
  }, [roomId, useCase]);

  const handleConfirmExit = useCallback(async () => {
    requestActions.cancel();
    setConfirmingExit(false);
    setIsLobbySettingsOpen(false);
    clearSavedRoomPin();
    pendingElementsRef.current = [];
    pendingGuessesRef.current = [];
    if (room && currentPlayerId && !hasLeftRoomRef.current) {
      hasLeftRoomRef.current = true;
      void useCase.leaveRoom(room.id, currentPlayerId).catch(() => {
        // Ignora erro de saída ao navegar de volta ao Hub.
      });
    }
    router.replace('/hub');
  }, [clearSavedRoomPin, room, currentPlayerId, requestActions, useCase, router]);

  const handleCancelRequest = useCallback(() => {
    requestActions.cancel();
    clearError();
  }, [clearError, requestActions]);

  const handleRetry = useCallback(async () => {
    clearError();
    if (!room?.id) {
      if (requestState.canRetry) {
        await requestActions.retry();
      }
      return;
    }
    const targetRoomId = room.id;
    await requestActions.run(
      () => useCase.getRoom(targetRoomId, currentPlayerId ?? undefined),
      {
        onSuccess: (refreshed) => {
          syncClockOffset(refreshed);
          lastVersionRef.current = refreshed.version;
          setRoom(refreshed);
        },
        onError: (err) => {
          applyError(
            err,
            'Não foi possível recarregar a sala. Verifique sua conexão e tente novamente.'
          );
        },
      }
    );
  }, [applyError, clearError, currentPlayerId, requestActions, requestState.canRetry, room?.id, useCase]);

  const isThemeBannerVisible = Boolean(
    room?.phase === 'drawing' &&
      isCurrentPlayerDrawer &&
      room.currentSecretWord &&
      themeBannerSecondsLeft > 0
  );

  // Quando o tema inicial de 5s desaparece (ou durante espiada sobreposta), o canvas se expande para ocupar a área do tema.
  const isCanvasExpanded = Boolean(
    room?.phase === 'drawing' && (!isThemeBannerVisible || isPeekingTheme)
  );

  const rankedPlayers = useMemo(
    () => (room ? useCase.getRankedPlayers(room) : []),
    [room, useCase]
  );

  const awards = useMemo(
    () => (room ? useCase.getAwards(room) : EMPTY_AWARDS),
    [room, useCase]
  );

  const canRedo = Boolean(
    room?.phase === 'drawing' && isCurrentPlayerDrawer && redoStack.length > 0
  );

  const isTurnTimeExpired = isDrawingTurnExpired(
    room,
    effectiveSecondsRemaining
  );
  const isGuessClosed =
    isTurnTimeExpired || pendingAction === 'submitting_guess';

  const state: DesenhoState = {
    room,
    currentPlayerId,
    currentPlayer,
    currentDrawer,
    isCurrentPlayerHost,
    hostNickname: hostModerationState.hostNickname,
    nextHostNickname: hostModerationState.nextHostNickname,
    moderatorLabel: hostModerationState.moderatorLabel,
    hostTransferNotice: hostModerationState.hostTransferNotice,
    exitConfirmDescription: hostModerationState.exitConfirmDescription,
    isCurrentPlayerDrawer,
    isRealtimeEnabled: isOnlineMultiplayerEnabled,
    savedNickname,
    savedRoomCode,
    isRestoringSession,
    reduceMotion,
    secondsRemaining: effectiveSecondsRemaining,
    isTurnTimeExpired,
    isGuessClosed,
    themeBannerSecondsLeft,
    isThemeBannerVisible,
    isPeekingTheme,
    isCanvasExpanded,
    hasDrawerStarted,
    isDrawerInactiveWarning,
    isNudgeOnCooldown,
    nudgeNotice,
    selectedTool,
    selectedFillMode,
    selectedColor,
    selectedWidth,
    canRedo,
    guessDraft,
    guessFeedback,
    guessFeedbackTone,
    rankedPlayers,
    awards,
    confirmingExit,
    isLobbySettingsOpen,
    pinCopied,
    pendingAction,
    loading: requestState.isRunning,
    isLoadingVisible: requestState.isLoadingVisible,
    isSlow: requestState.isSlow,
    isActionSlow,
    canRetry: requestState.canRetry,
    error,
    errorVisualKind,
    errorFieldTarget,
    connectionStatus,
    roomClosedMessage,
    isRoomClosed: connectionStatus === 'closed',
    availableCategories,
    categoryWarning,
  };

  const actions: DesenhoActions = {
    handleSetReduceMotion,
    handleCreateRoom,
    handleJoinRoom,
    handleJoinDemoRoom,
    handleOpenLobbySettings,
    handleCloseLobbySettings,
    handleCopyPin,
    handleSelectDuration,
    handleSelectRounds,
    handleToggleCategory,
    handleStartMatch,
    handleSelectTool,
    handleSelectFillMode,
    handleSelectColor,
    handleSelectWidth,
    handleCompleteElement,
    handleUndoElement,
    handleRedoElement,
    handleClearCanvas,
    handlePeekWord,
    handleChangeGuessDraft,
    handleSubmitGuess,
    handleNudgeDrawer,
    handleTick,
    handleFinishTurn,
    handleAdvanceTurn,
    handleRestartLobby,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
    handleReturnToEntry,
    handleReconnect,
    handleDismissError: clearError,
    handleDismissHostTransferNotice:
      hostModerationActions.handleDismissHostTransferNotice,
    handleRetry,
    handleCancelRequest,
  };

  return [state, actions];
}
