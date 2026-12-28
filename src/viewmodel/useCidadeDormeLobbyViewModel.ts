import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import type {
  CidadeDormeConfig,
  CidadeDormeRole,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import { DomainError, TimeoutError } from '@/model/errors';
import type { ICidadeDormeUseCases } from '@/usecase/iCidadeDormeUseCases';
import type { CidadeDormePendingAction } from '@/viewmodel/useCidadeDormeRoomSyncViewModel';
import type { ProgressiveRequestActions } from '@/viewmodel/useProgressiveRequestViewModel';

const PIN_COPIED_FEEDBACK_MS = 2_000;

function rollbackCidadeDormeRoom(
  current: CidadeDormeRoom | null,
  previous: CidadeDormeRoom
): CidadeDormeRoom | null {
  if (!current || current.id !== previous.id) return current;
  if ((current.version ?? 0) > (previous.version ?? 0)) return current;
  return previous;
}

export type CidadeDormeLobbyOptions = {
  useCase: ICidadeDormeUseCases;
  room: CidadeDormeRoom | null;
  isMountedRef: MutableRefObject<boolean>;
  activeTimeoutsRef: MutableRefObject<Set<ReturnType<typeof setTimeout>>>;
  pendingActionRef: MutableRefObject<CidadeDormePendingAction>;
  setRoom: Dispatch<SetStateAction<CidadeDormeRoom | null>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  applyError?: (err: unknown, fallback: string) => void;
  setPendingAction: Dispatch<SetStateAction<CidadeDormePendingAction>>;
  resetSessionRefs: () => void;
  runWithConnectionTimeout: <T>(operation: Promise<T>) => Promise<T>;
  runProgressiveRequest?: ProgressiveRequestActions['run'];
  applyRoomState: (loadedRoom: CidadeDormeRoom) => Promise<void>;
  acceptRoomSnapshot: (
    nextRoom: CidadeDormeRoom,
    knownPlayerId?: string | null
  ) => boolean;
  onMatchStarted?: () => void;
  onEntrySuccess?: (nickname: string, roomCode: string) => void;
};

export type CidadeDormeLobbyState = {
  isPlayersModalVisible: boolean;
  isLobbySettingsOpen: boolean;
  pinCopied: boolean;
};

export type CidadeDormeLobbyActions = {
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
  resetLobbyState: () => void;
};

export function useCidadeDormeLobbyViewModel(
  options: CidadeDormeLobbyOptions
): [CidadeDormeLobbyState, CidadeDormeLobbyActions] {
  const {
    useCase,
    room,
    isMountedRef,
    activeTimeoutsRef,
    pendingActionRef,
    setRoom,
    setLoading,
    setError,
    applyError,
    setPendingAction,
    resetSessionRefs,
    runWithConnectionTimeout,
    runProgressiveRequest,
    applyRoomState,
    acceptRoomSnapshot,
    onMatchStarted,
    onEntrySuccess,
  } = options;

  const [isPlayersModalVisible, setIsPlayersModalVisible] =
    useState<boolean>(false);
  const [isLobbySettingsOpen, setIsLobbySettingsOpen] =
    useState<boolean>(false);
  const [pinCopied, setPinCopied] = useState<boolean>(false);

  const pinCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      pinCopiedTimeoutRef.current = null;
    };
  }, []);

  const resetLobbyState = useCallback((): void => {
    setIsPlayersModalVisible(false);
    setIsLobbySettingsOpen(false);
    setPinCopied(false);
  }, []);

  // Desfaz no servidor uma criação/entrada que a tela abandonou (Cancelar ou
  // timeout), evitando jogador "fantasma" e apelido bloqueado ao tentar de novo.
  const leaveAbandonedRoom = useCallback(
    async (abandonedRoom: CidadeDormeRoom): Promise<void> => {
      const playerId = await useCase.getLocalPlayerId(abandonedRoom.id);
      if (playerId) {
        await useCase.leaveRoom(abandonedRoom.id, playerId);
      }
    },
    [useCase]
  );

  // O limite de 10 s rejeita a promessa, mas a requisição original continua:
  // se ela concluir depois do timeout, sai da sala para não deixar fantasma.
  const runRoomEntryWithTimeout = useCallback(
    (request: Promise<CidadeDormeRoom>): Promise<CidadeDormeRoom> =>
      runWithConnectionTimeout(request).catch((err: unknown) => {
        if (err instanceof TimeoutError) {
          void request.then(leaveAbandonedRoom).catch(() => undefined);
        }
        throw err;
      }),
    [leaveAbandonedRoom, runWithConnectionTimeout]
  );

  const handleCreateRoom = useCallback(
    async (hostNickname: string): Promise<boolean> => {
      setError(null);
      resetSessionRefs();
      const execute = () => runRoomEntryWithTimeout(useCase.createRoom(hostNickname));
      if (runProgressiveRequest) {
        const outcome = await runProgressiveRequest(execute, {
          onLateSuccess: leaveAbandonedRoom,
          onSuccess: async (created) => {
            if (!isMountedRef.current) return;
            await applyRoomState(created);
            onEntrySuccess?.(hostNickname, created.code);
          },
          onError: (err) => {
            if (!isMountedRef.current) return;
            const fallback = 'Não foi possível criar a sala de Cidade Dorme.';
            if (applyError) {
              applyError(err, fallback);
            } else if (err instanceof DomainError) {
              setError(err.message);
            } else {
              setError(fallback);
            }
          },
        });
        return outcome.status === 'success';
      }
      setLoading(true);
      try {
        const created = await execute();
        if (!isMountedRef.current) return false;
        await applyRoomState(created);
        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current) return false;
        const fallback =
          'Não foi possível criar a sala de Cidade Dorme. Tente novamente.';
        if (applyError) {
          applyError(err, fallback);
        } else if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(fallback);
        }
        return false;
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    },
    [
      applyError,
      applyRoomState,
      isMountedRef,
      resetSessionRefs,
      leaveAbandonedRoom,
      onEntrySuccess,
      runProgressiveRequest,
      runRoomEntryWithTimeout,
      setError,
      setLoading,
      useCase,
    ]
  );

  const handleJoinRoom = useCallback(
    async (code: string, nickname: string): Promise<boolean> => {
      setError(null);
      resetSessionRefs();
      const execute = () => runRoomEntryWithTimeout(useCase.joinRoom(code, nickname));
      if (runProgressiveRequest) {
        const outcome = await runProgressiveRequest(execute, {
          onLateSuccess: leaveAbandonedRoom,
          onSuccess: async (joined) => {
            if (!isMountedRef.current) return;
            await applyRoomState(joined);
            onEntrySuccess?.(nickname, joined.code);
          },
          onError: (err) => {
            if (!isMountedRef.current) return;
            const fallback = 'Não foi possível entrar na sala informada.';
            if (applyError) {
              applyError(err, fallback);
            } else if (err instanceof DomainError) {
              setError(err.message);
            } else {
              setError(fallback);
            }
          },
        });
        return outcome.status === 'success';
      }
      setLoading(true);
      try {
        const joined = await execute();
        if (!isMountedRef.current) return false;
        await applyRoomState(joined);
        return true;
      } catch (err: unknown) {
        if (!isMountedRef.current) return false;
        const fallback =
          'Não foi possível entrar na sala informada. Confira o PIN e tente novamente.';
        if (applyError) {
          applyError(err, fallback);
        } else if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(fallback);
        }
        return false;
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    },
    [
      applyError,
      applyRoomState,
      isMountedRef,
      resetSessionRefs,
      leaveAbandonedRoom,
      onEntrySuccess,
      runProgressiveRequest,
      runRoomEntryWithTimeout,
      setError,
      setLoading,
      useCase,
    ]
  );

  const handleRemovePlayer = useCallback(
    async (playerId: string): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const previousRoom = room;
      pendingActionRef.current = 'remove_player';
      setPendingAction('remove_player');
      setError(null);
      setRoom((prev) =>
        prev && prev.id === previousRoom.id
          ? {
              ...prev,
              players: prev.players.filter((p) => p.id !== playerId),
            }
          : prev
      );
      try {
        const updated = await useCase.removePlayer(room.id, playerId);
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (isMountedRef.current) {
          setRoom((prev) => rollbackCidadeDormeRoom(prev, previousRoom));
        }
        const fallback =
          'Não foi possível remover o participante. Tente novamente.';
        if (applyError) {
          applyError(err, fallback);
        } else if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(fallback);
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
      applyError,
      isMountedRef,
      pendingActionRef,
      room,
      setError,
      setPendingAction,
      setRoom,
      useCase,
    ]
  );

  const handleUpdateConfig = useCallback(
    async (partialConfig: Partial<CidadeDormeConfig>): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      const previousRoom = room;
      const optimisticRoom: CidadeDormeRoom = {
        ...room,
        config: {
          ...room.config,
          ...partialConfig,
        },
      };
      pendingActionRef.current = 'config';
      setPendingAction('config');
      setError(null);
      setRoom(optimisticRoom);
      try {
        const updated = await useCase.updateConfig(room.id, partialConfig);
        acceptRoomSnapshot(updated);
      } catch (err: unknown) {
        if (isMountedRef.current) {
          setRoom((prev) => rollbackCidadeDormeRoom(prev, previousRoom));
        }
        if (applyError) {
          applyError(
            err,
            'Não foi possível atualizar as configurações da sala. Tente novamente.'
          );
        } else if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(
            'Não foi possível atualizar as configurações da sala. Tente novamente.'
          );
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
      applyError,
      isMountedRef,
      pendingActionRef,
      room,
      setError,
      setPendingAction,
      setRoom,
      useCase,
    ]
  );

  const handleOpenLobbySettings = useCallback((): void => {
    setIsLobbySettingsOpen(true);
  }, []);

  const handleCloseLobbySettings = useCallback((): void => {
    setIsLobbySettingsOpen(false);
  }, []);

  const handleOpenPlayersModal = useCallback((): void => {
    setIsPlayersModalVisible(true);
  }, []);

  const handleClosePlayersModal = useCallback((): void => {
    setIsPlayersModalVisible(false);
  }, []);

  const handleCopyPin = useCallback((): void => {
    if (pinCopiedTimeoutRef.current !== null) {
      clearTimeout(pinCopiedTimeoutRef.current);
      activeTimeoutsRef.current.delete(pinCopiedTimeoutRef.current);
    }
    setPinCopied(true);
    const timeoutId = setTimeout(() => {
      activeTimeoutsRef.current.delete(timeoutId);
      if (pinCopiedTimeoutRef.current === timeoutId) {
        pinCopiedTimeoutRef.current = null;
      }
      if (isMountedRef.current) {
        setPinCopied(false);
      }
    }, PIN_COPIED_FEEDBACK_MS);
    pinCopiedTimeoutRef.current = timeoutId;
    activeTimeoutsRef.current.add(timeoutId);
  }, [activeTimeoutsRef, isMountedRef]);

  const handleStartMatch = useCallback(
    async (preferredRoles?: CidadeDormeRole[]): Promise<void> => {
      if (!room || pendingActionRef.current) return;
      pendingActionRef.current = 'start_match';
      setPendingAction('start_match');
      try {
        setError(null);
        const started = await useCase.startMatch(room.id, preferredRoles);
        onMatchStarted?.();
        setIsLobbySettingsOpen(false);
        acceptRoomSnapshot(started);
      } catch (err: unknown) {
        const fallback =
          'Não foi possível distribuir os papéis da partida. Tente novamente.';
        if (applyError) {
          applyError(err, fallback);
        } else if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(fallback);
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
      applyError,
      isMountedRef,
      onMatchStarted,
      pendingActionRef,
      room,
      setError,
      setPendingAction,
      useCase,
    ]
  );

  const state: CidadeDormeLobbyState = {
    isPlayersModalVisible,
    isLobbySettingsOpen,
    pinCopied,
  };

  const actions: CidadeDormeLobbyActions = {
    handleCreateRoom,
    handleJoinRoom,
    handleRemovePlayer,
    handleUpdateConfig,
    handleOpenLobbySettings,
    handleCloseLobbySettings,
    handleOpenPlayersModal,
    handleClosePlayersModal,
    handleCopyPin,
    handleStartMatch,
    resetLobbyState,
  };

  return [state, actions];
}
