import { useCallback, useRef } from 'react';
import {
  cidadeDormeUseCases,
  isOnlineMultiplayerEnabled,
} from '@/di/container';
import type {
  CidadeDormePhase,
  CidadeDormePlayer,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import { DomainError } from '@/model/errors';
import type {
  CidadeDormeRoleMetadata,
  ICidadeDormeUseCases,
} from '@/usecase/iCidadeDormeUseCases';
import { useCidadeDormeLobbyViewModel } from '@/viewmodel/useCidadeDormeLobbyViewModel';
import {
  useCidadeDormePhaseTimerViewModel,
  type CidadeDormeTimelineStep,
  type CidadeDormeTimelineStepId,
} from '@/viewmodel/useCidadeDormePhaseTimerViewModel';
import {
  useCidadeDormeRoomSyncViewModel,
  type CidadeDormePendingAction,
} from '@/viewmodel/useCidadeDormeRoomSyncViewModel';
import type {
  CidadeDormeConfig,
  CidadeDormeRole,
} from '@/model/entities/multiplayerSession';

export type {
  CidadeDormePendingAction,
  CidadeDormeTimelineStep,
  CidadeDormeTimelineStepId,
};

export type CidadeDormeState = {
  room: CidadeDormeRoom | null;
  currentPlayerId: string | null;
  currentPlayer: CidadeDormePlayer | null;
  currentRoleMeta: CidadeDormeRoleMetadata | null;
  isCurrentPlayerHost: boolean;
  isRealtimeEnabled: boolean;
  isNightPhase: boolean;
  isRoleVisible: boolean;
  isNightCardRevealed: boolean;
  hasSubmittedNightAction: boolean;
  selectedNightTargetId: string | null;
  selectedVoteTargetId: string | null;
  secondsRemaining: number;
  reduceMotion: boolean;
  phaseTimeline: CidadeDormeTimelineStep[];
  aliveCount: number;
  eliminatedCount: number;
  loading: boolean;
  isLoadingVisible: boolean;
  isSlow: boolean;
  /** Jogada durante a partida passou de 4 s sem resposta do servidor. */
  isActionSlow: boolean;
  canRetry: boolean;
  pendingAction: CidadeDormePendingAction;
  isPlayersModalVisible: boolean;
  isLobbySettingsOpen: boolean;
  pinCopied: boolean;
  error: string | null;
  confirmingExit: boolean;
};

export type CidadeDormeActions = {
  handleCreateRoom: (hostNickname: string) => Promise<boolean>;
  handleJoinRoom: (code: string, nickname: string) => Promise<boolean>;
  handleRemovePlayer: (playerId: string) => Promise<void>;
  handleUpdateConfig: (
    partialConfig: Partial<CidadeDormeConfig>
  ) => Promise<void>;
  handleOpenLobbySettings: () => void;
  handleCloseLobbySettings: () => void;
  handleOpenPlayersModal: () => void;
  handleClosePlayersModal: () => void;
  handleCopyPin: () => void;
  handleStartMatch: (preferredRoles?: CidadeDormeRole[]) => Promise<void>;
  handleToggleRoleVisibility: () => void;
  handleConfirmRoleReady: (markAllReady?: boolean) => Promise<void>;
  handleToggleNightCardVisibility: () => void;
  handleHideNightCard: () => void;
  handleSelectNightTarget: (targetPlayerId: string) => void;
  handleConfirmAssassinTarget: (targetPlayerId?: string) => Promise<void>;
  handleConfirmAngelProtection: (
    protectedPlayerId?: string | null
  ) => Promise<void>;
  handleConfirmDetectiveInvestigation: (
    suspectPlayerId?: string | null
  ) => Promise<void>;
  handleAdvanceToDawn: () => Promise<void>;
  handleAutoAdvanceNightTurn: (
    expectedPhase?: CidadeDormePhase,
    expectedRound?: number
  ) => Promise<void>;
  handleStartVotingPhase: () => Promise<void>;
  handleSelectVoteTarget: (targetIdOrSkip: string) => void;
  handleCastVote: (targetIdOrSkip?: string) => Promise<void>;
  handleTallyVotes: () => Promise<void>;
  handleStartNextNight: () => Promise<void>;
  handleRestartMatch: () => Promise<void>;
  handleSetReduceMotion: (enabled: boolean) => void;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleExitArena: () => void;
  handleRetry: () => Promise<void>;
  handleCancelRequest: () => void;
};

export function useCidadeDormeViewModel(
  useCase: ICidadeDormeUseCases = cidadeDormeUseCases
): [CidadeDormeState, CidadeDormeActions] {
  const onRoomSnapshotAcceptedRef = useRef<(nextRoom: CidadeDormeRoom) => void>(
    () => {}
  );
  const onSessionClearedRef = useRef<() => void>(() => {});
  const onMatchStartedRef = useRef<() => void>(() => {});
  const onAutoAdvanceNightTurnRef = useRef<
    (
      expectedPhase?: CidadeDormePhase,
      expectedRound?: number
    ) => Promise<void>
  >(async () => {});

  const [syncState, syncActions] = useCidadeDormeRoomSyncViewModel({
    useCase,
    onRoomSnapshotAccepted: (nextRoom) =>
      onRoomSnapshotAcceptedRef.current(nextRoom),
    onSessionCleared: () => onSessionClearedRef.current(),
  });

  const {
    room,
    currentPlayerId,
    loading,
    isLoadingVisible,
    isSlow,
    isActionSlow,
    canRetry,
    pendingAction,
    error,
    confirmingExit,
  } = syncState;
  const {
    setRoom,
    setError,
    setPendingAction,
    pendingActionRef,
    isMountedRef,
    activeTimeoutsRef,
    acceptRoomSnapshot,
  } = syncActions;

  const activePlayerId = currentPlayerId ?? room?.hostId ?? '';
  const isCurrentPlayerHost = Boolean(
    room && (!currentPlayerId || room.hostId === currentPlayerId)
  );

  const [lobbyState, lobbyActions] = useCidadeDormeLobbyViewModel({
    useCase,
    room,
    isMountedRef,
    activeTimeoutsRef,
    pendingActionRef,
    setRoom,
    setLoading: syncActions.setLoading,
    setError,
    setPendingAction,
    resetSessionRefs: syncActions.resetSessionRefs,
    runWithConnectionTimeout: syncActions.runWithConnectionTimeout,
    runProgressiveRequest: syncActions.runProgressiveRequest,
    applyRoomState: syncActions.applyRoomState,
    acceptRoomSnapshot,
    onMatchStarted: () => onMatchStartedRef.current(),
  });

  const [phaseState, phaseActions] = useCidadeDormePhaseTimerViewModel({
    useCase,
    room,
    isCurrentPlayerHost,
    isMountedRef,
    activeTimeoutsRef,
    acceptRoomSnapshot,
    onAutoAdvanceNightTurn: (expectedPhase, expectedRound) =>
      onAutoAdvanceNightTurnRef.current(expectedPhase, expectedRound),
    setError,
    onPhaseLobbyExited: lobbyActions.handleCloseLobbySettings,
    onMatchFinished: lobbyActions.handleClosePlayersModal,
  });

  onRoomSnapshotAcceptedRef.current = phaseActions.syncPhaseTimerAndSelection;
  onSessionClearedRef.current = () => {
    phaseActions.resetPhaseState();
    lobbyActions.resetLobbyState();
  };
  onMatchStartedRef.current = () => {
    phaseActions.setIsRoleVisible(false);
  };

  const {
    setIsRoleVisible,
    setIsNightCardRevealed,
    setHasSubmittedNightAction,
    clearNightHideTimeout,
    scheduleNightVerdictAutoHide,
  } = phaseActions;

  const handleConfirmRoleReady = useCallback(
    async (markAllReady = false): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const previousRoom = room;
      const optimisticRoom: CidadeDormeRoom = {
        ...room,
        players: room.players.map((p) =>
          markAllReady || p.id === activePlayerId ? { ...p, isReady: true } : p
        ),
      };
      pendingActionRef.current = 'role_ready';
      setPendingAction('role_ready');
      setError(null);
      setIsRoleVisible(false);
      setRoom(optimisticRoom);
      try {
        const updated = await useCase.confirmPlayerReady(
          room.id,
          activePlayerId,
          markAllReady
        );
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (isMountedRef.current) {
          setRoom(previousRoom);
        }
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível confirmar a visualização do papel.');
        }
      } finally {
        pendingActionRef.current = null;
        if (isMountedRef.current) {
          setPendingAction(null);
        }
      }
    },
    [
      acceptRoomSnapshot,
      activePlayerId,
      isMountedRef,
      pendingActionRef,
      room,
      setError,
      setIsRoleVisible,
      setPendingAction,
      setRoom,
      useCase,
    ]
  );

  const handleConfirmAssassinTarget = useCallback(
    async (targetPlayerId?: string): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const chosen =
        targetPlayerId ?? phaseState.selectedNightTargetId ?? '';
      pendingActionRef.current = 'night_action';
      setPendingAction('night_action');
      try {
        setError(null);
        const updated = await useCase.submitAssassinTarget(
          room.id,
          activePlayerId,
          chosen
        );
        clearNightHideTimeout();
        setIsNightCardRevealed(false);
        setHasSubmittedNightAction(true);
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível registrar o alvo do Assassino.');
        }
      } finally {
        pendingActionRef.current = null;
        if (isMountedRef.current) {
          setPendingAction(null);
        }
      }
    },
    [
      acceptRoomSnapshot,
      activePlayerId,
      clearNightHideTimeout,
      isMountedRef,
      pendingActionRef,
      phaseState.selectedNightTargetId,
      room,
      setError,
      setHasSubmittedNightAction,
      setIsNightCardRevealed,
      setPendingAction,
      useCase,
    ]
  );

  const handleConfirmAngelProtection = useCallback(
    async (protectedPlayerId?: string | null): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const chosen =
        protectedPlayerId !== undefined
          ? protectedPlayerId
          : phaseState.selectedNightTargetId;
      pendingActionRef.current = 'night_action';
      setPendingAction('night_action');
      try {
        setError(null);
        const updated = await useCase.submitAngelProtection(
          room.id,
          activePlayerId,
          chosen
        );
        clearNightHideTimeout();
        setIsNightCardRevealed(false);
        setHasSubmittedNightAction(true);
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível registrar a proteção do Anjo.');
        }
      } finally {
        pendingActionRef.current = null;
        if (isMountedRef.current) {
          setPendingAction(null);
        }
      }
    },
    [
      acceptRoomSnapshot,
      activePlayerId,
      clearNightHideTimeout,
      isMountedRef,
      pendingActionRef,
      phaseState.selectedNightTargetId,
      room,
      setError,
      setHasSubmittedNightAction,
      setIsNightCardRevealed,
      setPendingAction,
      useCase,
    ]
  );

  const handleConfirmDetectiveInvestigation = useCallback(
    async (suspectPlayerId?: string | null): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const chosen =
        suspectPlayerId !== undefined
          ? suspectPlayerId
          : phaseState.selectedNightTargetId;
      pendingActionRef.current = 'night_action';
      setPendingAction('night_action');
      try {
        setError(null);
        const updated = await useCase.submitDetectiveInvestigation(
          room.id,
          activePlayerId,
          chosen
        );
        setHasSubmittedNightAction(true);
        acceptRoomSnapshot(updated);
        setIsNightCardRevealed(true);
        scheduleNightVerdictAutoHide();
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível investigar o suspeito.');
        }
      } finally {
        pendingActionRef.current = null;
        if (isMountedRef.current) {
          setPendingAction(null);
        }
      }
    },
    [
      acceptRoomSnapshot,
      activePlayerId,
      isMountedRef,
      pendingActionRef,
      phaseState.selectedNightTargetId,
      room,
      scheduleNightVerdictAutoHide,
      setError,
      setHasSubmittedNightAction,
      setIsNightCardRevealed,
      setPendingAction,
      useCase,
    ]
  );

  const handleAdvanceToDawn = useCallback(async (): Promise<void> => {
    if (!room) return;
    try {
      setError(null);
      const updated = await useCase.advanceToDawn(room.id);
      acceptRoomSnapshot(updated);
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError('Não foi possível avançar para o amanhecer.');
      }
    }
  }, [acceptRoomSnapshot, room, setError, useCase]);

  const handleAutoAdvanceNightTurn = useCallback(
    async (
      expectedPhase?: CidadeDormePhase,
      expectedRound?: number
    ): Promise<void> => {
      if (!room) return;
      try {
        setError(null);
        const updated = await useCase.autoAdvanceNightTurn(
          room.id,
          expectedPhase,
          expectedRound
        );
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível avançar o turno da noite.');
        }
      }
    },
    [acceptRoomSnapshot, room, setError, useCase]
  );

  onAutoAdvanceNightTurnRef.current = handleAutoAdvanceNightTurn;

  const handleStartVotingPhase = useCallback(async (): Promise<void> => {
    if (!room || pendingActionRef.current) return;
    pendingActionRef.current = 'start_voting';
    setPendingAction('start_voting');
    try {
      setError(null);
      const updated = await useCase.startVotingPhase(room.id);
      acceptRoomSnapshot(updated);
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError('Não foi possível iniciar a fase de votação.');
      }
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    isMountedRef,
    pendingActionRef,
    room,
    setError,
    setPendingAction,
    useCase,
  ]);

  const handleCastVote = useCallback(
    async (targetIdOrSkip?: string): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const chosen =
        targetIdOrSkip ?? phaseState.selectedVoteTargetId ?? '';
      const previousRoom = room;
      const optimisticRoom: CidadeDormeRoom = {
        ...room,
        votesByPlayerId: {
          ...room.votesByPlayerId,
          [activePlayerId]: chosen,
        },
        players: room.players.map((p) =>
          p.id === activePlayerId ? { ...p, hasVoted: true } : p
        ),
      };
      pendingActionRef.current = 'cast_vote';
      setPendingAction('cast_vote');
      setError(null);
      setRoom(optimisticRoom);
      try {
        const updated = await useCase.castVote(
          room.id,
          activePlayerId,
          chosen
        );
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (isMountedRef.current) {
          setRoom(previousRoom);
        }
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível registrar seu voto.');
        }
      } finally {
        pendingActionRef.current = null;
        if (isMountedRef.current) {
          setPendingAction(null);
        }
      }
    },
    [
      acceptRoomSnapshot,
      activePlayerId,
      isMountedRef,
      pendingActionRef,
      phaseState.selectedVoteTargetId,
      room,
      setError,
      setPendingAction,
      setRoom,
      useCase,
    ]
  );

  const handleTallyVotes = useCallback(async (): Promise<void> => {
    if (!room || pendingActionRef.current) return;
    pendingActionRef.current = 'tally_votes';
    setPendingAction('tally_votes');
    try {
      setError(null);
      const hasVotes =
        room.players.some((p) => p.hasVoted) ||
        Object.keys(room.votesByPlayerId).length > 0;
      if (!hasVotes && phaseState.selectedVoteTargetId) {
        await useCase.castVote(
          room.id,
          activePlayerId,
          phaseState.selectedVoteTargetId
        );
      }
      const updated = await useCase.tallyVotes(room.id);
      acceptRoomSnapshot(updated);
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError('Não foi possível apurar os votos da cidade.');
      }
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    activePlayerId,
    isMountedRef,
    pendingActionRef,
    phaseState.selectedVoteTargetId,
    room,
    setError,
    setPendingAction,
    useCase,
  ]);

  const handleStartNextNight = useCallback(async (): Promise<void> => {
    if (!room || pendingActionRef.current) return;
    pendingActionRef.current = 'next_night';
    setPendingAction('next_night');
    try {
      setError(null);
      const updated = await useCase.startNextNight(room.id);
      acceptRoomSnapshot(updated);
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError('Não foi possível iniciar a próxima noite.');
      }
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    isMountedRef,
    pendingActionRef,
    room,
    setError,
    setPendingAction,
    useCase,
  ]);

  const handleRestartMatch = useCallback(async (): Promise<void> => {
    if (!room || pendingActionRef.current) return;
    pendingActionRef.current = 'restart';
    setPendingAction('restart');
    try {
      setError(null);
      const restarted = await useCase.restartMatch(room.id);
      setIsRoleVisible(false);
      acceptRoomSnapshot(restarted);
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
      } else {
        setError('Não foi possível iniciar a revanche.');
      }
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    isMountedRef,
    pendingActionRef,
    room,
    setError,
    setIsRoleVisible,
    setPendingAction,
    useCase,
  ]);

  const currentPlayer: CidadeDormePlayer | null = room
    ? room.players.find((p) => p.id === activePlayerId) ?? null
    : null;

  const currentRoleMeta: CidadeDormeRoleMetadata | null = currentPlayer?.role
    ? useCase.getRoleMetadata(currentPlayer.role)
    : null;

  const aliveCount = room ? room.players.filter((p) => p.isAlive).length : 0;
  const eliminatedCount = room
    ? room.players.filter((p) => !p.isAlive).length
    : 0;

  const state: CidadeDormeState = {
    room,
    currentPlayerId,
    currentPlayer,
    currentRoleMeta,
    isCurrentPlayerHost,
    isRealtimeEnabled: isOnlineMultiplayerEnabled,
    isNightPhase: phaseState.isNightPhase,
    isRoleVisible: phaseState.isRoleVisible,
    isNightCardRevealed: phaseState.isNightCardRevealed,
    hasSubmittedNightAction: phaseState.hasSubmittedNightAction,
    selectedNightTargetId: phaseState.selectedNightTargetId,
    selectedVoteTargetId: phaseState.selectedVoteTargetId,
    secondsRemaining: phaseState.secondsRemaining,
    reduceMotion: phaseState.reduceMotion,
    phaseTimeline: phaseState.phaseTimeline,
    aliveCount,
    eliminatedCount,
    loading,
    isLoadingVisible,
    isSlow,
    isActionSlow,
    canRetry,
    pendingAction,
    isPlayersModalVisible: lobbyState.isPlayersModalVisible,
    isLobbySettingsOpen: lobbyState.isLobbySettingsOpen,
    pinCopied: lobbyState.pinCopied,
    error,
    confirmingExit,
  };

  const actions: CidadeDormeActions = {
    handleCreateRoom: lobbyActions.handleCreateRoom,
    handleJoinRoom: lobbyActions.handleJoinRoom,
    handleRemovePlayer: lobbyActions.handleRemovePlayer,
    handleUpdateConfig: lobbyActions.handleUpdateConfig,
    handleOpenLobbySettings: lobbyActions.handleOpenLobbySettings,
    handleCloseLobbySettings: lobbyActions.handleCloseLobbySettings,
    handleOpenPlayersModal: lobbyActions.handleOpenPlayersModal,
    handleClosePlayersModal: lobbyActions.handleClosePlayersModal,
    handleCopyPin: lobbyActions.handleCopyPin,
    handleStartMatch: lobbyActions.handleStartMatch,
    handleToggleRoleVisibility: phaseActions.handleToggleRoleVisibility,
    handleConfirmRoleReady,
    handleToggleNightCardVisibility:
      phaseActions.handleToggleNightCardVisibility,
    handleHideNightCard: phaseActions.handleHideNightCard,
    handleSelectNightTarget: phaseActions.handleSelectNightTarget,
    handleConfirmAssassinTarget,
    handleConfirmAngelProtection,
    handleConfirmDetectiveInvestigation,
    handleAdvanceToDawn,
    handleAutoAdvanceNightTurn,
    handleStartVotingPhase,
    handleSelectVoteTarget: phaseActions.handleSelectVoteTarget,
    handleCastVote,
    handleTallyVotes,
    handleStartNextNight,
    handleRestartMatch,
    handleSetReduceMotion: phaseActions.handleSetReduceMotion,
    handleRequestExit: syncActions.handleRequestExit,
    handleCancelExit: syncActions.handleCancelExit,
    handleExitArena: syncActions.handleExitArena,
    handleRetry: syncActions.handleRetry,
    handleCancelRequest: syncActions.handleCancelRequest,
  };

  return [state, actions];
}
