import React from 'react';
import renderer, { act } from 'react-test-renderer';
import ScoreboardRoute from '@/app/scoreboard';
import { AppHeader } from '@/view/components/appHeader';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { GameCard } from '@/view/components/gameCard';
import { RankingTeamRow } from '@/view/components/rankingTeamRow';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import ScoreboardScreen from '@/view/scoreboard';
import { tokens } from '@/view/theme';
import * as scoreboardVmModule from '@/viewmodel/useScoreboardViewModel';
import type { ScoreboardActions, ScoreboardState } from '@/viewmodel/useScoreboardViewModel';

const createMockActions = (): ScoreboardActions => ({
  handleRequestReset: jest.fn(),
  handleCancelReset: jest.fn(),
  handleResetScoreboard: jest.fn(async () => {}),
  handleChooseAnotherGame: jest.fn(),
  handleSelectNav: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleDismissActionError: jest.fn(),
});

const baseState: ScoreboardState = {
  teams: [
    { id: 't1', name: 'Tribo de Judá', score: 40 },
    { id: 't2', name: 'Leões da Fé', score: 20 },
  ],
  leaderTeam: { id: 't1', name: 'Tribo de Judá', score: 40 },
  totalPoints: 60,
  loading: false,
  error: null,
  errorVisualKind: null,
  actionError: null,
  actionErrorKind: null,
  confirmingReset: false,
};

