import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cidadeDormeUseCases,
  isOnlineMultiplayerEnabled,
} from '@/di/container';
import type {
  ErrorFieldTarget,
  ErrorVisualKind,
} from '@/model/entities/errorFeedback';
import type {
  CidadeDormePhase,
  CidadeDormePlayer,
  CidadeDormeRoom,
  CidadeDormeVotingProgress,
} from '@/model/entities/multiplayerSession';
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
  CidadeDormeVoteReport,
} from '@/model/entities/multiplayerSession';

function joinPortugueseNames(names: string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

export function formatCidadeDormeVoteOutcome(
  voteReport: CidadeDormeVoteReport,
  players: CidadeDormePlayer[]
): string {
  const eligibleVoters = players.filter(
    (p) => p.isAlive || p.id === voteReport.eliminatedPlayerId
  ).length;
  const playerEntries = Object.entries(voteReport.voteCounts).filter(
    ([, count]) => count > 0
  );
  const totalPlayerVotes = playerEntries.reduce(
    (sum, [, count]) => sum + count,
    0
  );
  const totalVotesCast = totalPlayerVotes + voteReport.skipCount;
  const missingVotes = Math.max(0, eligibleVoters - totalVotesCast);

  const missingSuffix =
    missingVotes > 0 && eligibleVoters > 0
      ? missingVotes === 1
        ? ` 1 de ${eligibleVoters} jogadores não votou.`
        : ` ${missingVotes} de ${eligibleVoters} jogadores não votaram.`
      : '';

  if (voteReport.eliminatedNickname) {
    return `A maioria simples votou pela eliminação de ${voteReport.eliminatedNickname}.${missingSuffix}`;
  }

  if (totalVotesCast === 0) {
    return eligibleVoters > 0
      ? `Nenhum voto foi registrado nesta votação. ${eligibleVoters} de ${eligibleVoters} jogadores não votaram.`
      : 'Nenhum voto foi registrado nesta votação.';
  }

  const maxPlayerVotes = playerEntries.reduce(
    (max, [, count]) => Math.max(max, count),
    0
  );
  const tiedPlayerNames = playerEntries
    .filter(([, count]) => count === maxPlayerVotes)
    .map(
      ([playerId]) =>
        players.find((p) => p.id === playerId)?.nickname ?? 'Jogador'
    );

  if (voteReport.skipCount > maxPlayerVotes) {
    const unit = voteReport.skipCount === 1 ? 'voto' : 'votos';
    return `A maioria escolheu Pular Voto (${voteReport.skipCount} ${unit}).${missingSuffix}`;
  }

  if (voteReport.skipCount === maxPlayerVotes && maxPlayerVotes > 0) {
    const unit = maxPlayerVotes === 1 ? 'voto' : 'votos';
    return `Houve empate entre ${joinPortugueseNames([...tiedPlayerNames, 'Pular Voto'])} (${maxPlayerVotes} ${unit} cada).${missingSuffix}`;
  }

  if (tiedPlayerNames.length >= 2) {
    const unit = maxPlayerVotes === 1 ? 'voto' : 'votos';
    return `Houve empate entre ${joinPortugueseNames(tiedPlayerNames)} (${maxPlayerVotes} ${unit} cada).${missingSuffix}`;
  }

  return `Não houve consenso na votação.${missingSuffix}`;
}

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
  /** Andamento da votação secreta (só na `day_voting`), sem expor votos (#192). */
  votingProgress: CidadeDormeVotingProgress | null;
  /** O Moderador abriu a votação antes do cronômetro do debate zerar (#192). */
  isDebateEndedEarly: boolean;
  /** O cronômetro da votação chegou a 00:00 e falta o Moderador apurar (#192). */
  isVotingTimeUp: boolean;
  /** Modal "Apurar com N/M votos?" aberto para o Moderador (#192). */
  confirmingPartialTally: boolean;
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
  errorVisualKind: ErrorVisualKind | null;
  errorFieldTarget: ErrorFieldTarget | null;
  confirmingExit: boolean;
  voteOutcomeSummary: string | null;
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
  /** Apura direto com todos os votos; com votos faltando, pede confirmação (#192). */
  handleRequestTallyVotes: () => Promise<void>;
  handleCancelPartialTally: () => void;
  handleConfirmPartialTally: () => Promise<void>;
  handleStartNextNight: () => Promise<void>;
  handleRestartMatch: () => Promise<void>;
  handleSetReduceMotion: (enabled: boolean) => void;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleExitArena: () => void;
  handleDismissError: () => void;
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
    errorVisualKind,
    errorFieldTarget,
    confirmingExit,
  } = syncState;
  const {
    setRoom,
    setError,
    applyError,
    clearError,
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
    applyError,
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
        applyError(
          err,
          'Não foi possível confirmar a visualização do papel. Tente novamente.'
        );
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
      applyError,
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
        applyError(
          err,
          'Não foi possível registrar o alvo do Assassino. Tente novamente.'
        );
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
      applyError,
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
        applyError(
          err,
          'Não foi possível registrar a proteção do Anjo. Tente novamente.'
        );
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
      applyError,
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
        applyError(
          err,
          'Não foi possível investigar o suspeito. Tente novamente.'
        );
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
      applyError,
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
      applyError(
        err,
        'Não foi possível avançar para o amanhecer. Tente novamente.'
      );
    }
  }, [acceptRoomSnapshot, applyError, room, setError, useCase]);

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
        applyError(
          err,
          'Não foi possível avançar o turno da noite. Tente novamente.'
        );
      }
    },
    [acceptRoomSnapshot, applyError, room, setError, useCase]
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
      applyError(
        err,
        'Não foi possível iniciar a fase de votação. Tente novamente.'
      );
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    applyError,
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
        applyError(
          err,
          'Não foi possível registrar seu voto. Tente novamente.'
        );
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
      applyError,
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
      applyError(
        err,
        'Não foi possível apurar os votos da cidade. Tente novamente.'
      );
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    activePlayerId,
    applyError,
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
      applyError(
        err,
        'Não foi possível iniciar a próxima noite. Tente novamente.'
      );
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    applyError,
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
      applyError(
        err,
        'Não foi possível iniciar a revanche. Tente novamente.'
      );
    } finally {
      pendingActionRef.current = null;
      if (isMountedRef.current) {
        setPendingAction(null);
      }
    }
  }, [
    acceptRoomSnapshot,
    applyError,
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

  // Votação (#192): quórum, confirmação de apuração parcial e aviso de debate encerrado.
  const [confirmingPartialTally, setConfirmingPartialTally] =
    useState<boolean>(false);
  const isVotingPhase = room?.phase === 'day_voting';
  const votingProgress: CidadeDormeVotingProgress | null =
    room && isVotingPhase ? useCase.getVotingProgress(room) : null;
  const isDebateEndedEarly = room ? useCase.isDebateEndedEarly(room) : false;
  const isVotingTimeUp =
    isVotingPhase &&
    Boolean(room?.phaseEndsAt) &&
    phaseState.secondsRemaining <= 0;

  useEffect(() => {
    if (!isVotingPhase) {
      setConfirmingPartialTally(false);
    }
  }, [isVotingPhase]);

  const handleRequestTallyVotes = useCallback(async (): Promise<void> => {
    if (votingProgress && !votingProgress.isComplete) {
      setConfirmingPartialTally(true);
      return;
    }
    await handleTallyVotes();
  }, [handleTallyVotes, votingProgress]);

  const handleCancelPartialTally = useCallback((): void => {
    setConfirmingPartialTally(false);
  }, []);

  const handleConfirmPartialTally = useCallback(async (): Promise<void> => {
    setConfirmingPartialTally(false);
    await handleTallyVotes();
  }, [handleTallyVotes]);

  const currentRoleMeta: CidadeDormeRoleMetadata | null = currentPlayer?.role
    ? useCase.getRoleMetadata(currentPlayer.role)
    : null;

  const aliveCount = room ? room.players.filter((p) => p.isAlive).length : 0;
  const eliminatedCount = room
    ? room.players.filter((p) => !p.isAlive).length
    : 0;
  const voteOutcomeSummary = room?.voteReport
    ? formatCidadeDormeVoteOutcome(room.voteReport, room.players)
    : null;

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
    votingProgress,
    isDebateEndedEarly,
    isVotingTimeUp,
    confirmingPartialTally,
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
    errorVisualKind,
    errorFieldTarget,
    confirmingExit,
    voteOutcomeSummary,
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
    handleRequestTallyVotes,
    handleCancelPartialTally,
    handleConfirmPartialTally,
    handleStartNextNight,
    handleRestartMatch,
    handleSetReduceMotion: phaseActions.handleSetReduceMotion,
    handleRequestExit: syncActions.handleRequestExit,
    handleCancelExit: syncActions.handleCancelExit,
    handleExitArena: syncActions.handleExitArena,
    handleDismissError: clearError,
    handleRetry: syncActions.handleRetry,
    handleCancelRequest: syncActions.handleCancelRequest,
  };

  return [state, actions];
}
