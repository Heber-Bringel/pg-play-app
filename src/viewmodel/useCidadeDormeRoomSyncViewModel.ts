import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { useRouter } from 'expo-router';
import { cidadeDormeUseCases } from '@/di/container';
import type { CidadeDormeRoom } from '@/model/entities/multiplayerSession';
import { DomainError, TimeoutError } from '@/model/errors';
import type { ICidadeDormeUseCases } from '@/usecase/iCidadeDormeUseCases';
import {
  useProgressiveRequestViewModel,
  useSlowPendingFlag,
  type ProgressiveRequestActions,
} from '@/viewmodel/useProgressiveRequestViewModel';

const CONNECTION_TIMEOUT_MS = 10_000;

export type CidadeDormePendingAction =
  | 'config'
  | 'remove_player'
  | 'start_match'
  | 'role_ready'
  | 'night_action'
  | 'start_voting'
  | 'cast_vote'
  | 'tally_votes'
  | 'next_night'
  | 'restart'
  | null;

export type CidadeDormeRoomSyncOptions = {
  useCase?: ICidadeDormeUseCases;
  onRoomSnapshotAccepted?: (room: CidadeDormeRoom) => void;
  onSessionCleared?: () => void;
};

export type CidadeDormeRoomSyncState = {
  room: CidadeDormeRoom | null;
  currentPlayerId: string | null;
  loading: boolean;
  isLoadingVisible: boolean;
  isSlow: boolean;
  /** Jogada durante a partida passou de 4 s sem resposta do servidor. */
  isActionSlow: boolean;
  canRetry: boolean;
  pendingAction: CidadeDormePendingAction;
  error: string | null;
  confirmingExit: boolean;
};

export type CidadeDormeRoomSyncActions = {
  setRoom: Dispatch<SetStateAction<CidadeDormeRoom | null>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  setPendingAction: Dispatch<SetStateAction<CidadeDormePendingAction>>;
  pendingActionRef: MutableRefObject<CidadeDormePendingAction>;
  isMountedRef: MutableRefObject<boolean>;
  activeTimeoutsRef: MutableRefObject<Set<ReturnType<typeof setTimeout>>>;
  resetSessionRefs: () => void;
  runWithConnectionTimeout: <T>(operation: Promise<T>) => Promise<T>;
  acceptRoomSnapshot: (
    nextRoom: CidadeDormeRoom,
    knownPlayerId?: string | null
  ) => boolean;
  applyRoomState: (loadedRoom: CidadeDormeRoom) => Promise<void>;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleExitArena: () => void;
  handleRetry: () => Promise<void>;
  runProgressiveRequest: ProgressiveRequestActions['run'];
  handleCancelRequest: () => void;
};

