import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryHapticService } from '@/infra/services/memoryHapticService';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import type { RoomConnectionEvent } from '@/model/entities/multiplayerSession';
import { ConflictError, DataSourceError } from '@/model/errors';
import {
  DesenhoUseCases,
  normalizeDesenhoGuessText,
} from '@/usecase/desenhoUseCases';
import { GameFeedbackUseCases } from '@/usecase/gameFeedbackUseCases';
import type { IDesenhoUseCases } from '@/usecase/iDesenhoUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import {
  DESENHO_THEME_INITIAL_SECONDS,
  DESENHO_THEME_PEEK_SECONDS,
  useDesenhoViewModel,
  type DesenhoActions,
  type DesenhoState,
} from '@/viewmodel/useDesenhoViewModel';
import { mockReplace } from '../__mocks__/expo-router';

function createHookHarness(
  useCases: IDesenhoUseCases,
  gameFeedback?: IGameFeedbackUseCases
) {
  let latestState!: DesenhoState;
  let latestActions!: DesenhoActions;

  const Host = () => {
    const [state, actions] = useDesenhoViewModel(useCases, gameFeedback);
    latestState = state;
    latestActions = actions;
    return null;
  };

  let tree!: renderer.ReactTestRenderer;
  return {
    mount: async () => {
      await act(async () => {
        tree = renderer.create(React.createElement(Host));
      });
    },
    unmount: () => {
      act(() => {
        tree.unmount();
      });
    },
    getState: () => latestState,
    getActions: () => latestActions,
  };
}

