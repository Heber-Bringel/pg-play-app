import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import { ValidationError } from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import {
  useScoreboardViewModel,
  type ScoreboardActions,
  type ScoreboardState,
} from '@/viewmodel/useScoreboardViewModel';
import { mockBack, mockPush, mockReplace } from '../__mocks__/expo-router';
import { MemoryMatchSettingsDataSource } from '@/infra/datasources/memoryMatchSettingsDataSource';

function createHookHarness(useCases: IPgPlayUseCases) {
  let latestState!: ScoreboardState;
  let latestActions!: ScoreboardActions;

  const Host = () => {
    const [state, actions] = useScoreboardViewModel(useCases);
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

describe('useScoreboardViewModel — Hook do Placar e Ranking Geral do PG (UC06)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockBack.mockClear();
    mockReplace.mockClear();
  });

  it('deve carregar o ranking ordenado, identificar a equipe líder e somar o total de pontos (RF16)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource([
        { id: 'team-1', name: 'Tribo de Judá', score: 20 },
        { id: 'team-2', name: 'Leões da Fé', score: 40 },
      ]),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    const state = harness.getState();
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.leaderTeam?.name).toBe('Leões da Fé');
    expect(state.totalPoints).toBe(60);
    expect(state.teams.map((t) => t.id)).toEqual(['team-2', 'team-1']);

    harness.unmount();
  });

  it('deve zerar placar, recarregar e navegar para escolher outro jogo (RF16, RF17)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource([
        { id: 'team-1', name: 'Tribo de Judá', score: 20 },
        { id: 'team-2', name: 'Leões da Fé', score: 25 },
      ]),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    await act(async () => {
      await harness.getActions().handleResetScoreboard();
    });
    expect(harness.getState().totalPoints).toBe(0);
    expect(harness.getState().teams.every((t) => t.score === 0)).toBe(true);

    await act(async () => {
      await harness.getActions().handleRetry();
    });
    expect(harness.getState().loading).toBe(false);

    act(() => {
      harness.getActions().handleChooseAnotherGame();
    });
    expect(mockReplace).toHaveBeenCalledWith('/hub');
    expect(mockBack).not.toHaveBeenCalled();
    expect('handleBack' in harness.getActions()).toBe(false);

    mockReplace.mockClear();
    act(() => {
      harness.getActions().handleSelectNav('games');
      harness.getActions().handleSelectNav('teams');
      harness.getActions().handleSelectNav('scoreboard');
    });
    expect(mockReplace).toHaveBeenNthCalledWith(1, '/hub');
    expect(mockReplace).toHaveBeenNthCalledWith(2, '/teams');
    expect(mockReplace).toHaveBeenCalledTimes(2);
    expect(mockBack).not.toHaveBeenCalled();

    harness.unmount();
  });

  it('deve converter DomainError em mensagem de erro legível na ViewModel', async () => {
    const failingUseCases: IPgPlayUseCases = {
      listMinigames: async () => [],
      listContentPacks: async () => [],
      listTeams: async () => [],
      addTeam: async () => {
        throw new ValidationError('Falha ao adicionar equipe.');
      },
      removeTeam: async () => {
        throw new ValidationError('Falha ao remover equipe.');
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
      getScoreboard: async () => {
        throw new ValidationError('Falha ao consultar o placar.');
      },
      resetScoreboard: async () => {
        throw new ValidationError('Falha ao zerar placar.');
      },
      getMatchSettings: async () => ({
        mimica: { durationSeconds: 60, totalRounds: 3 },
        quiz: { durationSeconds: 20, questionCount: 5, difficulty: 'misto' },
        forca: { maxAttempts: 5, totalRounds: 3, difficulty: 'misto' },
        desenho: { durationSeconds: 90, totalRounds: 3 },
      }),
      updateMimicaSettings: async () => {
        throw new ValidationError('Falha ao salvar parâmetros.');
      },
      updateQuizSettings: async () => {
        throw new ValidationError('Falha ao salvar parâmetros.');
      },
      updateForcaSettings: async () => {
        throw new ValidationError('Falha ao salvar parâmetros.');
      },
      updateDesenhoSettings: async () => {
        throw new ValidationError('Falha ao salvar parâmetros.');
      },
      planQuizMatch: () => ({ totalQuestions: 0, questionsPerTeam: 0, limitedByBank: false }),
      listAvailableQuizQuestionCounts: () => [5],
    };

    const harness = createHookHarness(failingUseCases);
    await harness.mount();
    expect(harness.getState().error).toBe('Falha ao consultar o placar.');

    await act(async () => {
      await harness.getActions().handleResetScoreboard();
    });
    expect(harness.getState().actionError).toBe('Falha ao zerar placar.');
    expect(harness.getState().actionErrorKind).toBe('validation');

    act(() => {
      harness.getActions().handleDismissActionError();
    });
    expect(harness.getState().actionError).toBeNull();

    harness.unmount();
  });

  it('deve exigir confirmação antes de zerar e não apontar líder em empate ou placar zerado (RF17)', async () => {
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource([
        { id: 'team-1', name: 'Tribo de Judá', score: 20 },
        { id: 'team-2', name: 'Leões da Fé', score: 20 },
      ]),
      new MemoryGameCatalogDataSource(),
      new MemoryMatchSettingsDataSource()
    );
    const harness = createHookHarness(useCases);
    await harness.mount();

    expect(harness.getState().leaderTeam).toBeNull();
    expect(harness.getState().confirmingReset).toBe(false);

    act(() => {
      harness.getActions().handleRequestReset();
    });
    expect(harness.getState().confirmingReset).toBe(true);

    act(() => {
      harness.getActions().handleCancelReset();
    });
    expect(harness.getState().confirmingReset).toBe(false);
    expect(harness.getState().totalPoints).toBe(40);

    act(() => {
      harness.getActions().handleRequestReset();
    });
    await act(async () => {
      await harness.getActions().handleResetScoreboard();
    });
    expect(harness.getState().confirmingReset).toBe(false);
    expect(harness.getState().totalPoints).toBe(0);
    expect(harness.getState().leaderTeam).toBeNull();

    harness.unmount();
  });
});