export function useCidadeDormeRoomSyncViewModel(
  options: CidadeDormeRoomSyncOptions = {}
): [CidadeDormeRoomSyncState, CidadeDormeRoomSyncActions] {
  const {
    useCase = cidadeDormeUseCases,
    onRoomSnapshotAccepted,
    onSessionCleared,
  } = options;
  const router = useRouter();

  const [room, setRoom] = useState<CidadeDormeRoom | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [requestState, requestActions] = useProgressiveRequestViewModel();
  const [pendingAction, setPendingAction] =
    useState<CidadeDormePendingAction>(null);
  const isActionSlow = useSlowPendingFlag(pendingAction !== null);
  const [error, setError] = useState<string | null>(null);
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);

  const pendingActionRef = useRef<CidadeDormePendingAction>(null);
  const currentPlayerIdRef = useRef<string | null>(null);
  const lastRoomIdRef = useRef<string | null>(null);
  const lastVersionRef = useRef<number>(-1);
  const activeTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(
    new Set()
  );
  const isMountedRef = useRef<boolean>(true);

  const onRoomSnapshotAcceptedRef = useRef(onRoomSnapshotAccepted);
  onRoomSnapshotAcceptedRef.current = onRoomSnapshotAccepted;
  const onSessionClearedRef = useRef(onSessionCleared);
  onSessionClearedRef.current = onSessionCleared;

  useEffect(() => {
    isMountedRef.current = true;
    const timeouts = activeTimeoutsRef.current;
    return () => {
      isMountedRef.current = false;
      timeouts.forEach((id) => clearTimeout(id));
      timeouts.clear();
    };
  }, []);

  const resetSessionRefs = useCallback((): void => {
    currentPlayerIdRef.current = null;
    lastRoomIdRef.current = null;
    lastVersionRef.current = -1;
  }, []);

  const runWithConnectionTimeout = useCallback(
    <T,>(operation: Promise<T>): Promise<T> => {
      return new Promise<T>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          activeTimeoutsRef.current.delete(timeoutId);
          reject(
            new TimeoutError(
              'Tempo limite de conexão excedido (10s). Verifique sua rede e tente novamente.'
            )
          );
        }, CONNECTION_TIMEOUT_MS);
        activeTimeoutsRef.current.add(timeoutId);

        operation.then(
          (result) => {
            clearTimeout(timeoutId);
            activeTimeoutsRef.current.delete(timeoutId);
            resolve(result);
          },
          (err: unknown) => {
            clearTimeout(timeoutId);
            activeTimeoutsRef.current.delete(timeoutId);
            reject(err);
          }
        );
      });
    },
    []
  );

  const acceptRoomSnapshot = useCallback(
    (nextRoom: CidadeDormeRoom, knownPlayerId?: string | null): boolean => {
      const activeId = knownPlayerId ?? currentPlayerIdRef.current;
      if (
        activeId &&
        activeId !== nextRoom.hostId &&
        !nextRoom.players.some((p) => p.id === activeId)
      ) {
        lastRoomIdRef.current = null;
        lastVersionRef.current = -1;
        currentPlayerIdRef.current = null;
        void useCase.leaveRoom(nextRoom.id, activeId).catch(() => {
          // Saída em best-effort para limpar linha órfã do jogador removido.
        });
        onSessionClearedRef.current?.();
        setRoom(null);
        setCurrentPlayerId(null);
        setPendingAction(null);
        pendingActionRef.current = null;
        setError('Você foi removido da sala pelo Moderador.');
        return false;
      }

      const nextVersion = nextRoom.version ?? 0;
      if (lastRoomIdRef.current !== nextRoom.id) {
        lastRoomIdRef.current = nextRoom.id;
        lastVersionRef.current = nextVersion;
      } else if (nextVersion < lastVersionRef.current) {
        return false;
      } else {
        lastVersionRef.current = nextVersion;
      }
      onRoomSnapshotAcceptedRef.current?.(nextRoom);
      setRoom(nextRoom);
      return true;
    },
    [useCase]
  );

  const applyRoomState = useCallback(
    async (loadedRoom: CidadeDormeRoom) => {
      const localId = await useCase.getLocalPlayerId(loadedRoom.id);
      if (!isMountedRef.current) return;
      const resolvedId = localId ?? loadedRoom.hostId;
      currentPlayerIdRef.current = resolvedId;
      setCurrentPlayerId(resolvedId);
      acceptRoomSnapshot(loadedRoom, resolvedId);
    },
    [acceptRoomSnapshot, useCase]
  );

  useEffect(() => {
    if (!room?.id) return;
    const unsubscribe = useCase.subscribeToRoom(room.id, (updatedRoom) => {
      acceptRoomSnapshot(updatedRoom);
    });
    return () => unsubscribe();
  }, [acceptRoomSnapshot, room?.id, useCase]);

  const activePlayerId = currentPlayerId ?? room?.hostId ?? '';

  const handleRequestExit = useCallback((): void => {
    setConfirmingExit(true);
  }, []);

  const handleCancelExit = useCallback((): void => {
    setConfirmingExit(false);
  }, []);

  const handleExitArena = useCallback((): void => {
    requestActions.cancel();
    setConfirmingExit(false);
    resetSessionRefs();
    onSessionClearedRef.current?.();
    void useCase.stopNarratorAudio().catch(() => {
      // Falha transitória ao parar o áudio não impede retorno ao Hub.
    });
    if (room?.id && activePlayerId) {
      void useCase.leaveRoom(room.id, activePlayerId).catch(() => {
        // Falha transitória na saída não impede retorno ao Hub.
      });
    }
    setRoom(null);
    setCurrentPlayerId(null);
    setError(null);
    setPendingAction(null);
    pendingActionRef.current = null;
    router.replace('/');
  }, [activePlayerId, requestActions, resetSessionRefs, room?.id, router, useCase]);

  const handleCancelRequest = useCallback((): void => {
    requestActions.cancel();
    setLoading(false);
    setError(null);
  }, [requestActions]);

  const handleRetry = useCallback(async (): Promise<void> => {
    if (!room) {
      if (requestState.canRetry) {
        setError(null);
        await requestActions.retry();
        return;
      }
      setError(null);
      return;
    }
    setError(null);
    await requestActions.run(() => useCase.getRoom(room.id), {
      onSuccess: async (refreshed) => {
        await applyRoomState(refreshed);
      },
      onError: (err) => {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError('Não foi possível reconectar à sala de Cidade Dorme.');
        }
      },
    });
  }, [applyRoomState, requestActions, requestState.canRetry, room, useCase]);

  const state: CidadeDormeRoomSyncState = {
    room,
    currentPlayerId,
    loading: loading || requestState.isRunning,
    isLoadingVisible: requestState.isLoadingVisible,
    isSlow: requestState.isSlow,
    isActionSlow,
    canRetry: requestState.canRetry,
    pendingAction,
    error,
    confirmingExit,
  };

  const actions: CidadeDormeRoomSyncActions = {
    setRoom,
    setLoading,
    setError,
    setPendingAction,
    pendingActionRef,
    isMountedRef,
    activeTimeoutsRef,
    resetSessionRefs,
    runWithConnectionTimeout,
    acceptRoomSnapshot,
    applyRoomState,
    handleRequestExit,
    handleCancelExit,
    handleExitArena,
    handleRetry,
    runProgressiveRequest: requestActions.run,
    handleCancelRequest,
  };

  return [state, actions];
}
