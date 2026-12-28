import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryMultiplayerEntryPreferenceDataSource } from '@/infra/datasources/memoryMultiplayerEntryPreferenceDataSource';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import {
  ADEDONHA_LETTER_REVEAL_SECONDS,
  ADEDONHA_MIN_STOP_ELAPSED_SECONDS,
  type AdedonhaRoom,
  type RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';
import {
  ConflictError,
  DataSourceError,
  DomainError,
  ValidationError,
} from '@/model/errors';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';
import type { IAdedonhaUseCases } from '@/usecase/iAdedonhaUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import type { IMultiplayerEntryPreferenceUseCases } from '@/usecase/iMultiplayerEntryPreferenceUseCases';
import { MultiplayerEntryPreferenceUseCases } from '@/usecase/multiplayerEntryPreferenceUseCases';
import {
  useAdedonhaViewModel,
  type AdedonhaActions,
  type AdedonhaState,
} from '@/viewmodel/useAdedonhaViewModel';
import { mockPush, mockReplace } from '../__mocks__/expo-router';

function createHookHarness(
  useCases: IAdedonhaUseCases,
  entryPreferenceUseCase?: IMultiplayerEntryPreferenceUseCases,
  gameFeedback?: IGameFeedbackUseCases
) {
  let latestState!: AdedonhaState;
  let latestActions!: AdedonhaActions;

  const Host = () => {
    const [state, actions] = useAdedonhaViewModel(
      useCases,
      gameFeedback,
      entryPreferenceUseCase
    );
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

describe('useAdedonhaViewModel — Hook da Adedonha em Sala Multiplayer (UC08)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve iniciar na etapa de identificação e permitir criar ou entrar em sala (RF-01, RF-02)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const harness = createHookHarness(useCases);
    await harness.mount();

    expect(harness.getState().loading).toBe(false);
    expect(harness.getState().room).toBeNull();

    await act(async () => {
      const ok = await harness.getActions().handleCreateRoom('Heber');
      expect(ok).toBe(true);
    });

    expect(harness.getState().room?.phase).toBe('lobby');
    expect(harness.getState().isCurrentPlayerHost).toBe(true);
    expect(harness.getState().currentPlayerId).toBe('player-host');

    const createdCode = harness.getState().room!.code;

    const guestHarness = createHookHarness(useCases);
    await guestHarness.mount();
    await act(async () => {
      const joined = await guestHarness
        .getActions()
        .handleJoinRoom(createdCode, 'Rebeca');
      expect(joined).toBe(true);
    });

    expect(guestHarness.getState().isCurrentPlayerHost).toBe(false);
    expect(
      guestHarness
        .getState()
        .room?.players.some((p) => p.nickname === 'Rebeca')
    ).toBe(true);

    // Sincronização em tempo real: quando o host adiciona uma coluna, o convidado recebe automaticamente
    await act(async () => {
      await harness.getActions().handleAddColumn('Milagre ou Parábola');
    });
    expect(guestHarness.getState().room?.config.columns).toContain(
      'Milagre ou Parábola'
    );

    guestHarness.unmount();
    harness.unmount();
  });

  it('deve carregar a sala demo, adicionar/remover colunas e girar a Roleta Expressiva (RF21)', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      const ok = await harness.getActions().handleJoinDemoRoom();
      expect(ok).toBe(true);
    });

    expect(harness.getState().loading).toBe(false);
    expect(harness.getState().room?.phase).toBe('lobby');
    expect(harness.getState().room?.config.columns).toHaveLength(3);

    await act(async () => {
      const ok = await harness
        .getActions()
        .handleAddColumn('Milagre ou Parábola');
      expect(ok).toBe(true);
    });
    expect(harness.getState().room?.config.columns).toContain(
      'Milagre ou Parábola'
    );

    await act(async () => {
      await harness.getActions().handleRemoveColumn('Milagre ou Parábola');
    });
    expect(harness.getState().room?.config.columns).toHaveLength(3);

    await act(async () => {
      await harness
        .getActions()
        .handleUpdateConfig({ roundDurationSeconds: 60 });
    });
    expect(harness.getState().secondsRemaining).toBe(60);

    await act(async () => {
      await harness.getActions().handleSpinRoulette('D');
    });
    expect(harness.getState().room?.phase).toBe('filling');
    expect(harness.getState().room?.currentLetter).toBe('D');

    harness.unmount();
  });

  it('deve validar letra inicial em tempo real, acionar ADEDONHA!, levantar dúvida e julgar na apuração (RF22, RF23)', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });

    await act(async () => {
      await harness.getActions().handleSpinRoulette('D');
    });

    act(() => {
      harness
        .getActions()
        .handleChangeAnswer('Nome', 'Moisés');
    });
    expect(harness.getState().fieldErrors['Nome']).toBe(
      'A resposta deve começar com a letra D'
    );
    expect(harness.getState().canTriggerAdedonha).toBe(false);

    act(() => {
      harness.getActions().handleChangeAnswer('Nome', 'Daniela');
      harness.getActions().handleChangeAnswer('CEP / Lugar', 'Diadema');
      harness
        .getActions()
        .handleChangeAnswer('Animal', 'Damasco');
    });
    // Enquanto o tempo mínimo de 15s (após roleta) não zera, o botão permanece travado
    expect(harness.getState().stopLockSecondsRemaining).toBe(
      ADEDONHA_MIN_STOP_ELAPSED_SECONDS
    );
    expect(harness.getState().canTriggerAdedonha).toBe(false);

    act(() => {
      jest.advanceTimersByTime(
        (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) *
          1000
      );
    });
    expect(harness.getState().stopLockSecondsRemaining).toBe(0);
    expect(harness.getState().canTriggerAdedonha).toBe(true);

    await act(async () => {
      await harness.getActions().handleTriggerAdedonha();
    });
    expect(harness.getState().room?.phase).toBe('stop_countdown');
    expect(harness.getState().secondsRemaining).toBe(5);

    await act(async () => {
      await harness.getActions().handleFinalizeStopNow();
    });
    expect(harness.getState().room?.phase).toBe('tally');
    expect(harness.getState().currentTallyColumnName).toBe(
      'Nome'
    );

    const ownSub = harness
      .getState()
      .currentColumnSubmissions.find((s) => s.playerId === 'player-host')!;
    const otherSub = harness
      .getState()
      .currentColumnSubmissions.find((s) => s.playerId !== 'player-host')!;

    await act(async () => {
      await harness.getActions().handleRaiseDoubt(ownSub.id);
    });
    expect(harness.getState().error).toBe(
      'Você não pode levantar dúvida sobre a própria resposta.'
    );
    expect(
      harness
        .getState()
        .currentColumnSubmissions.find((s) => s.id === ownSub.id)?.doubtCount
    ).toBe(0);

    await act(async () => {
      await harness.getActions().handleRaiseDoubt(otherSub.id);
    });
    expect(
      harness
        .getState()
        .currentColumnSubmissions.find((s) => s.id === otherSub.id)?.doubtCount
    ).toBe(1);
    expect(
      harness
        .getState()
        .currentColumnSubmissions.find((s) => s.id === otherSub.id)
        ?.doubtPlayerIds
    ).toContain('player-host');

    await act(async () => {
      await harness.getActions().handleRaiseDoubt(otherSub.id);
    });
    expect(
      harness
        .getState()
        .currentColumnSubmissions.find((s) => s.id === otherSub.id)?.doubtCount
    ).toBe(1);

    await act(async () => {
      await harness.getActions().handleJudgeSubmission(otherSub.id, 'valid');
    });
    expect(
      harness
        .getState()
        .currentColumnSubmissions.find((s) => s.id === otherSub.id)?.points
    ).toBe(5);

    await act(async () => {
      await harness.getActions().handleAdvanceTallyColumn();
    });
    expect(harness.getState().room?.currentTallyColumnIndex).toBe(1);

    await act(async () => {
      await harness.getActions().handleAdvanceTallyColumn();
      await harness.getActions().handleAdvanceTallyColumn();
    });
    expect(harness.getState().room?.phase).toBe('round_summary');

    await act(async () => {
      await harness.getActions().handleAdvanceToNextRound();
    });
    expect(harness.getState().room?.phase).toBe('lobby');
    expect(harness.getState().room?.currentRound).toBe(2);

    act(() => {
      harness.getActions().handleRequestExit();
    });
    expect(harness.getState().confirmingExit).toBe(true);
    act(() => {
      harness.getActions().handleCancelExit();
    });
    expect(harness.getState().confirmingExit).toBe(false);

    act(() => {
      harness.getActions().handleGoToScoreboard();
      harness.getActions().handleRequestExit();
      harness.getActions().handleExitArena();
    });
    expect(harness.getState().confirmingExit).toBe(false);
    expect(harness.getState().room).toBeNull();
    expect(mockPush).toHaveBeenCalledWith('/scoreboard');
    expect(mockReplace).toHaveBeenCalledWith('/hub');

    harness.unmount();
  });

  it('deve converter DomainError em estado de erro legível na ViewModel', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });

    await act(async () => {
      const ok = await harness.getActions().handleAddColumn('A');
      expect(ok).toBe(false);
    });
    expect(harness.getState().error).toBe(
      'O nome da coluna deve ter pelo menos 2 caracteres.'
    );

    await act(async () => {
      await harness.getActions().handleSpinRoulette('D');
    });

    await act(async () => {
      await harness.getActions().handleTriggerAdedonha();
    });
    expect(harness.getState().error).toContain('Preencha a coluna');

    await act(async () => {
      await harness.getActions().handleTimeOut();
    });
    expect(harness.getState().room?.phase).toBe('stop_countdown');

    await act(async () => {
      await harness.getActions().handleFinalizeStopNow();
    });
    expect(harness.getState().room?.phase).toBe('tally');

    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().loading).toBe(false);

    harness.unmount();
  });

  it('deve tratar erro ao tentar criar ou entrar em sala', async () => {
    const failingUseCases: IAdedonhaUseCases = {
      getSuggestedColumns: () => [],
      reconnectToRoom: () => {},
      getLocalPlayerId: async () => null,
      subscribeToRoom: () => () => {},
      getRoom: async () => {
        throw new ValidationError('Falha ao conectar à sala multiplayer.');
      },
      createRoom: async () => {
        throw new ValidationError('Apelido inválido para criar sala.');
      },
      joinRoom: async () => {
        throw new ValidationError('Código PIN inválido.');
      },
      leaveRoom: async () => {},
      removePlayer: async () => {
        throw new ValidationError('Erro');
      },
      addColumn: async () => {
        throw new ValidationError('Erro');
      },
      removeColumn: async () => {
        throw new ValidationError('Erro');
      },
      togglePack: async () => {
        throw new ValidationError('Erro');
      },
      updateConfig: async () => {
        throw new ValidationError('Erro');
      },
      getAvailableLetters: () => [],
      spinRoulette: async () => {
        throw new ValidationError('Erro');
      },
      ensureRoundFillingOpen: async () => {
        throw new ValidationError('Erro');
      },
      validateAnswerInitial: () => null,
      canTriggerStop: () => false,
      triggerAdedonha: async () => {
        throw new ValidationError('Erro');
      },
      submitAnswers: async () => {
        throw new ValidationError('Erro');
      },
      startStopCountdown: async () => {
        throw new ValidationError('Erro');
      },
      startTimeOutCountdown: async () => {
        throw new ValidationError('Erro');
      },
      finalizeStopCountdown: async () => {
        throw new ValidationError('Erro');
      },
      finishRoundByTimeOut: async () => {
        throw new ValidationError('Erro');
      },
      raiseDoubt: async () => {
        throw new ValidationError('Erro');
      },
      previewJudgeSubmission: (r) => r,
      judgeSubmission: async () => {
        throw new ValidationError('Erro');
      },
      advanceTallyColumn: async () => {
        throw new ValidationError('Erro');
      },
      advanceToNextRound: async () => {
        throw new ValidationError('Erro');
      },
      restartMatch: async () => {
        throw new ValidationError('Erro');
      },
      getAwards: () => ({
        generalChampion: null,
        fastestHand: null,
        rareVocabulary: null,
      }),
      getRoundStandings: () => ({
        rankedPlayers: [],
        summaryByPlayerId: {},
        hasTie: false,
        tieBreakCriterion: '',
      }),
    };

    const harness = createHookHarness(failingUseCases);
    await harness.mount();

    await act(async () => {
      const ok = await harness.getActions().handleCreateRoom('');
      expect(ok).toBe(false);
    });
    expect(harness.getState().error).toBe('Apelido inválido para criar sala.');

    await act(async () => {
      const ok = await harness.getActions().handleJoinRoom('12', 'Ana');
      expect(ok).toBe(false);
    });
    expect(harness.getState().error).toBe('Código PIN inválido.');

    await act(async () => {
      const ok = await harness.getActions().handleJoinDemoRoom();
      expect(ok).toBe(false);
    });
    expect(harness.getState().error).toBe(
      'Falha ao conectar à sala multiplayer.'
    );
    harness.unmount();
  });

  it('deve suportar Parâmetros/PIN copiado, UI otimista com rollback, timer via phaseEndsAt e revanche', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleCreateRoom('Heber');
    });

    act(() => {
      harness.getActions().handleOpenLobbySettings();
    });
    expect(harness.getState().isLobbySettingsOpen).toBe(true);

    act(() => {
      harness.getActions().handleCopyPin();
    });
    expect(harness.getState().pinCopied).toBe(true);
    act(() => {
      jest.advanceTimersByTime(2100);
    });
    expect(harness.getState().pinCopied).toBe(false);

    act(() => {
      harness.getActions().handleCloseLobbySettings();
    });
    expect(harness.getState().isLobbySettingsOpen).toBe(false);

    // Remoção otimista de participante + rollback quando o service falha
    const removeSpy = jest
      .spyOn(useCases, 'removePlayer')
      .mockRejectedValueOnce(new ValidationError('Falha ao remover convidado'));
    await act(async () => {
      await harness.getActions().handleRemovePlayer('player-2');
    });
    expect(harness.getState().error).toBe('Falha ao remover convidado');
    expect(
      harness.getState().room?.players.some((p) => p.id === 'player-2')
    ).toBe(true);
    removeSpy.mockRestore();

    await act(async () => {
      await harness.getActions().handleRemovePlayer('player-2');
    });
    expect(
      harness.getState().room?.players.some((p) => p.id === 'player-2')
    ).toBe(false);

    // Timer sincronizado com phaseEndsAt (não reinicia ao digitar)
    await act(async () => {
      await harness.getActions().handleSpinRoulette('D');
    });
    const initialRemaining = harness.getState().secondsRemaining;
    const roundDuration = harness.getState().room!.config.roundDurationSeconds;
    // Durante a revelação da letra pela roleta (#209) o cronômetro fica parado na duração cheia.
    expect(initialRemaining).toBe(roundDuration);
    act(() => {
      jest.advanceTimersByTime(ADEDONHA_LETTER_REVEAL_SECONDS * 1000 - 1000);
    });
    expect(harness.getState().secondsRemaining).toBe(roundDuration);
    // Depois da revelação, a rodada começa a contar.
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    expect(harness.getState().secondsRemaining).toBeLessThan(roundDuration);

    // Encerrar por tempo abre stop_countdown, depois apura e reinicia (revanche)
    await act(async () => {
      await harness.getActions().handleTimeOut();
    });
    expect(harness.getState().room?.phase).toBe('stop_countdown');

    await act(async () => {
      await harness.getActions().handleFinalizeStopNow();
    });
    expect(harness.getState().room?.phase).toBe('tally');

    await act(async () => {
      await harness.getActions().handleRestartMatch();
    });
    expect(harness.getState().room?.phase).toBe('lobby');
    expect(harness.getState().room?.currentRound).toBe(1);
    expect(harness.getState().pendingAction).toBeNull();

    // Pacotes temáticos na ViewModel atualizam suggestedColumns dinamicamente (Spec 059)
    expect(harness.getState().selectedPacks).toEqual(['Adedonha Clássica']);
    await act(async () => {
      await harness.getActions().handleTogglePack('Bíblico');
    });
    expect(harness.getState().selectedPacks).toEqual([
      'Adedonha Clássica',
      'Bíblico',
    ]);
    expect(harness.getState().suggestedColumns).toContain('Livro da Bíblia');
    expect(harness.getState().room?.config.columns).toContain('Livro da Bíblia');

    harness.unmount();
  });

  it('ao cancelar uma entrada lenta, sai da sala se o servidor concluir depois (#185)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const base = new AdedonhaUseCases(service);
    const hostRoom = await base.createRoom('Moderador');

    let resolveJoin!: (room: typeof hostRoom) => void;
    const pendingJoin = new Promise<typeof hostRoom>((resolve) => {
      resolveJoin = resolve;
    });
    const leaveRoom = jest.fn(async () => undefined);
    const useCases: IAdedonhaUseCases = Object.assign(Object.create(base), {
      joinRoom: () => pendingJoin,
      getLocalPlayerId: async () => 'player-fantasma',
      leaveRoom,
    });

    const harness = createHookHarness(useCases);
    await harness.mount();

    let joinPromise!: Promise<boolean>;
    act(() => {
      joinPromise = harness.getActions().handleJoinRoom(hostRoom.code, 'Rebeca');
    });

    act(() => {
      jest.advanceTimersByTime(4_000);
    });
    expect(harness.getState().isSlow).toBe(true);

    act(() => {
      harness.getActions().handleCancelRequest();
    });
    expect(harness.getState().isSlow).toBe(false);
    expect(harness.getState().loading).toBe(false);

    let joined: boolean | undefined;
    await act(async () => {
      resolveJoin(hostRoom);
      joined = await joinPromise;
    });

    expect(joined).toBe(false);
    expect(harness.getState().room).toBeNull();
    expect(leaveRoom).toHaveBeenCalledWith(hostRoom.id, 'player-fantasma');
    harness.unmount();
  });

  it('toca os sons da Roleta Expressiva pelo feedback de jogo (#209)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const feedback = {
      notifyRouletteSpin: jest.fn().mockResolvedValue(undefined),
      notifyRouletteLock: jest.fn().mockResolvedValue(undefined),
      notifyLetterReveal: jest.fn().mockResolvedValue(undefined),
    } as unknown as IGameFeedbackUseCases;

    let latestActions!: AdedonhaActions;
    const Host = () => {
      const [, actions] = useAdedonhaViewModel(useCases, feedback);
      latestActions = actions;
      return null;
    };
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(React.createElement(Host));
    });

    act(() => {
      latestActions.handleRouletteSpin();
      latestActions.handleRouletteLock();
      latestActions.handleLetterReveal();
    });

    expect(feedback.notifyRouletteSpin).toHaveBeenCalledTimes(1);
    expect(feedback.notifyRouletteLock).toHaveBeenCalledWith({ reduceMotion: false });
    expect(feedback.notifyLetterReveal).toHaveBeenCalledTimes(1);
    act(() => {
      tree.unmount();
    });
  });

  it('expõe errorVisualKind/errorFieldTarget em apelido duplicado, limpa com handleDismissError e avisa em remoção (#187, #198)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const realUseCases = new AdedonhaUseCases(service);
    const created = await realUseCases.createRoom('Anfitrião');
    const guestJoined = await realUseCases.joinRoom(created.code, 'Zaqueu');
    const guestId = guestJoined.players.find((p) => p.nickname === 'Zaqueu')!.id;

    let emitRoom!: (room: typeof guestJoined) => void;
    jest.spyOn(realUseCases, 'getLocalPlayerId').mockResolvedValue(guestId);
    jest
      .spyOn(realUseCases, 'joinRoom')
      .mockRejectedValueOnce(
        new ConflictError(
          'O apelido "Anfitrião" já está em uso nesta sala. Escolha outro apelido e tente novamente.',
          { code: 'DUPLICATE_NICKNAME' }
        )
      )
      .mockResolvedValueOnce(guestJoined);
    jest.spyOn(realUseCases, 'subscribeToRoom').mockImplementation((_id, cb) => {
      emitRoom = cb;
      return () => {};
    });
    jest
      .spyOn(realUseCases, 'removePlayer')
      .mockRejectedValueOnce(
        new DataSourceError('Não foi possível remover o participante.')
      );

    const harness = createHookHarness(realUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Anfitrião');
    });
    expect(harness.getState().errorVisualKind).toBe('conflict');
    expect(harness.getState().errorFieldTarget).toBe('nickname');

    act(() => {
      harness.getActions().handleDismissError();
    });
    expect(harness.getState().error).toBeNull();
    expect(harness.getState().errorFieldTarget).toBeNull();

    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Zaqueu');
    });

    await act(async () => {
      await harness.getActions().handleRemovePlayer('other');
    });
    expect(harness.getState().error).toBe('Não foi possível remover o participante.');

    act(() => {
      emitRoom({
        ...guestJoined,
        players: guestJoined.players.filter((p) => p.id !== guestId),
      });
    });
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().error).toContain('removido da sala');

    harness.unmount();
  });

  it('deve limpar respostas e erros residuais de convidados ao voltar para lobby da Rodada 2 e iniciar roulette (Issue #196 / Spec 074)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const created = await useCases.createRoom('Anfitrião');
    const guestJoined = await useCases.joinRoom(created.code, 'Mateus');
    const guestId = guestJoined.players.find((p) => p.nickname === 'Mateus')!.id;

    let emitRoom!: (room: typeof guestJoined) => void;
    jest.spyOn(useCases, 'getLocalPlayerId').mockResolvedValue(guestId);
    jest.spyOn(useCases, 'joinRoom').mockResolvedValueOnce(guestJoined);
    jest.spyOn(useCases, 'subscribeToRoom').mockImplementation((_id, cb) => {
      emitRoom = cb;
      return () => {};
    });

    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Mateus');
    });

    // Rodada 1 em filling com letra A: convidada preenche uma resposta
    act(() => {
      emitRoom({
        ...guestJoined,
        version: guestJoined.version + 1,
        phase: 'filling',
        currentRound: 1,
        currentLetter: 'A',
        usedLetters: ['A'],
      });
    });
    const firstColumn = harness.getState().room!.config.columns[0];
    act(() => {
      harness.getActions().handleChangeAnswer(firstColumn, 'Abraão');
    });
    expect(harness.getState().answers[firstColumn]).toBe('Abraão');

    // Rodada 2 volta ao lobby: answers deve ser limpo imediatamente
    act(() => {
      emitRoom({
        ...guestJoined,
        version: guestJoined.version + 2,
        phase: 'lobby',
        currentRound: 2,
        currentLetter: null,
        usedLetters: ['A'],
      });
    });
    expect(harness.getState().answers).toEqual({});

    // Rodada 2 entra em roulette com letra D: answers e fieldErrors permanecem limpos
    act(() => {
      emitRoom({
        ...guestJoined,
        version: guestJoined.version + 3,
        phase: 'roulette',
        currentRound: 2,
        currentLetter: 'D',
        usedLetters: ['A', 'D'],
      });
    });
    expect(harness.getState().answers).toEqual({});
    expect(harness.getState().fieldErrors[firstColumn]).toBeNull();

    harness.unmount();
  });

  it('notifica transferência de moderação e atualiza descrição do modal ao sair o anfitrião (#203)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);

    const created = await useCases.createRoom('Heber');

    const harness = createHookHarness(useCases);
    await harness.mount();
    await act(async () => {
      await harness.getActions().handleJoinRoom(created.code, 'Carla');
    });

    expect(harness.getState().isCurrentPlayerHost).toBe(false);
    expect(harness.getState().hostNickname).toBe('Heber');
    expect(harness.getState().moderatorLabel).toBe('Heber (Moderador)');

    await act(async () => {
      await useCases.leaveRoom(created.id, created.hostId);
    });

    expect(harness.getState().isCurrentPlayerHost).toBe(false);
    expect(harness.getState().hostNickname).toBe('Ana');
    expect(harness.getState().moderatorLabel).toBe('Ana (Moderador)');
    expect(harness.getState().hostTransferNotice).toBe(
      'Heber saiu da sala e Ana assumiu a moderação.'
    );
    expect(harness.getState().exitConfirmDescription).toBe(
      'A rodada continua para os outros jogadores da sala.'
    );

    harness.unmount();
  });

  it('deve mapear CONFLICT_PHASE para mensagem amigável e limpar erro ao mudar de fase (Issue #201)', async () => {
    const baseUseCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    let subscriberCallback:
      | ((room: Awaited<ReturnType<IAdedonhaUseCases['getRoom']>>) => void)
      | null = null;
    const created = await baseUseCases.createRoom('Host201');
    const demoRoom = await baseUseCases.joinRoom(created.code, 'Marta201');

    jest
      .spyOn(baseUseCases, 'getLocalPlayerId')
      .mockResolvedValue(demoRoom.players[1].id);
    jest
      .spyOn(baseUseCases, 'subscribeToRoom')
      .mockImplementation((_roomId, cb) => {
        subscriberCallback = cb;
        return () => {};
      });
    jest.spyOn(baseUseCases, 'joinRoom').mockResolvedValue(demoRoom);
    jest.spyOn(baseUseCases, 'getRoom').mockResolvedValue(demoRoom);
    jest.spyOn(baseUseCases, 'submitAnswers').mockResolvedValue(demoRoom);
    jest.spyOn(baseUseCases, 'finalizeStopCountdown').mockRejectedValue(
      new DomainError(
        'CONFLICT_PHASE: Envio de respostas encerrado para esta rodada.'
      )
    );

    const harness = createHookHarness(baseUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinRoom(demoRoom.code, 'Marta201');
    });

    await act(async () => {
      await harness.getActions().handleFinalizeStopNow();
    });

    expect(harness.getState().error).toBe('O tempo de envio desta rodada acabou.');
    expect(harness.getState().error).not.toContain('CONFLICT_PHASE');

    act(() => {
      subscriberCallback?.({
        ...demoRoom,
        version: demoRoom.version + 1,
        phase: 'round_summary',
      });
    });

    expect(harness.getState().error).toBeNull();
    harness.unmount();
  });

  it('não deve expor erro de envio encerrado enquanto a fase filling ainda aceita respostas (Issue #201)', async () => {
    const baseUseCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const created = await baseUseCases.createRoom('HostFilling');
    const joined = await baseUseCases.joinRoom(created.code, 'MartaFilling');
    const started = await baseUseCases.spinRoulette(joined.id, 'D');
    const fillingRoom = {
      ...started,
      phase: 'filling' as const,
      roundEndsAt: new Date(Date.now() + 45_000).toISOString(),
    };

    jest
      .spyOn(baseUseCases, 'getLocalPlayerId')
      .mockResolvedValue(fillingRoom.players[1].id);
    jest
      .spyOn(baseUseCases, 'subscribeToRoom')
      .mockImplementation((_roomId, cb) => {
        cb(fillingRoom);
        return () => {};
      });
    jest.spyOn(baseUseCases, 'joinRoom').mockResolvedValue(fillingRoom);
    jest.spyOn(baseUseCases, 'getRoom').mockResolvedValue(fillingRoom);
    jest.spyOn(baseUseCases, 'submitAnswers').mockResolvedValue(fillingRoom);
    jest.spyOn(baseUseCases, 'finalizeStopCountdown').mockRejectedValue(
      new DomainError(
        'CONFLICT_PHASE: Envio de respostas encerrado para esta rodada.'
      )
    );

    const harness = createHookHarness(baseUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinRoom(fillingRoom.code, 'MartaFilling');
    });

    expect(harness.getState().room?.phase).toBe('filling');
    expect(harness.getState().secondsRemaining).toBeGreaterThan(0);

    await act(async () => {
      await harness.getActions().handleFinalizeStopNow();
    });

    expect(harness.getState().error).toBeNull();
    harness.unmount();
  });

  it('envia respostas imediatamente ao entrar em stop_countdown, recupera falha com retry manual e calcula missingTallyPlayers (#194)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const hostUseCases = new AdedonhaUseCases(service);
    const created = await hostUseCases.createRoom('Moderador-Heber');
    await hostUseCases.joinRoom(created.code, 'Bruno');
    await hostUseCases.joinRoom(created.code, 'Carla');
    const daviRoom = await hostUseCases.joinRoom(created.code, 'Davi');
    const anaId = daviRoom.players.find((p) => p.nickname === 'Ana')!.id;

    // Simula aparelho da Ana com ViewModel própria
    const anaUseCases = new AdedonhaUseCases(service);
    jest.spyOn(anaUseCases, 'getLocalPlayerId').mockResolvedValue(anaId);
    let emitAnaRoom!: (room: typeof daviRoom) => void;
    jest.spyOn(anaUseCases, 'subscribeToRoom').mockImplementation((_id, cb) => {
      emitAnaRoom = cb;
      return () => {};
    });

    const submitSpy = jest
      .spyOn(anaUseCases, 'submitAnswers')
      .mockRejectedValueOnce(new DataSourceError('Oscilação de rede'))
      .mockRejectedValueOnce(new DataSourceError('Oscilação de rede'));

    const anaHarness = createHookHarness(anaUseCases);
    await anaHarness.mount();

    await act(async () => {
      jest
        .spyOn(anaUseCases, 'getRoom')
        .mockResolvedValueOnce(
          await service.spinAlphabetRoulette(created.id, 'D')
        );
      await anaHarness.getActions().handleJoinDemoRoom();
    });

    const fillingRoom = await service.openRoundFilling(created.id, 'roulette');
    act(() => {
      emitAnaRoom(fillingRoom);
      anaHarness.getActions().handleChangeAnswer('Nome', 'Davi');
      anaHarness
        .getActions()
        .handleChangeAnswer('CEP / Lugar', 'Dinamarca');
      anaHarness
        .getActions()
        .handleChangeAnswer('Animal', 'Damasco');
    });

    // Entra em stop_countdown: disparo automático imediato falha após 2 tentativas -> status 'failed'
    act(() => {
      jest.advanceTimersByTime(
        (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) *
          1000
      );
    });
    const stoppedRoom = await service.triggerAdedonhaStop(
      created.id,
      created.hostId,
      'stop'
    );
    await act(async () => {
      emitAnaRoom(stoppedRoom);
      await Promise.resolve();
    });
    await act(async () => {
      jest.advanceTimersByTime(700);
      await Promise.resolve();
    });

    expect(submitSpy).toHaveBeenCalledTimes(2);
    expect(anaHarness.getState().submissionSyncStatus).toBe('failed');
    expect(anaHarness.getState().submissionSyncError).toContain('Oscilação');

    // Agora o reenvio manual funciona mesmo após abrir tally dentro da janela de 3s
    submitSpy.mockRestore();
    const talliedRoom = await service.startTallyPhase(
      created.id,
      undefined,
      'stop_countdown'
    );
    act(() => {
      emitAnaRoom(talliedRoom);
    });
    expect(
      anaHarness
        .getState()
        .missingTallyPlayers.some((p) => p.id === anaId)
    ).toBe(true);

    await act(async () => {
      await anaHarness.getActions().handleRetrySubmitAnswers();
    });

    expect(anaHarness.getState().submissionSyncStatus).toBe('confirmed');
    expect(
      anaHarness
        .getState()
        .missingTallyPlayers.some((p) => p.id === anaId)
    ).toBe(false);
    expect(
      anaHarness
        .getState()
        .currentColumnSubmissions.some(
          (s) => s.playerId === anaId && s.answerText === 'Davi'
        )
    ).toBe(true);

    anaHarness.unmount();
  });

  it('expõe lostStopRaceWinner na corrida de cliques e incompleteColumnsOnStop para coluna em andamento (#189)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const created = await useCases.createRoom('Moderador');
    const anaRoom = await useCases.joinRoom(created.code, 'Davi');
    const daviId = anaRoom.players.find((p) => p.nickname === 'Davi')!.id;

    const hostHarness = createHookHarness(useCases);
    await hostHarness.mount();

    await act(async () => {
      jest.spyOn(useCases, 'getLocalPlayerId').mockResolvedValue(created.hostId);
      await hostHarness.getActions().handleJoinDemoRoom();
    });

    await act(async () => {
      await hostHarness.getActions().handleSpinRoulette('D');
    });

    act(() => {
      hostHarness.getActions().handleChangeAnswer('Nome', 'Davi');
      hostHarness.getActions().handleChangeAnswer('CEP / Lugar', 'Diadema');
      // 3ª coluna deixada com 1 letra (incompleta)
      hostHarness
        .getActions()
        .handleChangeAnswer('Animal', 'D');
    });
    expect(hostHarness.getState().incompleteColumnsOnStop).toEqual([
      'Animal',
    ]);

    act(() => {
      jest.advanceTimersByTime(
        (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS) *
          1000
      );
    });

    // Davi ganha a corrida de cliques antes do Moderador
    const roomId = hostHarness.getState().room!.id;
    await service.triggerAdedonhaStop(roomId, daviId, 'stop');

    // Moderador preenche a 3ª coluna e clica ADEDONHA! em seguida
    act(() => {
      hostHarness
        .getActions()
        .handleChangeAnswer('Animal', 'Damasco');
    });
    await act(async () => {
      await hostHarness.getActions().handleTriggerAdedonha();
    });

    expect(hostHarness.getState().lostStopRaceWinner).toBe('Davi');
    expect(hostHarness.getState().submissionSyncStatus).toBe('confirmed');
    expect(hostHarness.getState().error).toBeNull();

    hostHarness.unmount();
  });

  it('aplica trava de 15s sem stopAvailableAt, destrava sala presa em roulette e limita submittedPlayersCount aos jogadores ativos (#189)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const created = await useCases.createRoom('Moderador');

    const legacyUseCases = new AdedonhaUseCases(service);
    let emitRoom!: (room: typeof created) => void;
    jest.spyOn(legacyUseCases, 'subscribeToRoom').mockImplementation((_id, cb) => {
      emitRoom = cb;
      return () => {};
    });

    const harness = createHookHarness(legacyUseCases);
    await harness.mount();

    await act(async () => {
      const ok = await harness.getActions().handleJoinRoom(created.code, 'Rebeca');
      expect(ok).toBe(true);
    });

    // 1) Sala recebida sem `stopAvailableAt` (Worker antigo) deve manter trava de 15s via phaseEndsAt
    const joinedRoom = harness.getState().room!;
    const now = Date.now();
    const legacyFilling = {
      ...joinedRoom,
      version: joinedRoom.version + 1,
      phase: 'filling' as const,
      currentLetter: 'B',
      phaseEndsAt: new Date(now + (5 + 90) * 1000).toISOString(),
      stopAvailableAt: undefined,
    };
    act(() => {
      emitRoom(legacyFilling);
    });
    expect(harness.getState().stopLockSecondsRemaining).toBe(15);
    expect(harness.getState().canTriggerAdedonha).toBe(false);

    // 2) Submissões com 1 ID que saiu da sala nunca produzem "6/5"
    act(() => {
      emitRoom({
        ...legacyFilling,
        version: legacyFilling.version + 1,
        players: joinedRoom.players,
        submissions: [
          ...joinedRoom.players.map((p, i) => ({
            id: `sub-${i}`,
            roomId: created.id,
            roundNumber: 1,
            playerId: p.id,
            playerNickname: p.nickname,
            columnName: 'Nome',
            answerText: 'Barnabé',
            status: 'pending' as const,
            doubtCount: 0,
            points: 0,
          })),
          {
            id: 'sub-ghost',
            roomId: created.id,
            roundNumber: 1,
            playerId: 'ghost-player',
            playerNickname: 'Saiu',
            columnName: 'Nome',
            answerText: 'Boaz',
            status: 'pending' as const,
            doubtCount: 0,
            points: 0,
          },
        ],
      });
    });
    expect(harness.getState().submittedPlayersCount).toBe(
      joinedRoom.players.length
    );

    // 3) Sala presa em 'roulette' é destravada automaticamente pelo host após 1200ms
    const rouletteRoom = await service.spinAlphabetRoulette(created.id, 'B');
    const ensureSpy = jest.spyOn(legacyUseCases, 'ensureRoundFillingOpen');
    act(() => {
      emitRoom({
        ...rouletteRoom,
        version: legacyFilling.version + 2,
        hostId: harness.getState().currentPlayerId!,
      });
    });
    await act(async () => {
      jest.advanceTimersByTime(1_300);
      await Promise.resolve();
    });
    expect(ensureSpy).toHaveBeenCalledWith(created.id);
    expect(harness.getState().room?.phase).toBe('filling');

    harness.unmount();
  });

  it('recalcula duplicidade em cascata ao julgar resposta como inválida e revalidar (#217)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const created = await useCases.createRoom('Host217', ['Personagem', 'Lugar']);
    const joined = await useCases.joinRoom(created.code, 'Ana217');

    const harness = createHookHarness(useCases);
    await harness.mount();
    await act(async () => {
      await harness.getActions().handleJoinRoom(joined.code, 'Carla217');
    });

    const started = await useCases.spinRoulette(joined.id, 'D');
    const hostId = started.players[0].id;
    const anaId = started.players[1].id;
    await useCases.submitAnswers(started.id, hostId, {
      Personagem: 'Davi',
      Lugar: 'Damasco',
    });
    const tally = await useCases.finishRoundByTimeOut(started.id, anaId, {
      Personagem: 'dávi',
      Lugar: 'Dã',
    });

    const hostSub = tally.submissions.find(
      (s) => s.playerId === hostId && s.columnName === 'Personagem'
    )!;
    const anaSub = tally.submissions.find(
      (s) => s.playerId === anaId && s.columnName === 'Personagem'
    )!;
    expect(hostSub.status).toBe('repeated');
    expect(anaSub.status).toBe('repeated');

    await act(async () => {
      await harness.getActions().handleJudgeSubmission(anaSub.id, 'invalid');
    });

    const afterInvalid = harness.getState().room!;
    expect(
      afterInvalid.submissions.find((s) => s.id === hostSub.id)?.status
    ).toBe('unique');
    expect(
      afterInvalid.submissions.find((s) => s.id === hostSub.id)?.points
    ).toBe(10);

    await act(async () => {
      await harness.getActions().handleJudgeSubmission(anaSub.id, 'valid');
    });

    const afterRevalidate = harness.getState().room!;
    expect(
      afterRevalidate.submissions.find((s) => s.id === hostSub.id)?.status
    ).toBe('repeated');
    expect(
      afterRevalidate.submissions.find((s) => s.id === anaSub.id)?.status
    ).toBe('repeated');

    harness.unmount();
  });

  it('não dispara auto-envio vazio ao entrar diretamente em tally e persiste apelido/PIN (#191)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const submitSpy = jest.spyOn(useCases, 'submitAnswers');
    const prefUseCases = new MultiplayerEntryPreferenceUseCases(
      new MemoryMultiplayerEntryPreferenceDataSource()
    );

    const hostRoom = await service.createAdedonhaRoom('Moderador');
    await service.spinAlphabetRoulette(hostRoom.id, 'D');
    await service.openRoundFilling(hostRoom.id, 'roulette');
    await service.startTallyPhase(hostRoom.id);

    const harness = createHookHarness(useCases, prefUseCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleJoinRoom(hostRoom.code, 'Davi');
    });

    expect(harness.getState().room?.phase).toBe('tally');
    expect(submitSpy).not.toHaveBeenCalled();
    expect(harness.getState().submissionSyncStatus).toBe('idle');
    expect(harness.getState().savedNickname).toBe('Davi');
    expect(harness.getState().savedRoomCode).toBe(hostRoom.code);

    harness.unmount();
  });

  it('deve reagir a eventos de conexão WebSocket e permitir voltar à entrada ao encerrar sala (#207)', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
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
      await harness.getActions().handleCreateRoom('Moderador');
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
        reason: 'Sala encerrada pelo servidor.',
      });
    });
    expect(harness.getState().connectionStatus).toBe('closed');
    expect(harness.getState().roomClosedMessage).toBe(
      'Sala encerrada pelo servidor.'
    );
    expect(harness.getState().room).not.toBeNull();

    act(() => {
      harness.getActions().handleReturnToEntry();
    });
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().connectionStatus).toBe('connected');
    expect(harness.getState().roomClosedMessage).toBeNull();

    // Evento kicked devolve para a entrada com erro de autenticação
    await act(async () => {
      await harness.getActions().handleCreateRoom('Moderador');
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
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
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
      await harness.getActions().handleCreateRoom('Moderador');
    });
    const roomId = harness.getState().room?.id;

    act(() => {
      emitConnection({ status: 'disconnected', attempt: 3 });
    });
    // Recarregar a sala por HTTP não prova que o tempo real voltou
    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().connectionStatus).toBe('disconnected');

    act(() => {
      harness.getActions().handleReconnect();
    });
    expect(reconnectSpy).toHaveBeenCalledWith(roomId);

    expect(harness.getState().isRoomClosed).toBe(false);
    act(() => {
      emitConnection({ status: 'closed' });
    });
    expect(harness.getState().isRoomClosed).toBe(true);
    expect(harness.getState().roomClosedMessage).toBeNull();

    harness.unmount();
  });

  it('expõe entrada no lobby, resumo da rodada e dispara sons de grito, tique final e vitória (#223)', async () => {
    jest.useFakeTimers();
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    let emitRoom: (room: AdedonhaRoom) => void = () => {};
    const origSubscribe = useCases.subscribeToRoom.bind(useCases);
    jest
      .spyOn(useCases, 'subscribeToRoom')
      .mockImplementation((roomId, onRoomUpdated, onConnectionChange) => {
        emitRoom = onRoomUpdated;
        return origSubscribe(roomId, onRoomUpdated, onConnectionChange);
      });

    const feedback = {
      notifyRouletteSpin: jest.fn().mockResolvedValue(undefined),
      notifyRouletteLock: jest.fn().mockResolvedValue(undefined),
      notifyLetterReveal: jest.fn().mockResolvedValue(undefined),
      notifyAdedonhaStop: jest.fn().mockResolvedValue(undefined),
      notifyAdedonhaStopTick: jest.fn().mockResolvedValue(undefined),
      notifyAdedonhaVictory: jest.fn().mockResolvedValue(undefined),
    } as unknown as IGameFeedbackUseCases;

    const harness = createHookHarness(useCases, undefined, feedback);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleCreateRoom('Mod');
    });
    const room = harness.getState().room!;

    // Novo jogador entrando no lobby aciona toast e destaque temporários
    act(() => {
      emitRoom({
        ...room,
        version: room.version + 1,
        players: [
          ...room.players,
          {
            id: 'p-ana',
            nickname: 'Ana',
            isHost: false,
            isConnected: false,
            score: 0,
            stopCount: 0,
            uniqueAnswersCount: 0,
          },
        ],
      });
    });
    expect(harness.getState().lastJoinedPlayerName).toBe('Ana');
    expect(harness.getState().recentlyJoinedPlayerIds).toEqual(['p-ana']);

    // Entrar em stop_countdown com 2s restantes dispara grito e tique final
    act(() => {
      emitRoom({
        ...harness.getState().room!,
        version: harness.getState().room!.version + 1,
        phase: 'stop_countdown',
        currentLetter: 'M',
        phaseEndsAt: new Date(Date.now() + 2_000).toISOString(),
        stopTriggeredBy: 'Mod',
      });
    });
    expect(feedback.notifyAdedonhaStop).toHaveBeenCalledTimes(1);
    expect(feedback.notifyAdedonhaStopTick).toHaveBeenCalledWith(2, {
      reduceMotion: false,
    });

    // Empate + entrada em finished dispara som de vitória
    act(() => {
      emitRoom({
        ...harness.getState().room!,
        version: harness.getState().room!.version + 1,
        phase: 'finished',
        phaseEndsAt: null,
        players: harness.getState().room!.players.map((p) => ({
          ...p,
          score: 30,
        })),
      });
    });
    expect(harness.getState().hasTie).toBe(true);
    expect(feedback.notifyAdedonhaVictory).toHaveBeenCalledTimes(1);

    harness.unmount();
    jest.useRealTimers();
  });

  it('deve restaurar automaticamente a sala após remontar a tela (reload) sem novo join', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const prefUseCases = new MultiplayerEntryPreferenceUseCases(
      new MemoryMultiplayerEntryPreferenceDataSource()
    );
    const first = createHookHarness(useCases, prefUseCases);
    await first.mount();
    await act(async () => {
      await first.getActions().handleCreateRoom('Moderador');
    });
    const createdCode = first.getState().room!.code;
    const hostId = first.getState().room!.hostId;
    first.unmount();

    const second = createHookHarness(useCases, prefUseCases);
    await second.mount();
    await act(async () => {
      for (let i = 0; i < 8; i += 1) await Promise.resolve();
    });
    expect(second.getState().isRestoringSession).toBe(false);
    expect(second.getState().room?.code).toBe(createdCode);
    expect(second.getState().currentPlayerId).toBe(hostId);
    expect(second.getState().isCurrentPlayerHost).toBe(true);
    second.unmount();
  });

  it('deve limpar o PIN salvo e avisar quando a sala anterior não existe mais (404)', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const prefUseCases = new MultiplayerEntryPreferenceUseCases(
      new MemoryMultiplayerEntryPreferenceDataSource({
        lastNickname: 'Ana',
        lastPinByGame: { adedonha: 'ZZ9999' },
      })
    );
    jest
      .spyOn(useCases, 'getLocalPlayerId')
      .mockResolvedValue('player-anterior');
    jest
      .spyOn(useCases, 'getRoom')
      .mockRejectedValue(
        new DataSourceError('Sala não encontrada.', { code: 'NOT_FOUND' })
      );
    const harness = createHookHarness(useCases, prefUseCases);
    await harness.mount();
    await act(async () => {
      for (let i = 0; i < 8; i += 1) await Promise.resolve();
    });
    expect(harness.getState().isRestoringSession).toBe(false);
    expect(harness.getState().room).toBeNull();
    expect(harness.getState().savedRoomCode).toBe('');
    expect(harness.getState().error).toContain('encerrada');
    expect(
      (await prefUseCases.getEntryPreference()).lastPinByGame.adedonha
    ).toBeUndefined();
    harness.unmount();
  });

  it('deve manter o PIN salvo e explicar a falha quando a reconexão não alcança o servidor', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const prefUseCases = new MultiplayerEntryPreferenceUseCases(
      new MemoryMultiplayerEntryPreferenceDataSource({
        lastNickname: 'Ana',
        lastPinByGame: { adedonha: 'PG7777' },
      })
    );
    jest.spyOn(useCases, 'getLocalPlayerId').mockResolvedValue('player-1');
    jest
      .spyOn(useCases, 'getRoom')
      .mockRejectedValue(
        new DataSourceError('Sem conexão.', { code: 'CONNECTION' })
      );
    const harness = createHookHarness(useCases, prefUseCases);
    await harness.mount();
    await act(async () => {
      for (let i = 0; i < 8; i += 1) await Promise.resolve();
    });
    expect(harness.getState().isRestoringSession).toBe(false);
    expect(harness.getState().savedRoomCode).toBe('PG7777');
    expect(harness.getState().errorVisualKind).toBe('connection');
    expect(harness.getState().error).toContain('reconectar');
    expect(
      (await prefUseCases.getEntryPreference()).lastPinByGame.adedonha
    ).toBe('PG7777');
    harness.unmount();
  });

  it('não deve sobrescrever snapshot mais novo ao reverter atualização otimista que falhou', async () => {
    const service = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(service);
    const harness = createHookHarness(useCases);
    await harness.mount();
    await act(async () => {
      await harness.getActions().handleJoinDemoRoom();
    });
    const roomId = harness.getState().room!.id;
    expect(harness.getState().room?.config.roundDurationSeconds).toBe(90);

    jest.spyOn(useCases, 'updateConfig').mockImplementation(async () => {
      await service.updateAdedonhaConfig(roomId, { roundDurationSeconds: 45 });
      throw new DataSourceError('Falha simulada', { code: 'CONNECTION' });
    });

    await act(async () => {
      await harness.getActions().handleUpdateConfig({ roundDurationSeconds: 60 });
    });

    expect(harness.getState().room?.config.roundDurationSeconds).toBe(45);
    expect(harness.getState().errorVisualKind).toBe('connection');
    harness.unmount();
  });
});