describe('ScoreboardScreen — Testes de Tela com Mocks de ViewModel (UC06)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve reexportar a tela corretamente na rota fina src/app/scoreboard.tsx', () => {
    expect(ScoreboardRoute).toBe(ScoreboardScreen);
  });

  it('mantém a barra inferior no carregamento e só mostra o texto após 300 ms (#114)', () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    const hasLoadingText = () =>
      tree.root
        .findAllByType('Text' as any)
        .some((t) => t.props.children === 'Calculando o Ranking do Encontro...');

    expect(tree.root.findAllByType(ShortNavigationBar)).toHaveLength(1);
    expect(tree.root.findByProps({ testID: 'fade-through-view-pending' })).toBeTruthy();
    expect(hasLoadingText()).toBe(false);

    act(() => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });
    expect(hasLoadingText()).toBe(true);
    expect(tree.root.findAllByType(ShortNavigationBar)).toHaveLength(1);

    jest.useRealTimers();
  });

  it('deve renderizar o estado de erro semântico e permitir tentar novamente', () => {
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([
        { ...baseState, error: 'Erro ao carregar ranking do encontro.' },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    expect(tree.root.findAllByType(AppHeader)).toHaveLength(1);
    expect(tree.root.findAllByType(ShortNavigationBar)).toHaveLength(1);
    expect(tree.root.findAllByType(ErrorStateCard)).toHaveLength(1);
    expect(tree.root.findAllByType(GameCard)).toHaveLength(0);

    const texts = tree.root.findAllByType('Text' as any);
    expect(
      texts.some((t) => t.props.children === 'Erro ao carregar ranking do encontro.')
    ).toBe(true);

    const retryBtn = tree.root.findByProps({ accessibilityLabel: 'Tentar novamente' } as any);
    act(() => {
      retryBtn.props.onPress();
    });
    expect(actions.handleRetry).toHaveBeenCalledTimes(1);
  });

  it('deve exibir actionError inline sem esconder o ranking quando falhar ao zerar placar (#187)', () => {
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([
        {
          ...baseState,
          actionError: 'Não foi possível zerar o placar agora.',
          actionErrorKind: 'generic',
        },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    expect(tree.root.findAllByType(FeedbackBanner)).toHaveLength(1);
    expect(tree.root.findAllByType(RankingTeamRow)).toHaveLength(2);

    const closeBtn = tree.root.findByProps({
      accessibilityLabel: 'Fechar aviso',
    } as any);
    act(() => {
      closeBtn.props.onPress();
    });
    expect(actions.handleDismissActionError).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar o estado vazio com AppHeader, sem botão Voltar e com navegação pela ShortNavigationBar', () => {
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([{ ...baseState, teams: [], leaderTeam: null, totalPoints: 0 }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    expect(tree.root.findAllByType(EmptyStateCard)).toHaveLength(1);
    expect(tree.root.findAllByType(GameCard)).toHaveLength(0);

    const chooseBtn = tree.root.findByProps({
      accessibilityLabel: 'Escolher Jogo',
    } as any);
    act(() => {
      chooseBtn.props.onPress();
    });
    expect(actions.handleChooseAnotherGame).toHaveBeenCalledTimes(1);

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'PG PLAY')).toBe(true);
    expect(texts.some((t) => t.props.children === 'Nenhuma Equipe no Placar')).toBe(true);

    const backButtons = tree.root.findAll(
      (node) => node.props?.accessibilityLabel === 'Voltar'
    );
    expect(backButtons).toHaveLength(0);

    const homeTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Início',
    } as any);
    const teamsTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Equipes',
    } as any);

    act(() => {
      homeTab.props.onPress();
      teamsTab.props.onPress();
    });

    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(1, 'games');
    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(2, 'teams');
  });

  it('deve renderizar o ranking completo com AppHeader, sem botão Voltar ou bônus manual, e navegar pela ShortNavigationBar (RF16, RF17)', () => {
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    expect(tree.root.findAllByType(GameCard)).toHaveLength(0);
    const rankingRows = tree.root.findAllByType(RankingTeamRow);
    expect(rankingRows).toHaveLength(2);
    expect(rankingRows[0].props.isLeader).toBe(true);
    expect(rankingRows[1].props.isLeader).toBe(false);

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'PG PLAY')).toBe(true);
    expect(texts.some((t) => t.props.children === 'Equipe participante')).toBe(false);

    const bonusButtons = tree.root.findAll(
      (node) =>
        typeof node.props?.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Bônus')
    );
    expect(bonusButtons).toHaveLength(0);

    const backButtons = tree.root.findAll(
      (node) => node.props?.accessibilityLabel === 'Voltar'
    );
    expect(backButtons).toHaveLength(0);

    const chooseBtn = tree.root.findByProps({
      accessibilityLabel: 'Escolher Outro Jogo',
    } as any);
    const resetBtn = tree.root.findByProps({
      accessibilityLabel: 'Zerar Placar do PG',
    } as any);

    act(() => {
      chooseBtn.props.onPress();
      resetBtn.props.onPress();
    });

    expect(actions.handleChooseAnotherGame).toHaveBeenCalledTimes(1);
    expect(actions.handleRequestReset).toHaveBeenCalledTimes(1);
    expect(actions.handleResetScoreboard).not.toHaveBeenCalled();

    const homeTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Início',
    } as any);
    const teamsTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Equipes',
    } as any);

    act(() => {
      homeTab.props.onPress();
      teamsTab.props.onPress();
    });

    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(1, 'games');
    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(2, 'teams');
  });

  it('deve pedir confirmação antes de zerar o placar e permitir cancelar (RF17)', () => {
    const actions = createMockActions();
    jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([{ ...baseState, confirmingReset: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    const cancelBtn = tree.root.findByProps({ accessibilityLabel: 'Cancelar' } as any);
    const confirmBtn = tree.root.findByProps({
      accessibilityLabel: 'Confirmar e Zerar',
    } as any);

    act(() => {
      cancelBtn.props.onPress();
      confirmBtn.props.onPress();
    });

    expect(actions.handleCancelReset).toHaveBeenCalledTimes(1);
    expect(actions.handleResetScoreboard).toHaveBeenCalledTimes(1);
  });

  it('deve exibir resumo do encontro e desabilitar Zerar Placar quando pontuação total for zero', () => {
    const actions = createMockActions();
    jest.spyOn(scoreboardVmModule, 'useScoreboardViewModel').mockReturnValue([
      {
        ...baseState,
        teams: [
          { id: 't1', name: 'Tribo de Judá', score: 0 },
          { id: 't2', name: 'Leões da Fé', score: 0 },
        ],
        leaderTeam: null,
        totalPoints: 0,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === '2 equipes · 0 pts no encontro')).toBe(true);
    expect(
      texts.some((t) => t.props.children === 'Jogue uma dinâmica para começar a pontuar')
    ).toBe(true);

    const resetBtn = tree.root.findByProps({
      accessibilityLabel: 'Zerar Placar do PG',
    } as any);
    expect(resetBtn.props.disabled).toBe(true);
  });

  it('deve exibir até 6 equipes em linhas compactas RankingTeamRow sem usar GameCard (#140)', () => {
    const actions = createMockActions();
    const sixTeams = [
      { id: 't1', name: 'Equipe 1', score: 120 },
      { id: 't2', name: 'Equipe 2', score: 100 },
      { id: 't3', name: 'Equipe 3', score: 80 },
      { id: 't4', name: 'Equipe 4', score: 60 },
      { id: 't5', name: 'Equipe 5', score: 40 },
      { id: 't6', name: 'Equipe 6', score: 20 },
    ];
    jest.spyOn(scoreboardVmModule, 'useScoreboardViewModel').mockReturnValue([
      {
        ...baseState,
        teams: sixTeams,
        leaderTeam: sixTeams[0],
        totalPoints: 420,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ScoreboardScreen />);
    });

    expect(tree.root.findAllByType(GameCard)).toHaveLength(0);
    expect(tree.root.findAllByType(RankingTeamRow)).toHaveLength(6);
  });

  it('resumo não repete o líder da lista e mantém o aviso de empate (#248)', () => {
    const actions = createMockActions();
    const spy = jest
      .spyOn(scoreboardVmModule, 'useScoreboardViewModel')
      .mockReturnValue([baseState, actions]);

    let leaderTree!: renderer.ReactTestRenderer;
    act(() => {
      leaderTree = renderer.create(<ScoreboardScreen />);
    });
    const leaderTexts = leaderTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(leaderTexts).toContain('2 equipes · 60 pts no encontro');
    expect(leaderTexts.some((text) => text.startsWith('Líder'))).toBe(false);
    expect(leaderTexts).not.toContain('Empate na liderança');

    spy.mockReturnValue([
      {
        ...baseState,
        teams: [
          { id: 't1', name: 'Tribo de Judá', score: 30 },
          { id: 't2', name: 'Leões da Fé', score: 30 },
        ],
        leaderTeam: null,
      },
      actions,
    ]);
    let tieTree!: renderer.ReactTestRenderer;
    act(() => {
      tieTree = renderer.create(<ScoreboardScreen />);
    });
    const tieTexts = tieTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(tieTexts).toContain('Empate na liderança');
  });
});
