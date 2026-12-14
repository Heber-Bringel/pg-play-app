import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import { ValidationError } from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import {
  MIMICA_FEEDBACK_DURATION_MS,
  useMimicaViewModel,
  type MimicaActions,
  type MimicaState,
} from '@/viewmodel/useMimicaViewModel';
import { mockPush, mockReplace } from '../__mocks__/expo-router';
import { MemoryMatchSettingsDataSource } from '@/infra/datasources/memoryMatchSettingsDataSource';
import { PRE_GAME_GO_MS, PRE_GAME_STEP_MS } from '@/model/entities/preGameCountdown';

// Contagem "3, 2, 1, VAI!" (issue #99): a rodada só começa depois dela.
function finishPreGameCountdown() {
  act(() => {
    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
  });
}

// Mantém a ordem original do baralho (Fisher–Yates com j = i).
const IDENTITY_RANDOM_FN = () => 0.999999;

function createHookHarness(useCases: IPgPlayUseCases) {
  let latestState!: MimicaState;
  let latestActions!: MimicaActions;

  const Host = () => {
    const [state, actions] = useMimicaViewModel(useCases, undefined, IDENTITY_RANDOM_FN);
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

describe('useMimicaViewModel — Hook da Arena de Mímica Expressiva (UC03)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve iniciar na fase de passagem de turno (pass-turn) com 2 equipes e palavra protegida (RF09, RF24)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    const state = harness.getState();
    expect(state.loading).toBe(false);
    expect(state.phase).toBe('pass-turn');
    expect(state.currentTeam?.name).toBe('Equipe Azul');
    expect(state.secondsRemaining).toBe(60);
    expect(state.currentCard?.word).toBe('Noé Construindo a Arca');

    harness.unmount();
  });

  it('deve mostrar a contagem 3, 2, 1, VAI! antes de começar o turno e o cronômetro (#99)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();
    expect(harness.getState().preGameStep).toBeNull();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    expect(harness.getState().phase).toBe('pass-turn');
    expect(harness.getState().preGameStep).toBe(3);

    // Tocar de novo durante a contagem não reinicia nada.
    act(() => {
      harness.getActions().handleStartTurn();
    });
    act(() => {
      jest.advanceTimersByTime(PRE_GAME_STEP_MS);
    });
    expect(harness.getState().preGameStep).toBe(2);
    act(() => {
      jest.advanceTimersByTime(PRE_GAME_STEP_MS * 2);
    });
    expect(harness.getState().preGameStep).toBe(0);
    expect(harness.getState().phase).toBe('pass-turn');
    expect(harness.getState().secondsRemaining).toBe(60);

    act(() => {
      jest.advanceTimersByTime(PRE_GAME_GO_MS);
    });
    expect(harness.getState().preGameStep).toBeNull();
    expect(harness.getState().phase).toBe('playing');

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(harness.getState().secondsRemaining).toBe(59);

    harness.unmount();
  });

  it('deve cancelar a contagem ao sair da tela (#99)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    harness.unmount();

    expect(() => {
      jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
    }).not.toThrow();
    expect(jest.getTimerCount()).toBe(0);
  });

  it('deve iniciar o turno ao tocar em Estou Pronto, ocultar/revelar palavra, pontuar +20 e pular -5 (RF13, RF25)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    expect(harness.getState().phase).toBe('playing');
    expect(harness.getState().wordVisible).toBe(true);

    act(() => {
      harness.getActions().handleToggleWordVisibility();
    });
    expect(harness.getState().wordVisible).toBe(false);

    await act(async () => {
      await harness.getActions().handleHit();
    });
    expect(harness.getState().currentTeam?.score).toBe(20);
    expect(harness.getState().turnHits).toBe(1);
    expect(harness.getState().turnPointsDelta).toBe(20);
    expect(harness.getState().wordVisible).toBe(true);
    expect(harness.getState().currentCard?.word).toBe('Davi Atirando a Funda');

    await act(async () => {
      await harness.getActions().handleSkip();
    });
    expect(harness.getState().currentTeam?.score).toBe(15);
    expect(harness.getState().turnSkips).toBe(1);
    expect(harness.getState().turnPointsDelta).toBe(15);

    harness.unmount();
  });

  it('deve mostrar feedback visual de acerto e pulo por 900 ms sem segurar a próxima carta (#90)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    expect(harness.getState().lastFeedback).toBeNull();
    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    await act(async () => {
      await harness.getActions().handleHit();
    });
    const hitFeedback = harness.getState().lastFeedback;
    expect(hitFeedback).toMatchObject({ outcome: 'hit', pointsDelta: 20 });
    // A carta já avançou enquanto o feedback está visível.
    expect(harness.getState().currentCard?.word).toBe('Davi Atirando a Funda');

    act(() => {
      jest.advanceTimersByTime(MIMICA_FEEDBACK_DURATION_MS - 100);
    });
    expect(harness.getState().lastFeedback).not.toBeNull();

    // Um novo toque reinicia o feedback com outro seq.
    await act(async () => {
      await harness.getActions().handleSkip();
    });
    const skipFeedback = harness.getState().lastFeedback;
    expect(skipFeedback).toMatchObject({ outcome: 'skip', pointsDelta: -5 });
    expect(skipFeedback?.seq).toBeGreaterThan(hitFeedback?.seq ?? 0);

    act(() => {
      jest.advanceTimersByTime(MIMICA_FEEDBACK_DURATION_MS - 100);
    });
    expect(harness.getState().lastFeedback?.outcome).toBe('skip');

    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(harness.getState().lastFeedback).toBeNull();

    harness.unmount();
  });

  it('deve limpar o feedback visual quando o turno acaba (#90)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    await act(async () => {
      await harness.getActions().handleHit();
    });
    expect(harness.getState().lastFeedback).not.toBeNull();

    act(() => {
      for (let i = 0; i < 60; i += 1) {
        harness.getActions().handleTick();
      }
    });
    expect(harness.getState().phase).toBe('turn-summary');
    expect(harness.getState().lastFeedback).toBeNull();

    harness.unmount();
  });

  it('deve decrementar o cronômetro até 00:00, exibir resumo do turno e alternar entre equipes e rodadas (RF10, RF31)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleSelectRounds(1);
      harness.getActions().handleSelectDuration(45);
    });

    await act(async () => {
      await harness.getActions().handleToggleCategory('Cultura Pop');
    });

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    expect(harness.getState().secondsRemaining).toBe(45);

    act(() => {
      for (let i = 0; i < 45; i += 1) {
        harness.getActions().handleTick();
      }
    });
    expect(harness.getState().secondsRemaining).toBe(0);
    expect(harness.getState().phase).toBe('turn-summary');

    act(() => {
      harness.getActions().handleNextTurn();
    });
    expect(harness.getState().phase).toBe('pass-turn');
    expect(harness.getState().currentTeam?.name).toBe('Equipe Laranja');

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    act(() => {
      jest.advanceTimersByTime(1000);
      for (let i = 0; i < 44; i += 1) {
        harness.getActions().handleTick();
      }
    });
    expect(harness.getState().phase).toBe('turn-summary');

    act(() => {
      harness.getActions().handleNextTurn();
    });
    expect(harness.getState().phase).toBe('finished');

    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().loading).toBe(false);

    act(() => {
      harness.getActions().handleGoToScoreboard();
    });
    expect(mockPush).toHaveBeenCalledWith('/scoreboard');

    harness.unmount();
  });

  it('deve pausar o cronômetro enquanto a confirmação de saída estiver aberta (RF11)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    const startSeconds = harness.getState().secondsRemaining;

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(harness.getState().secondsRemaining).toBe(startSeconds - 2);

    act(() => {
      harness.getActions().handleRequestExit();
    });
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(harness.getState().secondsRemaining).toBe(startSeconds - 2);

    act(() => {
      harness.getActions().handleCancelExit();
    });
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(harness.getState().secondsRemaining).toBe(startSeconds - 3);

    harness.unmount();
  });

  it('deve encerrar a partida automaticamente quando todas as cartas do pacote forem acertadas (RF12, RF30)', async () => {
    const smallCatalog = new MemoryGameCatalogDataSource([
      { id: 'c1', word: 'Davi', category: 'Bíblico', points: 20 },
    ]);
    const useCases = new PgPlayUseCases(new MemoryTeamDataSource(), smallCatalog, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    await act(async () => {
      await harness.getActions().handleHit();
    });

    expect(harness.getState().phase).toBe('finished');
    expect(harness.getState().remainingCardsCount).toBe(0);

    harness.unmount();
  });

  it('deve tratar confirmação de saída segura e erros de validação de categorias (RF11, RF28)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleRequestExit();
    });
    expect(harness.getState().confirmingExit).toBe(true);

    act(() => {
      harness.getActions().handleCancelExit();
    });
    expect(harness.getState().confirmingExit).toBe(false);

    act(() => {
      harness.getActions().handleRequestExit();
      harness.getActions().handleConfirmExit();
    });
    expect(mockReplace).toHaveBeenCalledWith('/hub');

    // Tentar desmarcar todas as categorias na Mímica deve preservar a última e exibir categoryWarning (RF28)
    const allCats = [...harness.getState().selectedCategories];
    for (let i = 1; i < allCats.length; i += 1) {
      await act(async () => {
        await harness.getActions().handleToggleCategory(allCats[i]);
      });
    }
    expect(harness.getState().selectedCategories).toHaveLength(1);
    const lastCat = harness.getState().selectedCategories[0];
    await act(async () => {
      await harness.getActions().handleToggleCategory(lastCat);
    });
    expect(harness.getState().selectedCategories).toEqual([lastCat]);
    expect(harness.getState().categoryWarning).toContain('Selecione pelo menos um pacote');

    const failingUseCases: IPgPlayUseCases = {
      listMinigames: async () => [],
      listContentPacks: async () => [],
      listTeams: async () => {
        throw new ValidationError('Erro simulado ao carregar equipes.');
      },
      addTeam: async () => {
        throw new ValidationError('Erro simulado ao adicionar equipe.');
      },
      removeTeam: async () => {
        throw new ValidationError('Erro simulado ao remover equipe.');
      },
      listMimicaCards: async () => [],
      scoreMimicaHit: async () => [],
      scoreMimicaSkip: async () => [],
      listForcaPuzzles: async () => [],
      scoreForcaWord: async () => [],
      listQuizQuestions: async () => [],
      scoreQuizAnswer: async () => [],
      listDesenhoCards: async () => [],
      scoreDesenhoHit: async () => [],
      scoreDesenhoSkip: async () => [],
      getScoreboard: async () => [],
      resetScoreboard: async () => [],
      getMatchSettings: async () => ({
        mimica: { durationSeconds: 60, totalRounds: 3 },
        quiz: { durationSeconds: 20, questionCount: 5, difficulty: 'misto' },
        forca: { maxAttempts: 5, totalRounds: 3, difficulty: 'misto' },
        desenho: { durationSeconds: 90, totalRounds: 3 },
      }),
      updateMimicaSettings: async () => {
        throw new ValidationError('Erro simulado.');
      },
      updateQuizSettings: async () => {
        throw new ValidationError('Erro simulado.');
      },
      updateForcaSettings: async () => {
        throw new ValidationError('Erro simulado.');
      },
      updateDesenhoSettings: async () => {
        throw new ValidationError('Erro simulado.');
      },
      planQuizMatch: () => ({ totalQuestions: 0, questionsPerTeam: 0, limitedByBank: false }),
      listAvailableQuizQuestionCounts: () => [5],
    };
    const errorHarness = createHookHarness(failingUseCases);
    await errorHarness.mount();
    expect(errorHarness.getState().error).toBe('Erro simulado ao carregar equipes.');

    errorHarness.unmount();
  });

  it('deve registrar inlineError em falha de jogada e pausar o timer sem bloquear a sessão (T025)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    jest.spyOn(useCases, 'scoreMimicaHit').mockRejectedValueOnce(new Error('falha transitória'));

    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    expect(harness.getState().phase).toBe('playing');

    const secondsBefore = harness.getState().secondsRemaining;
    await act(async () => {
      await harness.getActions().handleHit();
    });
    expect(harness.getState().error).toBeNull();
    expect(harness.getState().inlineError).toBe(
      'Não foi possível registrar o acerto na rodada. Tente novamente.'
    );

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(harness.getState().secondsRemaining).toBe(secondsBefore);

    act(() => {
      harness.getActions().handleDismissInlineError();
    });
    expect(harness.getState().inlineError).toBeNull();
    harness.unmount();

    const retryUseCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    jest
      .spyOn(retryUseCases, 'listTeams')
      .mockRejectedValueOnce(new Error('falha temporária'));
    const retryHarness = createHookHarness(retryUseCases);
    await retryHarness.mount();
    expect(retryHarness.getState().error).toBe(
      'Não foi possível carregar a Arena de Mímica Expressiva. Tente novamente.'
    );

    await act(async () => {
      await retryHarness.getActions().handleRetry();
    });
    expect(retryHarness.getState().error).toBeNull();
    expect(retryHarness.getState().teams.length).toBeGreaterThanOrEqual(2);
    expect(retryHarness.getState().phase).toBe('pass-turn');

    retryHarness.unmount();
  });
});