describe('useDesenhoViewModel — Sala Multiplayer, Tema 5s, Espiar 3s e Formas (UC12)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve exibir o tema por 5s no início do turno, sumir automaticamente expandindo o canvas e permitir espiar por 3s (RF42)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });
    expect(harness.getState().room?.phase).toBe('lobby');
    expect(harness.getState().isCurrentPlayerHost).toBe(true);

    await act(async () => {
      await harness.getActions().handleStartMatch();
    });

    // No início do turno, o desenhista vê o tema por 5 segundos
    expect(harness.getState().room?.phase).toBe('drawing');
    expect(harness.getState().isCurrentPlayerDrawer).toBe(true);
    expect(harness.getState().isThemeBannerVisible).toBe(true);
    expect(harness.getState().themeBannerSecondsLeft).toBe(
      DESENHO_THEME_INITIAL_SECONDS
    );
    expect(harness.getState().isCanvasExpanded).toBe(false);

    // Após 5 segundos, o tema desaparece e o canvas expande ocupando a área do tema
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(harness.getState().isThemeBannerVisible).toBe(false);
    expect(harness.getState().themeBannerSecondsLeft).toBe(0);
    expect(harness.getState().isCanvasExpanded).toBe(true);

    // Ao tocar em Espiar palavra, reexibe por 3 segundos mantendo canvas expandido
    act(() => {
      harness.getActions().handlePeekWord();
    });
    expect(harness.getState().isThemeBannerVisible).toBe(true);
    expect(harness.getState().isPeekingTheme).toBe(true);
    expect(harness.getState().themeBannerSecondsLeft).toBe(
      DESENHO_THEME_PEEK_SECONDS
    );
    expect(harness.getState().isCanvasExpanded).toBe(true);

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(harness.getState().isThemeBannerVisible).toBe(false);
    expect(harness.getState().isPeekingTheme).toBe(false);
    expect(harness.getState().isCanvasExpanded).toBe(true);

    harness.unmount();
  });

  it('deve selecionar ferramentas/formas/preenchimento, sincronizar elementos, desfazer e limpar (RF41)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });
    await act(async () => {
      await harness.getActions().handleStartMatch();
    });

    act(() => {
      harness.getActions().handleSelectTool('rectangle');
      harness.getActions().handleSelectFillMode('fill');
      harness.getActions().handleSelectColor('purple');
      harness.getActions().handleSelectWidth('thick');
    });

    expect(harness.getState().selectedTool).toBe('rectangle');
    expect(harness.getState().selectedFillMode).toBe('fill');
    expect(harness.getState().selectedColor).toBe('purple');
    expect(harness.getState().selectedWidth).toBe('thick');

    await act(async () => {
      await harness.getActions().handleCompleteElement({
        tool: 'rectangle',
        start: { x: 10, y: 10 },
        end: { x: 90, y: 80 },
        fillMode: 'fill',
        colorId: 'purple',
        widthId: 'thick',
      });
    });
    expect(harness.getState().room?.elements).toHaveLength(1);

    await act(async () => {
      await harness.getActions().handleUndoElement();
    });
    expect(harness.getState().room?.elements).toHaveLength(0);

    await act(async () => {
      await harness.getActions().handleCompleteElement({
        tool: 'triangle',
        start: { x: 10, y: 10 },
        end: { x: 100, y: 100 },
        fillMode: 'stroke',
        colorId: 'coral',
        widthId: 'thin',
      });
    });
    expect(harness.getState().room?.elements).toHaveLength(1);

    await act(async () => {
      await harness.getActions().handleClearCanvas();
    });
    expect(harness.getState().room?.elements).toHaveLength(0);

    harness.unmount();
  });

  it('deve criar sala, configurar parâmetros, bloquear última categoria e confirmar saída segura (RF11, RF44)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      const ok = await harness.getActions().handleCreateRoom('Roger');
      expect(ok).toBe(true);
    });

    await act(async () => {
      await harness.getActions().handleSelectDuration(120);
      await harness.getActions().handleSelectRounds(3);
    });
    expect(harness.getState().room?.config.turnDurationSeconds).toBe(120);
    expect(harness.getState().room?.config.totalRounds).toBe(3);

    // Desmarca 4 de 5 pacotes e tenta remover o último
    for (const category of [
      'Animais',
      'Objetos',
      'Comidas',
      'Lugares e Natureza',
      'Transportes',
    ] as const) {
      await act(async () => {
        await harness.getActions().handleToggleCategory(category);
      });
    }
    expect(harness.getState().room?.config.categories).toEqual(['Bíblico']);

    await act(async () => {
      await harness.getActions().handleToggleCategory('Bíblico');
    });
    expect(harness.getState().categoryWarning).toBeTruthy();
    expect(harness.getState().room?.config.categories).toEqual(['Bíblico']);

    act(() => {
      harness.getActions().handleRequestExit();
    });
    expect(harness.getState().confirmingExit).toBe(true);

    await act(async () => {
      await harness.getActions().handleConfirmExit();
    });
    expect(mockReplace).toHaveBeenCalledWith('/');

    harness.unmount();
  });

  it('deve aplicar atualização otimista imediata ao concluir traço, preservar traços concorrentes e fazer rollback se falhar', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const realUseCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource()
    );

    let resolveFirst!: (room: Awaited<ReturnType<IDesenhoUseCases['addElement']>>) => void;
    let rejectSecond!: (err: Error) => void;
    let callCount = 0;

    const controlledUseCases: IDesenhoUseCases = {
      reconnectToRoom: () => {},
      getLocalPlayerId: (id) => realUseCases.getLocalPlayerId(id),
      getRoom: (id, viewer) => realUseCases.getRoom(id, viewer),
      createRoom: (nick, cats) => realUseCases.createRoom(nick, cats),
      joinRoom: (code, nick) => realUseCases.joinRoom(code, nick),
      leaveRoom: (id, pid) => realUseCases.leaveRoom(id, pid),
      subscribeToRoom: (id, cb) => realUseCases.subscribeToRoom(id, cb),
      updateConfig: (id, cfg) => realUseCases.updateConfig(id, cfg),
      startMatch: (id) => realUseCases.startMatch(id),
      addElement: (roomId, drawerId, draft) => {
        callCount += 1;
        if (callCount === 1) {
          return new Promise((resolve) => {
            resolveFirst = resolve;
          });
        }
        return new Promise((_resolve, reject) => {
          rejectSecond = reject;
        });
      },
      undoElement: (id, drawer) => realUseCases.undoElement(id, drawer),
      clearCanvas: (id, drawer) => realUseCases.clearCanvas(id, drawer),
      submitGuess: (id, pid, txt) => realUseCases.submitGuess(id, pid, txt),
      finishTurn: (id, reason) => realUseCases.finishTurn(id, reason),
      advanceTurn: (id) => realUseCases.advanceTurn(id),
      restartLobby: (id) => realUseCases.restartLobby(id),
      getRankedPlayers: (r) => realUseCases.getRankedPlayers(r),
      getAwards: (r) => realUseCases.getAwards(r),
    };

    const harness = createHookHarness(controlledUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });
    await act(async () => {
      await harness.getActions().handleStartMatch();
    });

    const stroke1 = {
      tool: 'freehand' as const,
      points: [
        { x: 10, y: 10 },
        { x: 40, y: 40 },
      ],
      colorId: 'ink' as const,
      widthId: 'thin' as const,
    };
    const stroke2 = {
      tool: 'line' as const,
      start: { x: 20, y: 20 },
      end: { x: 80, y: 80 },
      fillMode: 'stroke' as const,
      colorId: 'purple' as const,
      widthId: 'thick' as const,
    };

    // Dispara 2 traços em sequência antes de qualquer resposta remota
    let p1!: Promise<void>;
    let p2!: Promise<void>;
    act(() => {
      p1 = harness.getActions().handleCompleteElement(stroke1);
      p2 = harness.getActions().handleCompleteElement(stroke2);
    });

    // Ambos já aparecem imediatamente via atualização otimista
    expect(harness.getState().room?.elements).toHaveLength(2);

    // 1º traço confirma no servidor; o 2º ainda pendente deve ser preservado
    const persisted1 = await realUseCases.addElement(
      harness.getState().room!.id,
      harness.getState().currentPlayerId!,
      stroke1
    );
    await act(async () => {
      resolveFirst(persisted1);
      await p1;
    });
    expect(harness.getState().room?.elements).toHaveLength(2);

    // 2º traço falha no servidor -> rollback apenas do 2º elemento otimista
    await act(async () => {
      rejectSecond(new Error('Falha de rede simulada'));
      await p2;
    });
    expect(harness.getState().room?.elements).toHaveLength(1);
    expect(harness.getState().error).toBe(
      'Não foi possível sincronizar o desenho. Tente novamente.'
    );

    harness.unmount();
  });

  it('não deve reiniciar o cronômetro de 1s quando novos traços são adicionados', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });
    await act(async () => {
      await harness.getActions().handleStartMatch();
    });

    const initialSeconds = harness.getState().secondsRemaining;

    // Avança 500ms, conclui um traço, avança mais 500ms (total 1000ms) -> deve ter decrementado 1s!
    act(() => {
      jest.advanceTimersByTime(500);
    });
    await act(async () => {
      await harness.getActions().handleCompleteElement({
        tool: 'freehand',
        points: [
          { x: 10, y: 10 },
          { x: 30, y: 30 },
        ],
        colorId: 'ink',
        widthId: 'thin',
      });
    });
    act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(harness.getState().secondsRemaining).toBe(initialSeconds - 1);

    harness.unmount();
  });

  it('deve gerenciar pilha de Refazer (undo -> redo -> limpar em novo traço) e novos pacotes (Issue #123)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleCreateRoom('Roger');
    });
    expect(harness.getState().room?.config.categories).toContain('Transportes');
    await act(async () => {
      await harness.getActions().handleToggleCategory('Profissões');
    });
    expect(harness.getState().room?.config.categories).toContain('Profissões');

    await roomService.joinDesenhoRoom(harness.getState().room!.code, 'Ana');
    await act(async () => {
      await harness.getActions().handleStartMatch();
    });

    expect(harness.getState().canRedo).toBe(false);

    await act(async () => {
      await harness.getActions().handleCompleteElement({
        tool: 'eraser',
        points: [
          { x: 10, y: 10 },
          { x: 30, y: 30 },
        ],
        widthId: 'medium',
      });
    });
    expect(harness.getState().room?.elements).toHaveLength(1);

    await act(async () => {
      await harness.getActions().handleUndoElement();
    });
    expect(harness.getState().room?.elements).toHaveLength(0);
    expect(harness.getState().canRedo).toBe(true);

    await act(async () => {
      await harness.getActions().handleRedoElement();
    });
    expect(harness.getState().room?.elements).toHaveLength(1);
    expect(harness.getState().room?.elements[0]).toMatchObject({
      tool: 'eraser',
      widthId: 'medium',
    });
    expect(harness.getState().canRedo).toBe(false);

    // Desfazer e depois desenhar novo elemento deve invalidar a pilha de refazer
    await act(async () => {
      await harness.getActions().handleUndoElement();
    });
    expect(harness.getState().canRedo).toBe(true);

    await act(async () => {
      await harness.getActions().handleCompleteElement({
        tool: 'freehand',
        points: [{ x: 5, y: 5 }],
        colorId: 'orange',
        widthId: 'xthick',
      });
    });
    expect(harness.getState().canRedo).toBe(false);

    harness.unmount();
  });

  it('deve exibir aviso semântico "É quase isso!" (guessFeedbackTone=warning) sem bloquear novas tentativas nem expor segredo (Issue #126)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    const created = await useCases.createRoom('Roger');
    const hostId = created.hostId;

    // Vibração do palpite (#200): erro, toque curto no "quase" e sucesso no acerto.
    const haptic = new MemoryHapticService();
    const harness = createHookHarness(useCases, new GameFeedbackUseCases(haptic));
    await harness.mount();

    await act(async () => {
      const ok = await harness.getActions().handleJoinRoom(created.code, 'Ana');
      expect(ok).toBe(true);
    });
    await act(async () => {
      await useCases.startMatch(created.id);
    });

    expect(harness.getState().room?.phase).toBe('drawing');
    expect(harness.getState().isCurrentPlayerDrawer).toBe(false);
    expect(harness.getState().room?.currentSecretWord).toBeNull();
    expect(harness.getState().isTurnTimeExpired).toBe(false);
    expect(harness.getState().isGuessClosed).toBe(false);

    const drawerView = await useCases.getRoom(created.id, hostId);
    const secret = drawerView.currentSecretWord!;

    // 1. Palpite distante -> tom 'info'
    act(() => {
      harness.getActions().handleChangeGuessDraft('palavra-distante');
    });
    await act(async () => {
      await harness.getActions().handleSubmitGuess();
    });
    expect(harness.getState().guessFeedback).toBe(
      'Não é isso. Tente outro palpite!'
    );
    expect(harness.getState().guessFeedbackTone).toBe('info');
    expect(harness.getState().currentPlayer?.hasGuessedCurrentTurn).toBe(false);

    // 2. Palpite próximo (plural +s) -> tom 'warning' e "É quase isso! Você está muito perto.", sem bloquear tentativa
    const closeText = `${normalizeDesenhoGuessText(secret)}s`;
    act(() => {
      harness.getActions().handleChangeGuessDraft(closeText);
    });
    expect(harness.getState().guessFeedback).toBeNull();
    expect(harness.getState().guessFeedbackTone).toBeNull();

    await act(async () => {
      await harness.getActions().handleSubmitGuess();
    });
    expect(harness.getState().guessDraft).toBe('');
    expect(harness.getState().guessFeedback).toBe(
      'É quase isso! Você está muito perto.'
    );
    expect(harness.getState().guessFeedbackTone).toBe('warning');
    expect(harness.getState().currentPlayer?.hasGuessedCurrentTurn).toBe(false);
    expect(harness.getState().room?.currentSecretWord).toBeNull();
    expect(harness.getState().room?.guesses[1]).toMatchObject({
      text: 'Quase lá!',
      isCorrect: false,
      isClose: true,
    });

    // 3. Jogador continua liberado e acerta na tentativa seguinte -> tom 'success'
    act(() => {
      harness.getActions().handleChangeGuessDraft(secret);
    });
    await act(async () => {
      await harness.getActions().handleSubmitGuess();
    });
    expect(harness.getState().guessFeedback).toBe('Acertou! +20 pts');
    expect(harness.getState().guessFeedbackTone).toBe('success');
    expect(harness.getState().currentPlayer?.hasGuessedCurrentTurn).toBe(true);
    expect(haptic.getFeedbackCounts()).toMatchObject({
      hits: 1,
      answersWrong: 1,
      lettersWrong: 1,
    });

    harness.unmount();
  });

  it('deve travar cliques múltiplos em handleStartMatch, sair imediatamente sem bloquear na rede e chamar leaveRoom no unmount (Issue #154)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const realUseCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    let resolveStart!: (room: Awaited<ReturnType<IDesenhoUseCases['startMatch']>>) => void;
    const startSpy = jest.fn(
      () =>
        new Promise<Awaited<ReturnType<IDesenhoUseCases['startMatch']>>>(
          (resolve) => {
            resolveStart = resolve;
          }
        )
    );
    const leaveSpy = jest.fn(
      () => new Promise<void>(() => {})
    );

    const controlledUseCases: IDesenhoUseCases = {
      reconnectToRoom: () => {},
      getLocalPlayerId: (id) => realUseCases.getLocalPlayerId(id),
      getRoom: (id, viewer) => realUseCases.getRoom(id, viewer),
      createRoom: (nick, cats) => realUseCases.createRoom(nick, cats),
      joinRoom: (code, nick) => realUseCases.joinRoom(code, nick),
      leaveRoom: leaveSpy,
      subscribeToRoom: (id, cb) => realUseCases.subscribeToRoom(id, cb),
      updateConfig: (id, cfg) => realUseCases.updateConfig(id, cfg),
      startMatch: startSpy,
      addElement: (id, d, draft) => realUseCases.addElement(id, d, draft),
      undoElement: (id, d) => realUseCases.undoElement(id, d),
      clearCanvas: (id, d) => realUseCases.clearCanvas(id, d),
      submitGuess: (id, p, t) => realUseCases.submitGuess(id, p, t),
      finishTurn: (id, r) => realUseCases.finishTurn(id, r),
      advanceTurn: (id) => realUseCases.advanceTurn(id),
      restartLobby: (id) => realUseCases.restartLobby(id),
      getRankedPlayers: (r) => realUseCases.getRankedPlayers(r),
      getAwards: (r) => realUseCases.getAwards(r),
    };

    const harness = createHookHarness(controlledUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });

    const startedRoom = await realUseCases.startMatch(harness.getState().room!.id);

    // Dois cliques rápidos no mesmo frame -> apenas 1 chamada ao UseCase
    let p1!: Promise<void>;
    let p2!: Promise<void>;
    act(() => {
      p1 = harness.getActions().handleStartMatch();
      p2 = harness.getActions().handleStartMatch();
    });
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(harness.getState().pendingAction).toBe('starting_match');

    await act(async () => {
      resolveStart(startedRoom);
      await p1;
      await p2;
    });
    expect(harness.getState().pendingAction).toBeNull();

    // Saída imediata mesmo com leaveRoom pendente na rede
    await act(async () => {
      await harness.getActions().handleConfirmExit();
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(leaveSpy).toHaveBeenCalledTimes(1);

    // Unmount após já ter saído não duplica leaveRoom
    harness.unmount();
    expect(leaveSpy).toHaveBeenCalledTimes(1);

    // Unmount direto (ex.: botão Voltar físico) sem passar pelo modal dispara leaveRoom
    const secondHarness = createHookHarness(controlledUseCases);
    await secondHarness.mount();
    await act(async () => {
      await secondHarness.getActions().handleCreateRoom('Lucas');
    });
    secondHarness.unmount();
    expect(leaveSpy).toHaveBeenCalledTimes(2);
  });

  it('deve bloquear alteração de rascunho e envio de palpite quando o turno expirar (Issue #197)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const realUseCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );
    const created = await realUseCases.createRoom('Lucas');
    const joined = await realUseCases.joinRoom(created.code, 'Ana');
    const anaId = joined.players[1].id;
    const started = await realUseCases.startMatch(created.id);

    const submitSpy = jest.spyOn(realUseCases, 'submitGuess');
    const expiredRoom = {
      ...started,
      phaseEndsAt: new Date(Date.now() - 2000).toISOString(),
    };

    const spiedUseCases: IDesenhoUseCases = {
      reconnectToRoom: () => {},
      getLocalPlayerId: async () => anaId,
      getRoom: async () => expiredRoom,
      createRoom: (nick, cats) => realUseCases.createRoom(nick, cats),
      joinRoom: async () => expiredRoom,
      leaveRoom: (id, p) => realUseCases.leaveRoom(id, p),
      subscribeToRoom: (_id, cb) => {
        cb(expiredRoom);
        return () => {};
      },
      updateConfig: (id, cfg) => realUseCases.updateConfig(id, cfg),
      startMatch: (id) => realUseCases.startMatch(id),
      addElement: (id, d, draft) => realUseCases.addElement(id, d, draft),
      undoElement: (id, d) => realUseCases.undoElement(id, d),
      clearCanvas: (id, d) => realUseCases.clearCanvas(id, d),
      submitGuess: (id, p, t) => realUseCases.submitGuess(id, p, t),
      finishTurn: (id, r) => realUseCases.finishTurn(id, r),
      advanceTurn: (id) => realUseCases.advanceTurn(id),
      restartLobby: (id) => realUseCases.restartLobby(id),
      getRankedPlayers: (r) => realUseCases.getRankedPlayers(r),
      getAwards: (r) => realUseCases.getAwards(r),
    };

    const harness = createHookHarness(spiedUseCases);
    await harness.mount();
    await act(async () => {
      await Promise.resolve();
    });

    // Simular sala carregada como adivinhadora Ana já com tempo expirado
    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Ana');
    });

    expect(harness.getState().secondsRemaining).toBe(0);
    expect(harness.getState().isTurnTimeExpired).toBe(true);
    expect(harness.getState().isGuessClosed).toBe(true);

    act(() => {
      harness.getActions().handleChangeGuessDraft('Arca de Noé');
    });
    expect(harness.getState().guessDraft).toBe('');

    await act(async () => {
      await harness.getActions().handleSubmitGuess();
    });
    expect(submitSpy).not.toHaveBeenCalled();
    expect(harness.getState().guessFeedback).toBe(
      'Tempo esgotado! Aguarde o próximo turno.'
    );
    harness.unmount();
  });

  it('encerra catches silenciosos, expõe errorVisualKind/errorFieldTarget em apelido duplicado, define guessFeedbackTone="error" e avisa jogador expulso (#187, #198)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    const created = await useCases.createRoom('Anfitrião');
    const guestRoom = await useCases.joinRoom(created.code, 'Zaqueu');
    const guestId = guestRoom.players.find((p) => p.nickname === 'Zaqueu')!.id;
    const drawingRoom = await useCases.startMatch(created.id);

    let emitRoom!: (room: typeof drawingRoom) => void;
    jest.spyOn(useCases, 'getLocalPlayerId').mockResolvedValue(guestId);
    jest
      .spyOn(useCases, 'joinRoom')
      .mockRejectedValueOnce(
        new ConflictError(
          'O apelido "Anfitrião" já está em uso nesta sala. Escolha outro apelido e tente novamente.',
          { code: 'DUPLICATE_NICKNAME' }
        )
      )
      .mockResolvedValueOnce(drawingRoom);
    jest.spyOn(useCases, 'subscribeToRoom').mockImplementation((_id, cb) => {
      emitRoom = cb;
      return () => {};
    });
    jest
      .spyOn(useCases, 'submitGuess')
      .mockRejectedValueOnce(new DataSourceError('Não foi possível enviar o palpite.'));

    const harness = createHookHarness(useCases);
    await harness.mount();

    let joined = true;
    await act(async () => {
      joined = await harness.getActions().handleJoinRoom(created.code, 'Anfitrião');
    });
    expect(joined).toBe(false);
    expect(harness.getState().errorVisualKind).toBe('conflict');
    expect(harness.getState().errorFieldTarget).toBe('nickname');

    act(() => {
      harness.getActions().handleDismissError();
    });
    expect(harness.getState().error).toBeNull();
    expect(harness.getState().errorFieldTarget).toBeNull();

    await act(async () => {
      joined = await harness.getActions().handleJoinRoom(created.code, 'Zaqueu');
    });
    expect(joined).toBe(true);

    act(() => {
      harness.getActions().handleChangeGuessDraft('Arca');
    });
    await act(async () => {
      await harness.getActions().handleSubmitGuess();
    });
    expect(harness.getState().guessFeedbackTone).toBe('error');
    expect(harness.getState().guessFeedback).toBe(
      'Não foi possível enviar o palpite.'
    );

    // Jogador expulso da sala recebe aviso claro sem falha silenciosa
    act(() => {
      emitRoom({
        ...drawingRoom,
        players: drawingRoom.players.filter((p) => p.id !== guestId),
      });
    });
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().error).toContain('removido da sala');

    harness.unmount();
  });

  it('atualiza hostNickname, exitConfirmDescription e hostTransferNotice ao transferir moderação no lobby (#203)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource(),
      () => 0
    );

    const created = await useCases.createRoom('Heber');

    const harness = createHookHarness(useCases);
    await harness.mount();
    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Carla');
    });
    await act(async () => {
      await useCases.joinRoom(created.code, 'Davi');
    });

    expect(harness.getState().isCurrentPlayerHost).toBe(false);
    expect(harness.getState().hostNickname).toBe('Heber');
    expect(harness.getState().moderatorLabel).toBe('Heber (Moderador)');
    expect(harness.getState().hostTransferNotice).toBeNull();

    await act(async () => {
      await useCases.leaveRoom(created.id, created.hostId);
    });

    expect(harness.getState().isCurrentPlayerHost).toBe(true);
    expect(harness.getState().hostNickname).toBe('Carla');
    expect(harness.getState().moderatorLabel).toBe('Carla (Moderador)');
    expect(harness.getState().nextHostNickname).toBe('Davi');
    expect(harness.getState().hostTransferNotice).toBe(
      'Heber saiu da sala e você assumiu a moderação.'
    );
    expect(harness.getState().exitConfirmDescription).toBe(
      'Ao sair, a moderação da sala será transferida automaticamente para Davi.'
    );

    harness.unmount();
  });

  it('deve reagir a eventos de conexão WebSocket e permitir voltar à entrada (#207)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource()
    );
    let emitConnection: (event: RoomConnectionEvent) => void = () => {};
    const origSubscribe = useCases.subscribeToRoom.bind(useCases);
    jest
      .spyOn(useCases, 'subscribeToRoom')
      .mockImplementation((roomId, onRoomUpdated, onConnectionChange) => {
        if (onConnectionChange) emitConnection = onConnectionChange;
        return origSubscribe(roomId, onRoomUpdated, onConnectionChange);
      });

    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleCreateRoom('Roger');
    });
    expect(harness.getState().connectionStatus).toBe('connected');

    act(() => {
      emitConnection({ status: 'reconnecting', attempt: 1 });
    });
    expect(harness.getState().connectionStatus).toBe('reconnecting');

    act(() => {
      emitConnection({ status: 'disconnected', attempt: 3 });
    });
    expect(harness.getState().connectionStatus).toBe('disconnected');

    act(() => {
      emitConnection({ status: 'connected' });
    });
    expect(harness.getState().connectionStatus).toBe('connected');

    act(() => {
      emitConnection({
        status: 'closed',
        reason: 'Sala encerrada por inatividade.',
      });
    });
    expect(harness.getState().connectionStatus).toBe('closed');
    expect(harness.getState().roomClosedMessage).toBe(
      'Sala encerrada por inatividade.'
    );

    act(() => {
      harness.getActions().handleReturnToEntry();
    });
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().connectionStatus).toBe('connected');
    expect(harness.getState().roomClosedMessage).toBeNull();

    await act(async () => {
      await harness.getActions().handleCreateRoom('Roger');
    });
    act(() => {
      emitConnection({
        status: 'kicked',
        reason: 'Você foi removido da sala pelo Moderador.',
      });
    });
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().errorVisualKind).toBe('auth');
    expect(harness.getState().error).toBe(
      'Você foi removido da sala pelo Moderador.'
    );

    harness.unmount();
  });
  it('"Tentar novamente" reconecta o tempo real e recarregar a sala não esconde o aviso (#207)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new DesenhoUseCases(
      roomService,
      new MemoryGameCatalogDataSource()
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

    const harness = createHookHarness(useCases);
    await harness.mount();
    await act(async () => {
      await harness.getActions().handleCreateRoom('Roger');
    });
    const roomId = harness.getState().room?.id;

    act(() => {
      emitConnection({ status: 'disconnected', attempt: 3 });
    });
    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().connectionStatus).toBe('disconnected');

    act(() => {
      harness.getActions().handleReconnect();
    });
    expect(reconnectSpy).toHaveBeenCalledWith(roomId);

    act(() => {
      emitConnection({ status: 'closed' });
    });
    expect(harness.getState().isRoomClosed).toBe(true);

    harness.unmount();
  });
});
