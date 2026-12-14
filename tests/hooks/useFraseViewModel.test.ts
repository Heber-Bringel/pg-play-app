import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import { MemoryBiblePhraseDataSource } from '@/infra/datasources/memoryBiblePhraseDataSource';
import { MemorySayingPhraseDataSource } from '@/infra/datasources/memorySayingPhraseDataSource';
import type { IPhraseDataSource } from '@/model/datasources/iPhraseDataSource';
import type { PhraseChallenge } from '@/model/entities/phraseChallenge';
import { FraseUseCases } from '@/usecase/fraseUseCases';
import { useFraseViewModel } from '@/viewmodel/useFraseViewModel';
import { PRE_GAME_GO_MS, PRE_GAME_STEP_MS } from '@/model/entities/preGameCountdown';

// Contagem "3, 2, 1, VAI!" (issue #99): a rodada só começa depois dela.
function finishPreGameCountdown() {
  act(() => {
    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
  });
}

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: jest.fn(),
  }),
}));

function renderFraseHook(useCase: FraseUseCases) {
  let latestState!: ReturnType<typeof useFraseViewModel>[0];
  let latestActions!: ReturnType<typeof useFraseViewModel>[1];

  const Host = () => {
    const [state, actions] = useFraseViewModel(useCase);
    latestState = state;
    latestActions = actions;
    return null;
  };

  let tree!: renderer.ReactTestRenderer;

  return {
    get state() {
      return latestState;
    },
    get actions() {
      return latestActions;
    },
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
  };
}

