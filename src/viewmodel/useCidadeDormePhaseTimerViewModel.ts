import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import {
  CIDADE_DORME_VOTING_SECONDS,
  type CidadeDormePhase,
  type CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import type { ICidadeDormeUseCases } from '@/usecase/iCidadeDormeUseCases';

const COUNTDOWN_TICK_MS = 250;
const NIGHT_SYNC_WATCHDOG_INTERVAL_MS = 600;
const NIGHT_SYNC_WATCHDOG_MAX_ATTEMPTS = 8;
const NIGHT_ACTION_AUTO_HIDE_MS = 3_000;
const NIGHT_VERDICT_AUTO_HIDE_MS = 4_000;
const DAWN_HIGHLIGHT_DURATION_MS = 4_000;

export type CidadeDormeTimelineStepId = 'night' | 'dawn' | 'debate' | 'voting';

export type CidadeDormeTimelineStep = {
  id: CidadeDormeTimelineStepId;
  label: string;
  isActive: boolean;
  isCompleted: boolean;
};

export function isPhaseNight(phase: CidadeDormeRoom['phase'] | undefined): boolean {
  return (
    phase === 'night_assassin' ||
    phase === 'night_angel' ||
    phase === 'night_detective'
  );
}

const TIMELINE_STEPS: Array<{ id: CidadeDormeTimelineStepId; label: string }> = [
  { id: 'night', label: 'Noite' },
  { id: 'dawn', label: 'Amanhecer' },
  { id: 'debate', label: 'Debate' },
  { id: 'voting', label: 'Votação' },
];

export function buildPhaseTimeline(
  phase: CidadeDormePhase | undefined,
  isDawnActive = false
): CidadeDormeTimelineStep[] {
  let activeIndex = -1;
  let completedUpTo = -1;

  if (isPhaseNight(phase)) {
    activeIndex = 0;
  } else if (phase === 'day_debate') {
    if (isDawnActive) {
      activeIndex = 1;
      completedUpTo = 0;
    } else {
      activeIndex = 2;
      completedUpTo = 1;
    }
  } else if (phase === 'day_voting') {
    activeIndex = 3;
    completedUpTo = 2;
  } else if (phase === 'vote_result' || phase === 'finished') {
    completedUpTo = 3;
  }

  return TIMELINE_STEPS.map((step, index) => ({
    id: step.id,
    label: step.label,
    isActive: index === activeIndex,
    isCompleted: index <= completedUpTo,
  }));
}

function getPhaseDurationSeconds(room: CidadeDormeRoom): number {
  if (isPhaseNight(room.phase)) {
    return room.config.nightTurnSeconds;
  }
  if (room.phase === 'day_debate') {
    return room.config.dayDebateSeconds;
  }
  if (room.phase === 'day_voting') {
    return CIDADE_DORME_VOTING_SECONDS;
  }
  return room.config.nightTurnSeconds;
}

export function computeSecondsRemaining(room: CidadeDormeRoom): number {
  if (room.phaseEndsAt) {
    const endsAtMs = Date.parse(room.phaseEndsAt);
    if (!Number.isNaN(endsAtMs)) {
      return Math.max(0, Math.ceil((endsAtMs - Date.now()) / 1000));
    }
  }
  return getPhaseDurationSeconds(room);
}

export type CidadeDormePhaseTimerOptions = {
  useCase: ICidadeDormeUseCases;
  room: CidadeDormeRoom | null;
  activePlayerId?: string;
  isCurrentPlayerHost: boolean;
  isMountedRef: MutableRefObject<boolean>;
  activeTimeoutsRef: MutableRefObject<Set<ReturnType<typeof setTimeout>>>;
  acceptRoomSnapshot: (
    nextRoom: CidadeDormeRoom,
    knownPlayerId?: string | null
  ) => boolean;
  onAutoAdvanceNightTurn: (
    expectedPhase?: CidadeDormePhase,
    expectedRound?: number
  ) => Promise<void>;
  setError: Dispatch<SetStateAction<string | null>>;
  onPhaseLobbyExited?: () => void;
  onMatchFinished?: () => void;
};

export type CidadeDormePhaseTimerState = {
  isNightPhase: boolean;
  isRoleVisible: boolean;
  isNightCardRevealed: boolean;
  hasSubmittedNightAction: boolean;
  confirmedNightActionLabel: string | null;
  missedNightActionNotice: string | null;
  selectedNightTargetId: string | null;
  selectedVoteTargetId: string | null;
  secondsRemaining: number;
  reduceMotion: boolean;
  phaseTimeline: CidadeDormeTimelineStep[];
};

export type CidadeDormePhaseTimerActions = {
  setIsRoleVisible: Dispatch<SetStateAction<boolean>>;
  setIsNightCardRevealed: Dispatch<SetStateAction<boolean>>;
  setHasSubmittedNightAction: Dispatch<SetStateAction<boolean>>;
  setConfirmedNightActionLabel: Dispatch<SetStateAction<string | null>>;
  clearNightHideTimeout: () => void;
  scheduleNightActionAutoHide: (delayMs?: number) => void;
  scheduleNightVerdictAutoHide: () => void;
  syncPhaseTimerAndSelection: (nextRoom: CidadeDormeRoom) => void;
  resetPhaseState: () => void;
  handleToggleRoleVisibility: () => void;
  handleToggleNightCardVisibility: () => void;
  handleHideNightCard: () => void;
  handleDismissMissedNightActionNotice: () => void;
  handleSelectNightTarget: (targetPlayerId: string) => void;
  handleSelectVoteTarget: (targetIdOrSkip: string) => void;
  handleSetReduceMotion: (enabled: boolean) => void;
};

export function useCidadeDormePhaseTimerViewModel(
  options: CidadeDormePhaseTimerOptions
): [CidadeDormePhaseTimerState, CidadeDormePhaseTimerActions] {
  const {
    useCase,
    room,
    activePlayerId = '',
    isCurrentPlayerHost,
    isMountedRef,
    activeTimeoutsRef,
    acceptRoomSnapshot,
    onAutoAdvanceNightTurn,
    setError,
    onPhaseLobbyExited,
    onMatchFinished,
  } = options;

  const [isRoleVisible, setIsRoleVisible] = useState<boolean>(false);
  const [isNightCardRevealed, setIsNightCardRevealed] = useState<boolean>(false);
  const [isDawnHighlightActive, setIsDawnHighlightActive] =
    useState<boolean>(false);
  const [hasSubmittedNightAction, setHasSubmittedNightAction] =
    useState<boolean>(false);
  const [confirmedNightActionLabel, setConfirmedNightActionLabel] = useState<
    string | null
  >(null);
  const [missedNightActionNotice, setMissedNightActionNotice] = useState<
    string | null
  >(null);
  const [selectedNightTargetId, setSelectedNightTargetId] = useState<
    string | null
  >(null);
  const [selectedVoteTargetId, setSelectedVoteTargetId] = useState<
    string | null
  >(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(30);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);

  const lastPhaseKeyRef = useRef<string | null>(null);
  const previousPhaseRef = useRef<CidadeDormePhase | null>(null);
  const hasSubmittedNightActionRef = useRef<boolean>(false);
  hasSubmittedNightActionRef.current = hasSubmittedNightAction;
  const activePlayerIdRef = useRef<string>(activePlayerId);
  activePlayerIdRef.current = activePlayerId;
  const lastSpokenKeyRef = useRef<string | null>(null);
  const autoAdvancedPhaseKeyRef = useRef<string | null>(null);
  const nightHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dawnHighlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const clearNightHideTimeout = useCallback(() => {
    if (nightHideTimeoutRef.current !== null) {
      clearTimeout(nightHideTimeoutRef.current);
      activeTimeoutsRef.current.delete(nightHideTimeoutRef.current);
      nightHideTimeoutRef.current = null;
    }
  }, [activeTimeoutsRef]);

  const clearDawnHighlightTimeout = useCallback(() => {
    if (dawnHighlightTimeoutRef.current !== null) {
      clearTimeout(dawnHighlightTimeoutRef.current);
      activeTimeoutsRef.current.delete(dawnHighlightTimeoutRef.current);
      dawnHighlightTimeoutRef.current = null;
    }
  }, [activeTimeoutsRef]);

  useEffect(() => {
    return () => {
      nightHideTimeoutRef.current = null;
      dawnHighlightTimeoutRef.current = null;
      void useCase.stopNarratorAudio().catch(() => {
        // Ignora falha ao parar o áudio ao desmontar a tela.
      });
    };
  }, [useCase]);

  const scheduleNightActionAutoHide = useCallback(
    (delayMs: number = NIGHT_ACTION_AUTO_HIDE_MS): void => {
      clearNightHideTimeout();
      const timeoutId = setTimeout(() => {
        activeTimeoutsRef.current.delete(timeoutId);
        if (nightHideTimeoutRef.current === timeoutId) {
          nightHideTimeoutRef.current = null;
        }
        if (isMountedRef.current) {
          setIsNightCardRevealed(false);
        }
      }, delayMs);
      nightHideTimeoutRef.current = timeoutId;
      activeTimeoutsRef.current.add(timeoutId);
    },
    [activeTimeoutsRef, clearNightHideTimeout, isMountedRef]
  );

  const scheduleNightVerdictAutoHide = useCallback((): void => {
    scheduleNightActionAutoHide(NIGHT_VERDICT_AUTO_HIDE_MS);
  }, [scheduleNightActionAutoHide]);

  const syncPhaseTimerAndSelection = useCallback(
    (nextRoom: CidadeDormeRoom) => {
      const phaseKey = `${nextRoom.id}:${nextRoom.currentRound}:${nextRoom.phase}`;
      if (lastPhaseKeyRef.current !== phaseKey) {
        const prevPhase = previousPhaseRef.current;
        const playerId = activePlayerIdRef.current || nextRoom.hostId;
        const localPlayer = nextRoom.players.find((p) => p.id === playerId);

        if (
          prevPhase &&
          isPhaseNight(prevPhase) &&
          !hasSubmittedNightActionRef.current &&
          localPlayer?.isAlive
        ) {
          const missedAssassin =
            prevPhase === 'night_assassin' && localPlayer.role === 'assassino';
          const missedAngel =
            prevPhase === 'night_angel' && localPlayer.role === 'anjo';
          const missedDetective =
            prevPhase === 'night_detective' && localPlayer.role === 'detetive';

          if (missedAssassin) {
            setMissedNightActionNotice(
              'O tempo do seu turno de Assassino esgotou antes da confirmação do alvo.'
            );
          } else if (missedAngel) {
            setMissedNightActionNotice(
              'O tempo do seu turno de Anjo esgotou antes da confirmação da proteção.'
            );
          } else if (missedDetective) {
            setMissedNightActionNotice(
              'O tempo do seu turno de Detetive esgotou antes da confirmação da investigação.'
            );
          }
        }

        if (
          nextRoom.phase === 'lobby' ||
          nextRoom.phase === 'role_reveal' ||
          nextRoom.phase === 'finished'
        ) {
          setMissedNightActionNotice(null);
        }

        previousPhaseRef.current = nextRoom.phase;
        lastPhaseKeyRef.current = phaseKey;
        autoAdvancedPhaseKeyRef.current = null;
        clearNightHideTimeout();
        clearDawnHighlightTimeout();
        setIsNightCardRevealed(false);
        setSelectedNightTargetId(null);
        setSelectedVoteTargetId(null);
        setHasSubmittedNightAction(false);
        setConfirmedNightActionLabel(null);
        setSecondsRemaining(computeSecondsRemaining(nextRoom));
        if (nextRoom.phase !== 'role_reveal') {
          setIsRoleVisible(false);
        }
        if (nextRoom.phase !== 'lobby') {
          onPhaseLobbyExited?.();
        }
        if (nextRoom.phase === 'finished') {
          onMatchFinished?.();
        }
        if (nextRoom.phase === 'day_debate' && nextRoom.dawnReport !== null) {
          setIsDawnHighlightActive(true);
          const timeoutId = setTimeout(() => {
            activeTimeoutsRef.current.delete(timeoutId);
            if (dawnHighlightTimeoutRef.current === timeoutId) {
              dawnHighlightTimeoutRef.current = null;
            }
            if (isMountedRef.current) {
              setIsDawnHighlightActive(false);
            }
          }, DAWN_HIGHLIGHT_DURATION_MS);
          dawnHighlightTimeoutRef.current = timeoutId;
          activeTimeoutsRef.current.add(timeoutId);
        } else {
          setIsDawnHighlightActive(false);
        }
      } else if (nextRoom.phaseEndsAt) {
        setSecondsRemaining(computeSecondsRemaining(nextRoom));
      }
    },
    [
      activeTimeoutsRef,
      clearDawnHighlightTimeout,
      clearNightHideTimeout,
      isMountedRef,
      onMatchFinished,
      onPhaseLobbyExited,
    ]
  );

  const resetPhaseState = useCallback((): void => {
    clearNightHideTimeout();
    clearDawnHighlightTimeout();
    lastSpokenKeyRef.current = null;
    lastPhaseKeyRef.current = null;
    previousPhaseRef.current = null;
    autoAdvancedPhaseKeyRef.current = null;
    setIsRoleVisible(false);
    setIsNightCardRevealed(false);
    setIsDawnHighlightActive(false);
    setHasSubmittedNightAction(false);
    setConfirmedNightActionLabel(null);
    setMissedNightActionNotice(null);
    setSelectedNightTargetId(null);
    setSelectedVoteTargetId(null);
  }, [clearDawnHighlightTimeout, clearNightHideTimeout]);

  useEffect(() => {
    if (
      !room ||
      !isCurrentPlayerHost ||
      room.phase === 'lobby' ||
      room.narratorCaption.trim().length === 0
    ) {
      return;
    }

    const speechKey = `${room.id}:${room.currentRound}:${room.phase}:${room.narratorCaption}`;
    if (lastSpokenKeyRef.current !== speechKey) {
      lastSpokenKeyRef.current = speechKey;
      void useCase
        .speakNarratorCaption(room.narratorCaption, room.config.narratorVoice)
        .catch(() => {
          // Falha na síntese de voz não bloqueia a partida.
        });
    }
  }, [isCurrentPlayerHost, room, useCase]);

  // Cronômetro regressivo sincronizado com phaseEndsAt para turnos da Noite e Debate do Dia (RF10)
  useEffect(() => {
    if (!room) return;
    const isTimedPhase =
      isPhaseNight(room.phase) ||
      room.phase === 'day_debate' ||
      room.phase === 'day_voting';
    if (!isTimedPhase) return;

    if (room.phaseEndsAt) {
      const syncFromEndsAt = () => {
        const next = computeSecondsRemaining(room);
        setSecondsRemaining((prev) => (prev === next ? prev : next));
      };

      syncFromEndsAt();
      const intervalId = setInterval(syncFromEndsAt, COUNTDOWN_TICK_MS);
      const endsAtMs = Date.parse(room.phaseEndsAt);
      const remainingMs = Number.isNaN(endsAtMs)
        ? null
        : Math.max(0, endsAtMs - Date.now());
      const expiryTimeoutId =
        remainingMs !== null ? setTimeout(syncFromEndsAt, remainingMs) : null;

      return () => {
        clearInterval(intervalId);
        if (expiryTimeoutId !== null) {
          clearTimeout(expiryTimeoutId);
        }
      };
    }

    const timerId = setInterval(() => {
      setSecondsRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timerId);
  }, [room]);

  // Avanço automático único da Noite no aparelho do Anfitrião quando o tempo chega a 00:00 (RF19 / RNF11)
  useEffect(() => {
    if (
      !room ||
      !isCurrentPlayerHost ||
      !isPhaseNight(room.phase) ||
      secondsRemaining > 0
    ) {
      return;
    }

    const phaseKey = `${room.id}:${room.currentRound}:${room.phase}`;
    if (autoAdvancedPhaseKeyRef.current === phaseKey) {
      return;
    }
    autoAdvancedPhaseKeyRef.current = phaseKey;
    void onAutoAdvanceNightTurn(room.phase, room.currentRound);
  }, [isCurrentPlayerHost, onAutoAdvanceNightTurn, room, secondsRemaining]);

  // Watchdog de segurança pós-phaseEndsAt para recuperar eventos Realtime perdidos (Issue #65)
  const isTimedPhaseExpired = Boolean(
    room?.id &&
      room.phaseEndsAt &&
      (isPhaseNight(room.phase) || room.phase === 'day_debate') &&
      secondsRemaining <= 0
  );

  useEffect(() => {
    if (!isTimedPhaseExpired || !room?.id) {
      return;
    }

    const watchedRoomId = room.id;
    let attempts = 0;
    const intervalId = setInterval(() => {
      if (!isMountedRef.current) {
        clearInterval(intervalId);
        return;
      }
      attempts += 1;
      void useCase
        .getRoom(watchedRoomId)
        .then((refreshed) => {
          if (isMountedRef.current) {
            acceptRoomSnapshot(refreshed);
          }
        })
        .catch(() => {
          // Falha transitória na releitura não bloqueia a sessão.
        });
      if (attempts >= NIGHT_SYNC_WATCHDOG_MAX_ATTEMPTS) {
        clearInterval(intervalId);
      }
    }, NIGHT_SYNC_WATCHDOG_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [
    acceptRoomSnapshot,
    isMountedRef,
    isTimedPhaseExpired,
    room?.currentRound,
    room?.id,
    room?.phase,
    useCase,
  ]);

  const handleToggleRoleVisibility = useCallback((): void => {
    setIsRoleVisible((prev) => !prev);
  }, []);

  const handleToggleNightCardVisibility = useCallback((): void => {
    clearNightHideTimeout();
    setIsNightCardRevealed((prev) => !prev);
  }, [clearNightHideTimeout]);

  const handleHideNightCard = useCallback((): void => {
    clearNightHideTimeout();
    setIsNightCardRevealed(false);
  }, [clearNightHideTimeout]);

  const handleDismissMissedNightActionNotice = useCallback((): void => {
    setMissedNightActionNotice(null);
  }, []);

  const handleSelectNightTarget = useCallback(
    (targetPlayerId: string): void => {
      setError(null);
      setSelectedNightTargetId(targetPlayerId);
    },
    [setError]
  );

  const handleSelectVoteTarget = useCallback(
    (targetIdOrSkip: string): void => {
      setError(null);
      setSelectedVoteTargetId(targetIdOrSkip);
    },
    [setError]
  );

  const handleSetReduceMotion = useCallback((enabled: boolean): void => {
    setReduceMotion(enabled);
  }, []);

  const isNightPhase = isPhaseNight(room?.phase);
  const phaseTimeline = buildPhaseTimeline(room?.phase, isDawnHighlightActive);

  const state: CidadeDormePhaseTimerState = {
    isNightPhase,
    isRoleVisible,
    isNightCardRevealed,
    hasSubmittedNightAction,
    confirmedNightActionLabel,
    missedNightActionNotice,
    selectedNightTargetId,
    selectedVoteTargetId,
    secondsRemaining,
    reduceMotion,
    phaseTimeline,
  };

  const actions: CidadeDormePhaseTimerActions = {
    setIsRoleVisible,
    setIsNightCardRevealed,
    setHasSubmittedNightAction,
    setConfirmedNightActionLabel,
    clearNightHideTimeout,
    scheduleNightActionAutoHide,
    scheduleNightVerdictAutoHide,
    syncPhaseTimerAndSelection,
    resetPhaseState,
    handleToggleRoleVisibility,
    handleToggleNightCardVisibility,
    handleHideNightCard,
    handleDismissMissedNightActionNotice,
    handleSelectNightTarget,
    handleSelectVoteTarget,
    handleSetReduceMotion,
  };

  return [state, actions];
}
