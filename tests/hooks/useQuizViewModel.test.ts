import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import {
  useQuizViewModel,
  type QuizActions,
  type QuizQuestionCountOption,
  type QuizState,
} from '@/viewmodel/useQuizViewModel';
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
  let latestState!: QuizState;
  let latestActions!: QuizActions;

  const Host = () => {
    const [state, actions] = useQuizViewModel(useCases, undefined, IDENTITY_RANDOM_FN);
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

describe('useQuizViewModel — Hook da Arena de Quiz Relâmpago (UC04)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve carregar dados, iniciar em pass-turn com 2 equipes e pergunta carregada (RF09)', async () => {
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
    expect(state.teams).toHaveLength(2);
    expect(state.currentTeam?.name).toBe('Equipe Azul');
    // Padrão da doc do jogo: 10 perguntas, 5 por equipe com 2 equipes.
    expect(state.totalQuestions).toBe(10);
    expect(state.questionsPerTeam).toBe(5);
    expect(state.configuredQuestionCount).toBe(10);
    // O pacote padrão tem 12 perguntas: 15 não é oferecido.
    expect(state.availableQuestionCounts).toEqual([5, 10]);
    expect(state.questionCountNotice).toBeNull();
    expect(state.currentQuestion).toBeDefined();
    expect(state.answerOutcome).toBeNull();
    expect(state.correctOption).toEqual(
      state.currentQuestion?.options.find(
        (opt) => opt.key === state.currentQuestion?.correctKey
      )
    );

    // 5 perguntas com 2 equipes viram 4 (2 por equipe) para a alternância ser justa.
    await act(async () => {
      await harness.getActions().handleSelectQuestionCount(5);
    });
    expect(harness.getState().totalQuestions).toBe(4);
    expect(harness.getState().questionsPerTeam).toBe(2);
    expect(harness.getState().questionCountNotice).toContain('2 por equipe');

    // Toques seguidos não podem sobrescrever um ao outro (fila no UseCase).
    await act(async () => {
      await Promise.all([
        harness.getActions().handleSelectDuration(30),
        harness.getActions().handleSelectQuestionCount(10),
      ]);
    });
    expect(harness.getState().turnDurationSeconds).toBe(30);
    expect(harness.getState().configuredQuestionCount).toBe(10);
    expect(harness.getState().totalQuestions).toBe(10);
    expect(harness.getState().questionCountNotice).toBeNull();
    const persisted = await useCases.getMatchSettings();
    expect(persisted.quiz).toEqual({ durationSeconds: 30, questionCount: 10, difficulty: 'misto' });

    harness.unmount();
  });

  it('deve transitar para playing ao acionar handleStartTurn (RF09, RF10)', async () => {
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

    const state = harness.getState();
    expect(state.phase).toBe('playing');
    expect(state.secondsRemaining).toBe(20);
    expect(state.selectedOptionKey).toBeNull();

    harness.unmount();
  });

  it('deve pontuar +10 pts ao selecionar a alternativa correta (RF14, RF26)', async () => {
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

    const correctKey = harness.getState().currentQuestion!.correctKey;

    await act(async () => {
      await harness.getActions().handleSelectOption(correctKey);
    });

    const state = harness.getState();
    expect(state.phase).toBe('answered');
    expect(state.isCorrect).toBe(true);
    expect(state.answerOutcome).toBe('correct');
    expect(state.selectedOptionKey).toBe(correctKey);
    expect(state.correctOption?.key).toBe(correctKey);
    expect(state.turnScoreDelta).toBe(10);
    expect(state.currentTeam?.score).toBe(10);

    harness.unmount();
  });

  it('deve marcar erro e não pontuar ao selecionar alternativa incorreta (RF14, RF26)', async () => {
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

    const correctKey = harness.getState().currentQuestion!.correctKey;
    const wrongKey = correctKey === 'A' ? 'B' : 'A';

    await act(async () => {
      await harness.getActions().handleSelectOption(wrongKey);
    });

    const state = harness.getState();
    expect(state.phase).toBe('answered');
    expect(state.isCorrect).toBe(false);
    expect(state.answerOutcome).toBe('wrong');
    expect(state.selectedOptionKey).toBe(wrongKey);
    expect(state.turnScoreDelta).toBe(0);
    expect(state.currentTeam?.score).toBe(0);

    harness.unmount();
  });

  it('deve bloquear novos toques após responder a pergunta', async () => {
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

    const correctKey = harness.getState().currentQuestion!.correctKey;

    await act(async () => {
      await harness.getActions().handleSelectOption(correctKey);
    });

    const wrongKey = correctKey === 'A' ? 'B' : 'A';
    await act(async () => {
      await harness.getActions().handleSelectOption(wrongKey);
    });

    expect(harness.getState().selectedOptionKey).toBe(correctKey);

    harness.unmount();
  });

  it('deve esgotar o tempo ao chamar handleTick repetidamente e marcar erro (RF10)', async () => {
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

    // Simula contagem regressiva até zero
    for (let i = 0; i < 20; i++) {
      act(() => {
        harness.getActions().handleTick();
      });
    }

    const state = harness.getState();
    expect(state.secondsRemaining).toBe(0);
    expect(state.phase).toBe('answered');
    expect(state.isCorrect).toBe(false);
    expect(state.answerOutcome).toBe('timeout');

    harness.unmount();
  });

  it('deve avançar para a próxima equipe e pergunta ao chamar handleNextQuestion', async () => {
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
      await harness.getActions().handleSelectOption('A');
    });

    act(() => {
      harness.getActions().handleNextQuestion();
    });

    const state = harness.getState();
    expect(state.phase).toBe('pass-turn');
    expect(state.answerOutcome).toBeNull();
    expect(state.currentQuestionIndex).toBe(1);
    expect(state.currentTeamIndex).toBe(1);
    expect(state.currentTeam?.name).toBe('Equipe Laranja');

    harness.unmount();
  });

  it('deve transitar para finished ao concluir a última pergunta (RF12)', async () => {
    const customQuestions = [
      {
        id: 'q1',
        question: 'P1?',
        options: [
          { key: 'A' as const, text: 'Opt1' },
          { key: 'B' as const, text: 'Opt2' },
          { key: 'C' as const, text: 'Opt3' },
          { key: 'D' as const, text: 'Opt4' },
        ],
        correctKey: 'A' as const,
        category: 'Bíblico' as const,
        difficulty: 'facil' as const,
      },
    ];

    const catalogDs = new MemoryGameCatalogDataSource(undefined, undefined, customQuestions);
    const useCases = new PgPlayUseCases(new MemoryTeamDataSource(), catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    await act(async () => {
      await harness.getActions().handleSelectOption('A');
    });

    act(() => {
      harness.getActions().handleNextQuestion();
    });

    expect(harness.getState().phase).toBe('finished');

    harness.unmount();
  });

  it('deve tratar saída segura e navegação ao placar (RF11, RF12)', async () => {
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
      harness.getActions().handleConfirmExit();
    });
    expect(mockReplace).toHaveBeenCalledWith('/hub');

    act(() => {
      harness.getActions().handleGoToScoreboard();
    });
    expect(mockPush).toHaveBeenCalledWith('/scoreboard');

    harness.unmount();
  });

  it('deve sinalizar isLastQuestion apenas na última pergunta configurada', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    // 5 perguntas com 2 equipes viram 4 (alternância justa).
    await act(async () => {
      await harness.getActions().handleSelectQuestionCount(5);
    });
    expect(harness.getState().totalQuestions).toBe(4);

    for (let i = 0; i < 3; i += 1) {
      expect(harness.getState().isLastQuestion).toBe(false);
      act(() => {
        harness.getActions().handleNextQuestion();
      });
    }
    expect(harness.getState().currentQuestionIndex).toBe(3);
    expect(harness.getState().isLastQuestion).toBe(true);

    act(() => {
      harness.getActions().handleNextQuestion();
    });
    expect(harness.getState().phase).toBe('finished');

    harness.unmount();
  });

  it('deve marcar o chip na hora e voltar ao valor salvo quando o UseCase rejeitar', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    let pending!: Promise<void>;
    act(() => {
      pending = harness.getActions().handleSelectDuration(30);
    });
    // Atualização otimista: o chip já aparece selecionado antes da gravação.
    expect(harness.getState().turnDurationSeconds).toBe(30);
    await act(async () => {
      await pending;
    });

    await act(async () => {
      await harness
        .getActions()
        .handleSelectQuestionCount(25 as QuizQuestionCountOption);
    });
    expect(harness.getState().inlineError).toBe(
      'A quantidade de perguntas do Quiz deve ser 5, 10 ou 15.'
    );
    expect(harness.getState().error).toBeNull();
    expect(harness.getState().configuredQuestionCount).toBe(10);
    expect(harness.getState().turnDurationSeconds).toBe(30);

    harness.unmount();
  });

  it('deve filtrar perguntas por pacotes de categorias e impedir seleção vazia com categoryWarning (RF28)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    const initialCats = [...harness.getState().selectedCategories];
    expect(initialCats).toHaveLength(8);

    // Desmarca todas menos a primeira ('Bíblico')
    for (let i = 1; i < initialCats.length; i += 1) {
      await act(async () => {
        await harness.getActions().handleToggleCategory(initialCats[i]);
      });
    }

    expect(harness.getState().selectedCategories).toEqual(['Bíblico']);
    expect(harness.getState().currentQuestion?.category).toBe('Bíblico');
    expect(harness.getState().categoryWarning).toBeNull();

    // Tentar desmarcar o último pacote deve manter 'Bíblico' e registrar categoryWarning
    await act(async () => {
      await harness.getActions().handleToggleCategory('Bíblico');
    });

    expect(harness.getState().selectedCategories).toEqual(['Bíblico']);
    expect(harness.getState().categoryWarning).toContain('Selecione pelo menos um pacote');

    // Reativar uma categoria limpa o warning
    await act(async () => {
      await harness.getActions().handleToggleCategory('Ciência');
    });
    expect(harness.getState().selectedCategories).toEqual(['Bíblico', 'Ciência']);
    expect(harness.getState().categoryWarning).toBeNull();

    harness.unmount();
  });

  it('deve filtrar as perguntas pelo nível escolhido e salvar o parâmetro (RF29, Spec 042)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();
    expect(harness.getState().difficulty).toBe('misto');

    await act(async () => {
      await harness.getActions().handleSelectDifficulty('dificil');
    });

    const state = harness.getState();
    expect(state.difficulty).toBe('dificil');
    expect(state.currentQuestion?.difficulty).toBe('dificil');
    expect(state.categoryWarning).toBeNull();
    expect((await useCases.getMatchSettings()).quiz.difficulty).toBe('dificil');
    harness.unmount();
  });

  it('deve fechar catch em handleSelectOption e separar difficultyWarning e falha de equipes (T026)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    jest
      .spyOn(useCases, 'scoreQuizAnswer')
      .mockRejectedValueOnce(new Error('falha inesperada ao pontuar'));

    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    expect(harness.getState().phase).toBe('playing');

    await act(async () => {
      await harness.getActions().handleSelectOption('A');
    });
    expect(harness.getState().error).toBeNull();
    expect(harness.getState().inlineError).toBe(
      'Não foi possível salvar a pontuação desta resposta. Tente novamente.'
    );

    act(() => {
      harness.getActions().handleDismissInlineError();
    });
    expect(harness.getState().inlineError).toBeNull();
    harness.unmount();

    const emptyDiffCatalog = new MemoryGameCatalogDataSource(undefined, undefined, [
      {
        id: 'q1',
        question: 'Pergunta única?',
        category: 'Bíblico',
        difficulty: 'facil',
        correctKey: 'A',
        explanation: 'Explicação',
        options: [
          { key: 'A', text: 'Sim' },
          { key: 'B', text: 'Não' },
          { key: 'C', text: 'Talvez' },
          { key: 'D', text: 'Nunca' },
        ],
      },
    ]);
    const diffUseCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      emptyDiffCatalog,
      new MemoryMatchSettingsDataSource()
    );
    const diffHarness = createHookHarness(diffUseCases);
    await diffHarness.mount();

    await act(async () => {
      await diffHarness.getActions().handleSelectDifficulty('dificil');
    });
    expect(diffHarness.getState().difficulty).toBe('misto');
    expect(diffHarness.getState().difficultyWarning).toBe(
      'Nenhuma pergunta neste nível de dificuldade para os pacotes escolhidos.'
    );
    diffHarness.unmount();

    const failTeamsUseCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    jest.spyOn(failTeamsUseCases, 'listTeams').mockRejectedValueOnce(new Error('storage offline'));
    const failHarness = createHookHarness(failTeamsUseCases);
    await failHarness.mount();
    expect(failHarness.getState().teams).toEqual([]);
    expect(failHarness.getState().error).toBe(
      'Não foi possível inicializar a Arena de Quiz. Tente novamente.'
    );
    failHarness.unmount();
  });
});
