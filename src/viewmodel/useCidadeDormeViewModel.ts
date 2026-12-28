import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cidadeDormeUseCases,
  isOnlineMultiplayerEnabled,
  multiplayerEntryPreferenceUseCases,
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
  RoomConnectionStatus,
} from '@/model/entities/multiplayerSession';
import { DomainError } from '@/model/errors';
import type {
  CidadeDormeRoleMetadata,
  ICidadeDormeUseCases,
} from '@/usecase/iCidadeDormeUseCases';
import type { IMultiplayerEntryPreferenceUseCases } from '@/usecase/iMultiplayerEntryPreferenceUseCases';
import { useCidadeDormeLobbyViewModel } from '@/viewmodel/useCidadeDormeLobbyViewModel';
import {
  useCidadeDormePhaseTimerViewModel,
  type CidadeDormeTimelineStep,
  type CidadeDormeTimelineStepId,
} from '@/viewmodel/useCidadeDormePhaseTimerViewModel';
import {
  useHostModerationViewModel,
} from '@/viewmodel/useHostModerationViewModel';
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

function rollbackCidadeDormeRoom(
  current: CidadeDormeRoom | null,
  previous: CidadeDormeRoom
): CidadeDormeRoom | null {
  if (!current || current.id !== previous.id) return current;
  if ((current.version ?? 0) > (previous.version ?? 0)) return current;
  return previous;
}

export type CidadeDormeState = {
  room: CidadeDormeRoom | null;
  currentPlayerId: string | null;
  currentPlayer: CidadeDormePlayer | null;
  currentRoleMeta: CidadeDormeRoleMetadata | null;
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
  isNightPhase: boolean;
  isRoleVisible: boolean;
  isNightCardRevealed: boolean;
  hasSubmittedNightAction: boolean;
  confirmedNightActionLabel: string | null;
  missedNightActionNotice: string | null;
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
  connectionStatus: RoomConnectionStatus;
  roomClosedMessage: string | null;
  /** Sala encerrada no servidor: a tela some com as ações da partida. */
  isRoomClosed: boolean;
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
  handleDismissMissedNightActionNotice: () => void;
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
  handleReturnToEntry: () => void;
  /** "Tentar novamente" do aviso de sem conexão: reconecta o tempo real agora. */
  handleReconnect: () => void;
  handleDismissError: () => void;
  handleDismissHostTransferNotice: () => void;
  handleRetry: () => Promise<void>;
  handleCancelRequest: () => void;
};

