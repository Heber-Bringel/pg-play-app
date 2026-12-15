import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import { ValidationError } from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import {
  shufflePuzzles,
  useForcaViewModel,
  type ForcaActions,
  type ForcaState,
} from '@/viewmodel/useForcaViewModel';
import { mockPush, mockReplace } from '../__mocks__/expo-router';
import { MemoryMatchSettingsDataSource } from '@/infra/datasources/memoryMatchSettingsDataSource';
import { PRE_GAME_GO_MS, PRE_GAME_STEP_MS } from '@/model/entities/preGameCountdown';

// Contagem "3, 2, 1, VAI!" (issue #99): a rodada só começa depois dela.
function finishPreGameCountdown() {
  act(() => {
    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
  });
}

const IDENTITY_RANDOM_FN = () => 0.999999;

function createHookHarness(
  useCases: IPgPlayUseCases,
  randomFn: () => number = IDENTITY_RANDOM_FN
) {
  let latestState!: ForcaState;
  let latestActions!: ForcaActions;

  const Host = () => {
    const [state, actions] = useForcaViewModel(useCases, undefined, randomFn);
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

describe('useForcaViewModel — Hook da Arena do Jogo da Forca (UC05)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve inicializar na fase setup e transitar para pass-turn com handleStartMatch (#111, RF09, RF15)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    const state = harness.getState();
    expect(state.phase).toBe('setup');
    expect(state.teams).toHaveLength(2);
    expect(state.currentTeam?.name).toBe('Equipe Azul');
    expect(state.maxAttempts).toBe(6);
    expect(state.remainingAttempts).toBe(6);
    expect(state.currentPuzzle?.word).toBe('COMUNHÃO');
    expect(state.maskedWord.length).toBe('COMUNHÃO'.length);
    expect(state.maskedWord.every((l) => !l.revealed)).toBe(true);
    expect(state.remainingSwapsForCurrentTeam).toBe(1);

    act(() => {
      harness.getActions().handleStartMatch();
    });
    expect(harness.getState().phase).toBe('pass-turn');

    harness.unmount();
  });

  it('deve transitar para playing ao acionar handleStartTurn (RF24)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    expect(harness.getState().phase).toBe('playing');
    expect(harness.getState().remainingAttempts).toBe(6);

    harness.unmount();
  });

  it('deve registrar acerto (Hit) e normalizar acentos ao adivinhar letra correta (RF15)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    await act(async () => {
      await harness.getActions().handleGuessLetter('C');
    });

    let state = harness.getState();
    expect(state.guessedLetters).toContain('C');
    expect(state.maskedWord[0].revealed).toBe(true);
    expect(state.maskedWord[0].original).toBe('C');
    expect(state.remainingAttempts).toBe(6);

    await act(async () => {
      await harness.getActions().handleGuessLetter('A');
    });

    state = harness.getState();
    expect(state.guessedLetters).toContain('A');
    // Em COMUNHÃO, 'Ã' deve ser revelada pelo palpite 'A'
    const aSlot = state.maskedWord.find((l) => l.normalized === 'A');
    expect(aSlot?.revealed).toBe(true);
    expect(aSlot?.original).toBe('Ã');

    harness.unmount();
  });

  it('deve registrar erro (Miss) e decrementar tentativa ao errar letra (RF15)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    await act(async () => {
      await harness.getActions().handleGuessLetter('Z');
    });

    const state = harness.getState();
    expect(state.guessedLetters).toContain('Z');
    expect(state.remainingAttempts).toBe(5);
    expect(state.phase).toBe('playing');

    harness.unmount();
  });

  it('deve declarar derrota e revelar a palavra quando tentativas esgotam (RF27)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    const wrongLetters = ['Z', 'X', 'V', 'K', 'J', 'W'];
    for (const char of wrongLetters) {
      await act(async () => {
        await harness.getActions().handleGuessLetter(char);
      });
    }

    const state = harness.getState();
    expect(state.remainingAttempts).toBe(0);
    expect(state.wordLost).toBe(true);
    expect(state.phase).toBe('word-result');
    expect(state.earnedPoints).toBe(0);
    expect(state.maskedWord.every((l) => l.revealed)).toBe(true);

    harness.unmount();
  });

  it('deve somar +30 pts mais bônus de tentativas restantes na vitória (RF27)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    // COMUNHÃO possui letras únicas: C, O, M, U, N, H, A
    const letters = ['C', 'O', 'M', 'U', 'N', 'H', 'A'];
    for (const char of letters) {
      await act(async () => {
        await harness.getActions().handleGuessLetter(char);
      });
    }

    const state = harness.getState();
    expect(state.wordWon).toBe(true);
    expect(state.phase).toBe('word-result');
    expect(state.remainingAttempts).toBe(6);
    expect(state.bonusPoints).toBe(12); // 6 * 2
    expect(state.earnedPoints).toBe(42); // 30 + 12

    const team = state.teams.find((t) => t.id === 'team-1');
    expect(team?.score).toBe(42);

    harness.unmount();
  });

  it('deve trocar a palavra com confirmação respeitando o limite de 1 troca por equipe (#111)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    act(() => {
      harness.getActions().handleStartMatch();
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();

    const originalWord = harness.getState().currentPuzzle?.word;

    await act(async () => {
      await harness.getActions().handleGuessLetter('C');
    });
    await act(async () => {
      await harness.getActions().handleGuessLetter('Z');
    });

    expect(harness.getState().remainingAttempts).toBe(5);
    expect(harness.getState().guessedLetters).toHaveLength(2);
    expect(harness.getState().canSwapWord).toBe(true);

    act(() => {
      harness.getActions().handleRequestSwapWord();
    });
    expect(harness.getState().confirmingSwap).toBe(true);

    act(() => {
      harness.getActions().handleCancelSwapWord();
    });
    expect(harness.getState().confirmingSwap).toBe(false);

    act(() => {
      harness.getActions().handleRequestSwapWord();
      harness.getActions().handleConfirmSwapWord();
    });

    const swappedState = harness.getState();
    expect(swappedState.confirmingSwap).toBe(false);
    expect(swappedState.currentPuzzle?.word).not.toBe(originalWord);
    expect(swappedState.remainingAttempts).toBe(6);
    expect(swappedState.guessedLetters).toHaveLength(0);
    expect(swappedState.remainingSwapsForCurrentTeam).toBe(0);
    expect(swappedState.canSwapWord).toBe(false);

    harness.unmount();
  });

  it('deve avançar equipes com handleNextWord e finalizar ao terminar rodadas (RF12)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
    const harness = createHookHarness(useCases);

    await harness.mount();

    await act(async () => {
      await harness.getActions().handleSelectRounds(1);
    });

    act(() => {
      harness.getActions().handleNextWord(); // Equipe 1 -> Equipe 2
    });
    expect(harness.getState().currentTeamIndex).toBe(1);
    expect(harness.getState().phase).toBe('pass-turn');

    act(() => {
      harness.getActions().handleNextWord(); // Fim de 1 rodada com 2 equipes
    });
    expect(harness.getState().phase).toBe('finished');

    act(() => {
      harness.getActions().handleGoToScoreboard();
    });
    expect(mockReplace).toHaveBeenCalledWith('/scoreboard');

    harness.unmount();
  });

  it('deve gerenciar confirmação de saída com handleRequestExit e handleConfirmExit (RF11)', async () => {
    const teamDs = new MemoryTeamDataSource();
    const catalogDs = new MemoryGameCatalogDataSource();
    const useCases = new PgPlayUseCases(teamDs, catalogDs, new MemoryMatchSettingsDataSource());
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

    harness.unmount();
  });

  it('deve converter DomainError em mensagem de erro legível no estado', async () => {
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

  it('deve filtrar palavras da Forca por pacotes selecionados e exibir categoryWarning ao tentar desmarcar o último (RF28)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    const initialCats = [...harness.getState().selectedCategories];
    for (let i = 0; i < initialCats.length - 1; i += 1) {
      await act(async () => {
        await harness.getActions().handleToggleCategory(initialCats[i]);
      });
    }

    expect(harness.getState().selectedCategories).toEqual(['Bíblico']);
    expect(harness.getState().currentPuzzle?.category).toBe('Bíblico');

    await act(async () => {
      await harness.getActions().handleToggleCategory('Bíblico');
    });

    expect(harness.getState().selectedCategories).toEqual(['Bíblico']);
    expect(harness.getState().categoryWarning).toContain('Mantenha pelo menos 1 pacote');

    harness.unmount();
  });

  it('deve embaralhar uniformemente os puzzles com shufflePuzzles e variar o sorteio na sessão (RF30)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );

    const samplePuzzles = await useCases.listForcaPuzzles();
    const reversedOrder = shufflePuzzles(samplePuzzles, () => 0);

    // Com randomFn() === 0 em Fisher-Yates reverso, o elemento inicial original vai para outra posição
    expect(reversedOrder).toHaveLength(samplePuzzles.length);
    expect(reversedOrder[0].word).not.toBe(samplePuzzles[0].word);

    const harnessZero = createHookHarness(useCases, () => 0);
    await harnessZero.mount();

    expect(harnessZero.getState().currentPuzzle?.word).toBe(reversedOrder[0].word);
    expect(harnessZero.getState().currentPuzzle?.word).not.toBe('COMUNHÃO');

    harnessZero.unmount();
  });

  it('deve filtrar o baralho pelo nível escolhido e salvar o parâmetro (RF29, Spec 042)', async () => {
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
    expect(state.currentPuzzle?.difficulty).toBe('dificil');
    expect(state.categoryWarning).toBeNull();
    expect((await useCases.getMatchSettings()).forca.difficulty).toBe('dificil');
    harness.unmount();
  });

  it('deve manter o nível e avisar quando a combinação fica sem palavras (RF29, Spec 042)', async () => {
    const catalogDs = new MemoryGameCatalogDataSource(undefined, [
      { id: 'f1', word: 'GATO', hint: 'Mia', category: 'Bíblico', difficulty: 'facil' },
    ]);
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      catalogDs,
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleSelectDifficulty('dificil');
    });

    const state = harness.getState();
    expect(state.difficulty).toBe('misto');
    expect(state.difficultyWarning).toBe(
      'Nenhuma palavra neste nível de dificuldade para os pacotes escolhidos.'
    );
    expect(state.currentPuzzle?.word).toBe('GATO');
    harness.unmount();
  });

  it('deve fechar catch em handleGuessLetter com inlineError e resetar fase em handleRetry (T027)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    jest
      .spyOn(useCases, 'scoreForcaWord')
      .mockRejectedValueOnce(new Error('erro inesperado'));

    const harness = createHookHarness(useCases);
    await harness.mount();

    act(() => {
      harness.getActions().handleStartMatch();
    });
    act(() => {
      harness.getActions().handleStartTurn();
    });
    finishPreGameCountdown();
    expect(harness.getState().phase).toBe('playing');

    const uniqueLetters = Array.from(
      new Set(
        harness
          .getState()
          .maskedWord.filter((l) => !l.isSpecial && l.normalized.trim().length > 0)
          .map((l) => l.normalized)
      )
    );
    for (let i = 0; i < uniqueLetters.length - 1; i += 1) {
      await act(async () => {
        await harness.getActions().handleGuessLetter(uniqueLetters[i]);
      });
    }
    await act(async () => {
      await harness.getActions().handleGuessLetter(uniqueLetters[uniqueLetters.length - 1]);
    });

    expect(harness.getState().error).toBeNull();
    expect(harness.getState().inlineError).toBe(
      'Não foi possível salvar a pontuação desta palavra. Tente novamente.'
    );

    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().phase).toBe('setup');
    expect(harness.getState().inlineError).toBeNull();
    harness.unmount();
  });
});
