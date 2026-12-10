import React, { useRef } from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { MemoryNarratorAudioService } from '@/infra/services/memoryNarratorAudioService';
import type {
  CidadeDormeRoom,
  RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';
import { CidadeDormeUseCases } from '@/usecase/cidadeDormeUseCases';
import { useCidadeDormeLobbyViewModel } from '@/viewmodel/useCidadeDormeLobbyViewModel';
import {
  buildPhaseTimeline,
  computeSecondsRemaining,
  useCidadeDormePhaseTimerViewModel,
} from '@/viewmodel/useCidadeDormePhaseTimerViewModel';
import {
  useCidadeDormeRoomSyncViewModel,
  type CidadeDormePendingAction,
} from '@/viewmodel/useCidadeDormeRoomSyncViewModel';

function makeRoom(overrides: Partial<CidadeDormeRoom> = {}): CidadeDormeRoom {
  return {
    id: 'room-cd-1',
    code: 'CD1234',
    gameType: 'cidade-dorme',
    hostId: 'host-1',
    phase: 'lobby',
    version: 5,
    config: {
      narratorVoice: 'masculina',
      assassinCount: 1,
      dayDebateSeconds: 120,
      nightTurnSeconds: 15,
      revealRoleOnDeath: true,
    },
    currentRound: 1,
    phaseEndsAt: null,
    narratorCaption: 'Sala pronta',
    players: [
      {
        id: 'host-1',
        nickname: 'Anfitrião',
        isHost: true,
        isAlive: true,
        isReady: false,
        role: null,
        hasVoted: false,
      },
      {
        id: 'guest-2',
        nickname: 'Convidado',
        isHost: false,
        isAlive: true,
        isReady: false,
        role: null,
        hasVoted: false,
      },
    ],
    allyAssassinIds: [],
    nightTargetId: null,
    nightProtectedId: null,
    detectiveVerdict: null,
    votesByPlayerId: {},
    dawnReport: null,
    voteReport: null,
    winner: null,
    ...overrides,
  };
}

describe('Sub-ViewModels de Cidade Dorme (Issue #165)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('useCidadeDormeRoomSyncViewModel rejeita operações após 10s, descarta versão antiga e limpa estado ao ser removido pelo Moderador', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const narratorService = new MemoryNarratorAudioService();
    const useCases = new CidadeDormeUseCases(roomService, narratorService);
    const onSnapshotAccepted = jest.fn();
    const onSessionCleared = jest.fn();

    let latestState!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[0];
    let latestActions!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[1];

    const Host = () => {
      const [state, actions] = useCidadeDormeRoomSyncViewModel({
        useCase: useCases,
        onRoomSnapshotAccepted: onSnapshotAccepted,
        onSessionCleared,
      });
      latestState = state;
      latestActions = actions;
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    // Timeout de 13s
    const neverResolving = new Promise<string>(() => {});
    const timedPromise = latestActions.runWithConnectionTimeout(neverResolving);
    act(() => {
      jest.advanceTimersByTime(13_000);
    });
    await expect(timedPromise).rejects.toThrow(
      'O servidor demorou para responder. Verifique sua internet e tente novamente.'
    );

    // Aceita snapshot inicial v5 e descarta snapshot fora de ordem v4
    const roomV5 = makeRoom({ version: 5 });
    let accepted = false;
    act(() => {
      accepted = latestActions.acceptRoomSnapshot(roomV5, 'guest-2');
    });
    expect(accepted).toBe(true);
    expect(latestState.room?.version).toBe(5);
    expect(onSnapshotAccepted).toHaveBeenCalledTimes(1);

    act(() => {
      accepted = latestActions.acceptRoomSnapshot(
        makeRoom({ version: 4 }),
        'guest-2'
      );
    });
    expect(accepted).toBe(false);
    expect(latestState.room?.version).toBe(5);

    // Remoção pelo moderador limpa o estado local e exibe mensagem
    const roomWithoutGuest = makeRoom({
      version: 6,
      players: [makeRoom().players[0]],
    });
    act(() => {
      accepted = latestActions.acceptRoomSnapshot(roomWithoutGuest, 'guest-2');
    });
    expect(accepted).toBe(false);
    expect(latestState.room).toBeNull();
    expect(latestState.error).toBe('Você foi removido da sala pelo Moderador.');
    expect(onSessionCleared).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });

  it('useCidadeDormeLobbyViewModel gerencia modais de lobby/jogadores e feedback temporário de cópia de PIN', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const narratorService = new MemoryNarratorAudioService();
    const useCases = new CidadeDormeUseCases(roomService, narratorService);

    let latestState!: ReturnType<typeof useCidadeDormeLobbyViewModel>[0];
    let latestActions!: ReturnType<typeof useCidadeDormeLobbyViewModel>[1];

    const Host = () => {
      const isMountedRef = useRef(true);
      const activeTimeoutsRef = useRef(new Set<ReturnType<typeof setTimeout>>());
      const pendingActionRef = useRef<CidadeDormePendingAction>(null);
      const [state, actions] = useCidadeDormeLobbyViewModel({
        useCase: useCases,
        room: makeRoom(),
        isMountedRef,
        activeTimeoutsRef,
        pendingActionRef,
        setRoom: jest.fn(),
        setLoading: jest.fn(),
        setError: jest.fn(),
        setPendingAction: jest.fn(),
        resetSessionRefs: jest.fn(),
        runWithConnectionTimeout: async <T,>(op: Promise<T>) => op,
        applyRoomState: async () => {},
        acceptRoomSnapshot: () => true,
      });
      latestState = state;
      latestActions = actions;
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    act(() => {
      latestActions.handleOpenLobbySettings();
      latestActions.handleOpenPlayersModal();
      latestActions.handleCopyPin();
    });
    expect(latestState.isLobbySettingsOpen).toBe(true);
    expect(latestState.isPlayersModalVisible).toBe(true);
    expect(latestState.pinCopied).toBe(true);

    act(() => {
      jest.advanceTimersByTime(2_000);
    });
    expect(latestState.pinCopied).toBe(false);

    act(() => {
      latestActions.handleCloseLobbySettings();
      latestActions.handleClosePlayersModal();
    });
    expect(latestState.isLobbySettingsOpen).toBe(false);
    expect(latestState.isPlayersModalVisible).toBe(false);

    act(() => {
      tree.unmount();
    });
  });

  it('useCidadeDormeLobbyViewModel sai da sala se a entrada concluir depois do timeout de 13 s (#185)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const narratorService = new MemoryNarratorAudioService();
    const base = new CidadeDormeUseCases(roomService, narratorService);
    const joinedRoom = makeRoom();

    let resolveJoin!: (room: CidadeDormeRoom) => void;
    const pendingJoin = new Promise<CidadeDormeRoom>((resolve) => {
      resolveJoin = resolve;
    });
    const leaveRoom = jest.fn(async () => undefined);
    const useCases = Object.assign(Object.create(base), {
      joinRoom: () => pendingJoin,
      getLocalPlayerId: async () => 'player-fantasma',
      leaveRoom,
    }) as CidadeDormeUseCases;
    const setError = jest.fn();
    const applyRoomState = jest.fn(async () => {});

    let latestActions!: ReturnType<typeof useCidadeDormeLobbyViewModel>[1];
    const Host = () => {
      const isMountedRef = useRef(true);
      const activeTimeoutsRef = useRef(new Set<ReturnType<typeof setTimeout>>());
      const pendingActionRef = useRef<CidadeDormePendingAction>(null);
      const [, syncActions] = useCidadeDormeRoomSyncViewModel({ useCase: base });
      const [, actions] = useCidadeDormeLobbyViewModel({
        useCase: useCases,
        room: null,
        isMountedRef,
        activeTimeoutsRef,
        pendingActionRef,
        setRoom: jest.fn(),
        setLoading: jest.fn(),
        setError,
        setPendingAction: jest.fn(),
        resetSessionRefs: jest.fn(),
        runWithConnectionTimeout: syncActions.runWithConnectionTimeout,
        applyRoomState,
        acceptRoomSnapshot: () => true,
      });
      latestActions = actions;
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    let joinPromise!: Promise<boolean>;
    act(() => {
      joinPromise = latestActions.handleJoinRoom('CD2026', 'Rebeca');
    });

    let joined: boolean | undefined;
    await act(async () => {
      jest.advanceTimersByTime(13_000);
      joined = await joinPromise;
    });
    expect(joined).toBe(false);
    expect(setError).toHaveBeenCalled();
    expect(applyRoomState).not.toHaveBeenCalled();

    await act(async () => {
      resolveJoin(joinedRoom);
      await pendingJoin;
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(leaveRoom).toHaveBeenCalledWith(joinedRoom.id, 'player-fantasma');

    act(() => {
      tree.unmount();
    });
  });

  it('useCidadeDormePhaseTimerViewModel calcula timeline/tempo restante e para o áudio ao desmontar', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const narratorService = new MemoryNarratorAudioService();
    const useCases = new CidadeDormeUseCases(roomService, narratorService);
    const stopSpy = jest.spyOn(useCases, 'stopNarratorAudio');

    expect(buildPhaseTimeline('night_assassin', false)[0].isActive).toBe(true);
    expect(buildPhaseTimeline('day_debate', true)[1].isActive).toBe(true);
    expect(buildPhaseTimeline('day_debate', false)[2].isActive).toBe(true);
    expect(buildPhaseTimeline('day_voting', false)[3].isActive).toBe(true);
    expect(buildPhaseTimeline('finished', false).every((s) => s.isCompleted)).toBe(
      true
    );

    const futureIso = new Date(Date.now() + 9_400).toISOString();
    expect(
      computeSecondsRemaining(
        makeRoom({ phase: 'night_assassin', phaseEndsAt: futureIso })
      )
    ).toBe(10);
    expect(
      computeSecondsRemaining(
        makeRoom({ phase: 'day_voting', phaseEndsAt: null })
      )
    ).toBe(45);

    let latestState!: ReturnType<typeof useCidadeDormePhaseTimerViewModel>[0];
    let latestActions!: ReturnType<typeof useCidadeDormePhaseTimerViewModel>[1];

    const Host = () => {
      const isMountedRef = useRef(true);
      const activeTimeoutsRef = useRef(new Set<ReturnType<typeof setTimeout>>());
      const [state, actions] = useCidadeDormePhaseTimerViewModel({
        useCase: useCases,
        room: makeRoom({ phase: 'day_debate', narratorCaption: 'Debate aberto!' }),
        isCurrentPlayerHost: true,
        isMountedRef,
        activeTimeoutsRef,
        acceptRoomSnapshot: () => true,
        onAutoAdvanceNightTurn: async () => {},
        setError: jest.fn(),
      });
      latestState = state;
      latestActions = actions;
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    act(() => {
      latestActions.handleToggleRoleVisibility();
      latestActions.handleSelectNightTarget('guest-2');
      latestActions.handleSelectVoteTarget('skip');
      latestActions.handleSetReduceMotion(true);
    });
    expect(latestState.isRoleVisible).toBe(true);
    expect(latestState.selectedNightTargetId).toBe('guest-2');
    expect(latestState.selectedVoteTargetId).toBe('skip');
    expect(latestState.reduceMotion).toBe(true);

    act(() => {
      tree.unmount();
    });
    expect(stopSpy).toHaveBeenCalled();
  });

  it('useCidadeDormeRoomSyncViewModel deve reagir a eventos de conexão e retornar à entrada (#207)', async () => {
    const useCases = new CidadeDormeUseCases(
      new MemoryMultiplayerRoomService(),
      new MemoryNarratorAudioService()
    );
    let emitConnection: (event: RoomConnectionEvent) => void = () => {};
    const origSubscribe = useCases.subscribeToRoom.bind(useCases);
    jest
      .spyOn(useCases, 'subscribeToRoom')
      .mockImplementation((roomId, onRoomUpdated, onConnectionChange) => {
        if (onConnectionChange) emitConnection = onConnectionChange;
        return origSubscribe(roomId, onRoomUpdated, onConnectionChange);
      });

    let latestState!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[0];
    let latestActions!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[1];

    const Host = () => {
      const [state, actions] = useCidadeDormeRoomSyncViewModel({ useCase: useCases });
      latestState = state;
      latestActions = actions;
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    const created = await useCases.createRoom('Anfitrião');
    await act(async () => {
      await latestActions.applyRoomState(created);
    });
    expect(latestState.connectionStatus).toBe('connected');

    act(() => {
      emitConnection({ status: 'reconnecting', attempt: 1 });
    });
    expect(latestState.connectionStatus).toBe('reconnecting');

    act(() => {
      emitConnection({ status: 'disconnected', attempt: 3 });
    });
    expect(latestState.connectionStatus).toBe('disconnected');

    act(() => {
      emitConnection({ status: 'connected' });
    });
    expect(latestState.connectionStatus).toBe('connected');

    act(() => {
      emitConnection({
        status: 'closed',
        reason: 'Sala encerrada.',
      });
    });
    expect(latestState.connectionStatus).toBe('closed');
    expect(latestState.roomClosedMessage).toBe('Sala encerrada.');

    act(() => {
      latestActions.handleReturnToEntry();
    });
    expect(latestState.room).toBeNull();
    expect(latestState.connectionStatus).toBe('connected');
    expect(latestState.roomClosedMessage).toBeNull();

    await act(async () => {
      await latestActions.applyRoomState(created);
    });
    act(() => {
      emitConnection({
        status: 'kicked',
        reason: 'Você foi removido da sala pelo Moderador.',
      });
    });
    expect(latestState.room).toBeNull();
    expect(latestState.errorVisualKind).toBe('auth');
    expect(latestState.error).toBe('Você foi removido da sala pelo Moderador.');

    act(() => {
      tree.unmount();
    });
  });
  it('useCidadeDormeRoomSyncViewModel deve reconectar na hora sem esconder o aviso ao recarregar (#207)', async () => {
    const useCases = new CidadeDormeUseCases(
      new MemoryMultiplayerRoomService(),
      new MemoryNarratorAudioService()
    );
    let emitConnection: (event: RoomConnectionEvent) => void = () => {};
    const origSubscribe = useCases.subscribeToRoom.bind(useCases);
    jest
      .spyOn(useCases, 'subscribeToRoom')
      .mockImplementation((roomId, onRoomUpdated, onConnectionChange) => {
        if (onConnectionChange) emitConnection = onConnectionChange;
        return origSubscribe(roomId, onRoomUpdated, onConnectionChange);
      });
    const reconnectSpy = jest.spyOn(useCases, 'reconnectToRoom');

    let latestState!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[0];
    let latestActions!: ReturnType<typeof useCidadeDormeRoomSyncViewModel>[1];
    const Host = () => {
      const [state, actions] = useCidadeDormeRoomSyncViewModel({ useCase: useCases });
      latestState = state;
      latestActions = actions;
      return null;
    };
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    const created = await useCases.createRoom('Anfitrião');
    await act(async () => {
      await latestActions.applyRoomState(created);
    });
    act(() => {
      emitConnection({ status: 'disconnected', attempt: 3 });
    });
    // Reaplicar a mesma sala (recarga por HTTP) mantém o aviso
    await act(async () => {
      await latestActions.applyRoomState(created);
    });
    expect(latestState.connectionStatus).toBe('disconnected');

    act(() => {
      latestActions.handleReconnect();
    });
    expect(reconnectSpy).toHaveBeenCalledWith(created.id);

    act(() => {
      tree.unmount();
    });
  });
});