export function useCidadeDormeViewModel(
  useCase: ICidadeDormeUseCases = cidadeDormeUseCases,
  entryPreferenceUseCase: IMultiplayerEntryPreferenceUseCases = multiplayerEntryPreferenceUseCases
): [CidadeDormeState, CidadeDormeActions] {
  const [savedNickname, setSavedNickname] = useState<string>('');
  const [savedRoomCode, setSavedRoomCode] = useState<string>('');
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(
    Boolean(entryPreferenceUseCase)
  );
  const hasAttemptedRestoreRef = useRef<boolean>(false);

  const clearSavedRoomPin = useCallback((): void => {
    setSavedRoomCode('');
    if (!entryPreferenceUseCase) return;
    void entryPreferenceUseCase.clearRoomPin('cidade-dorme').catch(() => {
      // Limpeza best-effort: sessão em memória já foi invalidada.
    });
  }, [entryPreferenceUseCase]);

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
    onSessionCleared: () => {
      onSessionClearedRef.current();
      clearSavedRoomPin();
    },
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
    connectionStatus,
    roomClosedMessage,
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
    applyRoomState: applySyncRoomState,
  } = syncActions;

  const activePlayerId = currentPlayerId ?? room?.hostId ?? '';
  const isCurrentPlayerHost = Boolean(
    room && (!currentPlayerId || room.hostId === currentPlayerId)
  );
  const [hostModerationState, hostModerationActions] =
    useHostModerationViewModel({
      room,
      isCurrentPlayerHost,
      defaultExitDescription:
        'A sessão continua para os demais jogadores da roda.',
    });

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
    onEntrySuccess: (nickname, roomCode) => {
      if (!entryPreferenceUseCase) return;
      void entryPreferenceUseCase
        .saveEntryPreference('cidade-dorme', nickname, roomCode)
        .then((pref) => {
          if (pref.lastNickname) setSavedNickname(pref.lastNickname);
          if (pref.lastPinByGame['cidade-dorme']) {
            setSavedRoomCode(pref.lastPinByGame['cidade-dorme']);
          }
        })
        .catch(() => {});
    },
  });

  const [phaseState, phaseActions] = useCidadeDormePhaseTimerViewModel({
    useCase,
    room,
    activePlayerId,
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
    setConfirmedNightActionLabel,
    scheduleNightActionAutoHide,
    scheduleNightVerdictAutoHide,
  } = phaseActions;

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
        const savedPin = pref.lastPinByGame['cidade-dorme'] ?? '';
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
            await entryPreferenceUseCase
              .clearRoomPin('cidade-dorme')
              .catch(() => {});
            if (!active) return;
            setSavedRoomCode('');
            applyError(
              new DomainError(
                'Sua sessão anterior não está mais ativa nesta sala. Entre novamente com o PIN ou crie outra sala.',
                { code: 'NOT_FOUND' }
              ),
              'Sua sessão anterior não está mais ativa nesta sala.'
            );
            return;
          }
          await applySyncRoomState(restored);
        } catch (err: unknown) {
          if (!active) return;
          if (
            err instanceof DomainError &&
            (err.code === 'NOT_FOUND' || err.code === 'PLAYER_KICKED')
          ) {
            await entryPreferenceUseCase
              .clearRoomPin('cidade-dorme')
              .catch(() => {});
            if (!active) return;
            setSavedRoomCode('');
            if (err.code === 'PLAYER_KICKED') {
              applyError(err, 'Você foi removido da sala pelo Moderador.');
            } else {
              applyError(
                new DomainError(
                  'Sua sala anterior foi encerrada. Crie uma nova ou entre com outro PIN.',
                  { code: 'NOT_FOUND' }
                ),
                'Sua sala anterior foi encerrada.'
              );
            }
          } else {
            applyError(
              err,
              'Não foi possível reconectar à sua sala anterior. Verifique sua internet e toque em "Entrar na Sala" para tentar novamente.'
            );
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
  }, [
    applyError,
    applySyncRoomState,
    entryPreferenceUseCase,
    useCase,
  ]);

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
          setRoom((prev) => rollbackCidadeDormeRoom(prev, previousRoom));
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
        const targetNickname =
          room.players.find((p) => p.id === chosen)?.nickname ??
          'o alvo selecionado';
        setHasSubmittedNightAction(true);
        setConfirmedNightActionLabel(`Alvo confirmado: ${targetNickname}`);
        acceptRoomSnapshot(updated);
        if (updated.phase === room.phase) {
          setIsNightCardRevealed(true);
          scheduleNightActionAutoHide();
        }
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
      isMountedRef,
      pendingActionRef,
      phaseState.selectedNightTargetId,
      room,
      scheduleNightActionAutoHide,
      setConfirmedNightActionLabel,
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
        const protectedNickname = chosen
          ? (room.players.find((p) => p.id === chosen)?.nickname ??
            'o jogador escolhido')
          : null;
        setHasSubmittedNightAction(true);
        setConfirmedNightActionLabel(
          protectedNickname
            ? `Você protegeu ${protectedNickname} esta noite`
            : 'Proteção confirmada para esta noite'
        );
        acceptRoomSnapshot(updated);
        if (updated.phase === room.phase) {
          setIsNightCardRevealed(true);
          scheduleNightActionAutoHide();
        }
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
      isMountedRef,
      pendingActionRef,
      phaseState.selectedNightTargetId,
      room,
      scheduleNightActionAutoHide,
      setConfirmedNightActionLabel,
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
          setRoom((prev) => rollbackCidadeDormeRoom(prev, previousRoom));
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
    ? room.players.filter((p) => !p.isAlive && !p.isSpectator).length
    : 0;
  const voteOutcomeSummary = room ? useCase.formatVoteOutcome(room) : null;

  const state: CidadeDormeState = {
    room,
    currentPlayerId,
    currentPlayer,
    currentRoleMeta,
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
    isNightPhase: phaseState.isNightPhase,
    isRoleVisible: phaseState.isRoleVisible,
    isNightCardRevealed: phaseState.isNightCardRevealed,
    hasSubmittedNightAction: phaseState.hasSubmittedNightAction,
    confirmedNightActionLabel: phaseState.confirmedNightActionLabel,
    missedNightActionNotice: phaseState.missedNightActionNotice,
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
    connectionStatus: syncState.connectionStatus,
    roomClosedMessage: syncState.roomClosedMessage,
    isRoomClosed: syncState.connectionStatus === 'closed',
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
    handleDismissMissedNightActionNotice:
      phaseActions.handleDismissMissedNightActionNotice,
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
    handleReturnToEntry: syncActions.handleReturnToEntry,
    handleReconnect: syncActions.handleReconnect,
    handleDismissError: clearError,
    handleDismissHostTransferNotice:
      hostModerationActions.handleDismissHostTransferNotice,
    handleRetry: syncActions.handleRetry,
    handleCancelRequest: syncActions.handleCancelRequest,
  };

  return [state, actions];
}