describe('useFraseViewModel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const buildUseCase = () => {
    const teamDs = new MemoryTeamDataSource([
      { id: 't1', name: 'Alfa', score: 0 },
      { id: 't2', name: 'Beta', score: 0 },
    ]);
    const phraseDs = new MemoryBiblePhraseDataSource();
    return { useCase: new FraseUseCases(phraseDs, teamDs), teamDs };
  };

  it('carrega equipes e conduz fluxo completo de setup -> handoff -> playing -> review -> finished', async () => {
    const { useCase, teamDs } = buildUseCase();
    const hook = renderFraseHook(useCase);
    await hook.mount();

    expect(hook.state.loading).toBe(false);
    expect(hook.state.phase).toBe('setup');
    expect(hook.state.teams).toHaveLength(2);
    expect(hook.state.translationId).toBe('por_onbv');

    act(() => {
      hook.actions.togglePack('Salmos e Provérbios');
      hook.actions.togglePack('Cartas de Paulo');
      hook.actions.togglePack('Antigo Testamento');
      hook.actions.selectTranslation('por_blj');
      hook.actions.selectDuration(30);
      hook.actions.selectPhrasesPerTeam(1);
    });
    expect(hook.state.translationId).toBe('por_blj');

    await act(async () => {
      await hook.actions.startMatch();
    });

    expect(hook.state.phase).toBe('handoff');
    expect(hook.state.phrases).toHaveLength(2);

    act(() => {
      hook.actions.startTurn();
    });
    finishPreGameCountdown();

    expect(hook.state.phase).toBe('playing');
    expect(hook.state.secondsRemaining).toBe(30);

    act(() => {
      hook.actions.revealHint();
    });

    expect(hook.state.usedHint).toBe(true);
    expect(hook.state.hints.length).toBeGreaterThan(0);

    const firstPhrase = hook.state.currentPhrase!;
    act(() => {
      firstPhrase.blanks.forEach((blank) => {
        hook.actions.setAnswer(blank.index, blank.answer);
      });
    });

    act(() => {
      hook.actions.submitAnswers();
    });

    expect(hook.state.phase).toBe('review');
    expect(hook.state.turnPoints).toBe(firstPhrase.blanks.length * 5);

    await act(async () => {
      await hook.actions.nextTurn();
    });

    expect(hook.state.phase).toBe('handoff');
    expect(hook.state.currentPhraseIndex).toBe(1);

    act(() => {
      hook.actions.startTurn();
    });
    finishPreGameCountdown();
    act(() => {
      hook.actions.submitAnswers();
    });
    expect(hook.state.phase).toBe('review');
    expect(hook.state.turnPoints).toBe(0);

    await act(async () => {
      await hook.actions.nextTurn();
    });

    expect(hook.state.phase).toBe('finished');
    const savedTeams = await teamDs.listTeams();
    expect(savedTeams[0].score).toBe(firstPhrase.blanks.length * 5);
    expect(savedTeams[1].score).toBe(0);

    act(() => {
      hook.actions.goToScoreboard();
    });
    expect(mockReplace).toHaveBeenCalledWith('/scoreboard');

    hook.unmount();
  });

  it('só oferece versão bíblica quando há pacote bíblico marcado (#235)', async () => {
    const hook = renderFraseHook(buildUseCase().useCase);
    await hook.mount();

    expect(hook.state.selectedPacks).toEqual([
      'Ditados Populares',
      'Salmos e Provérbios',
      'Evangelhos',
      'Cartas de Paulo',
      'Antigo Testamento',
    ]);
    expect(hook.state.hasBiblePack).toBe(true);

    act(() => {
      hook.actions.togglePack('Salmos e Provérbios');
      hook.actions.togglePack('Evangelhos');
      hook.actions.togglePack('Cartas de Paulo');
      hook.actions.togglePack('Antigo Testamento');
    });
    expect(hook.state.hasBiblePack).toBe(false);

    hook.unmount();
  });

  it('conduz uma partida só com Ditados Populares (#235)', async () => {
    const useCase = new FraseUseCases(
      new MemorySayingPhraseDataSource(),
      new MemoryTeamDataSource([
        { id: 't1', name: 'Alfa', score: 0 },
        { id: 't2', name: 'Beta', score: 0 },
      ])
    );
    const hook = renderFraseHook(useCase);
    await hook.mount();

    await act(async () => {
      await hook.actions.startMatch();
    });
    expect(hook.state.phase).toBe('handoff');
    expect(hook.state.offlineNotice).toBeNull();

    act(() => {
      hook.actions.startTurn();
    });
    finishPreGameCountdown();

    const phrase = hook.state.currentPhrase!;
    expect(phrase.pack).toBe('Ditados Populares');
    act(() => {
      phrase.blanks.forEach((blank) => {
        hook.actions.setAnswer(blank.index, blank.answer);
      });
    });
    act(() => {
      hook.actions.submitAnswers();
    });
    expect(hook.state.phase).toBe('review');
    expect(hook.state.turnPoints).toBe(phrase.blanks.length * 10);

    hook.unmount();
  });

  it('mantém o último pacote marcado e avisa, sem bloquear a partida (RF28)', async () => {
    const { useCase } = buildUseCase();
    const hook = renderFraseHook(useCase);
    await hook.mount();

    act(() => {
      hook.actions.togglePack('Ditados Populares');
      hook.actions.togglePack('Salmos e Provérbios');
      hook.actions.togglePack('Evangelhos');
      hook.actions.togglePack('Cartas de Paulo');
      hook.actions.togglePack('Antigo Testamento');
    });

    expect(hook.state.phase).toBe('setup');
    expect(hook.state.selectedPacks).toEqual(['Antigo Testamento']);
    expect(hook.state.packWarning).toContain('Mantenha pelo menos 1 pacote');

    act(() => {
      hook.actions.togglePack('Ditados Populares');
    });
    expect(hook.state.selectedPacks).toEqual([
      'Ditados Populares',
      'Antigo Testamento',
    ]);
    expect(hook.state.packWarning).toBeNull();

    act(() => {
      hook.actions.requestExit();
    });
    expect(hook.state.exitConfirmVisible).toBe(true);

    act(() => {
      hook.actions.confirmExit();
    });
    expect(mockReplace).toHaveBeenCalledWith('/hub');

    hook.unmount();
  });

  it('separa loadError ao carregar equipes e expõe offlineNotice com descarte em fallback de tradução (T029)', async () => {
    const { useCase, teamDs } = buildUseCase();
    jest.spyOn(teamDs, 'listTeams').mockRejectedValueOnce(new Error('storage failure'));

    const failHook = renderFraseHook(useCase);
    await failHook.mount();
    expect(failHook.state.teams).toEqual([]);
    expect(failHook.state.loadError).toBe(
      'Não foi possível carregar as equipes. Tente novamente.'
    );
    expect(failHook.state.error).toBeNull();

    await act(async () => {
      await failHook.actions.reloadTeams();
    });
    expect(failHook.state.loadError).toBeNull();
    expect(failHook.state.teams).toHaveLength(2);
    failHook.unmount();

    const samplePhrases: PhraseChallenge[] = [
      {
        id: 'p1',
        reference: 'João 3:16',
        pack: 'Evangelhos',
        translation: 'Bíblia Livre',
        textWithBlanks: 'Porque Deus ___ (1) o mundo.',
        fullText: 'Porque Deus amou o mundo.',
        blanks: [
          {
            index: 1,
            answer: 'amou',
            options: ['amou', 'criou', 'salvou', 'guiou'],
          },
        ],
      },
    ];
    const fallbackPhraseDs: IPhraseDataSource = {
      listPhrases: async (_packs, _translationId, onFallbackToOffline) => {
        onFallbackToOffline?.({
          requestedTranslationId: 'por_onbv',
          actualTranslationLabel: 'Bíblia Livre',
        });
        return samplePhrases;
      },
    };
    const teamDsOffline = new MemoryTeamDataSource([
      { id: 't1', name: 'Alfa', score: 0 },
      { id: 't2', name: 'Beta', score: 0 },
    ]);
    const offlineUseCase = new FraseUseCases(fallbackPhraseDs, teamDsOffline);
    const offlineHook = renderFraseHook(offlineUseCase);
    await offlineHook.mount();

    act(() => {
      offlineHook.actions.selectPhrasesPerTeam(1);
    });
    await act(async () => {
      await offlineHook.actions.startMatch();
    });

    expect(offlineHook.state.phase).toBe('handoff');
    expect(offlineHook.state.offlineNotice).toContain('Bíblia Livre');

    act(() => {
      offlineHook.actions.dismissOfflineNotice();
    });
    expect(offlineHook.state.offlineNotice).toBeNull();

    offlineHook.unmount();
  });
});
