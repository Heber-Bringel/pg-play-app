import React from 'react';
import renderer, { act } from 'react-test-renderer';
import TeamsRoute from '@/app/teams';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import TeamsScreen from '@/view/teams';
import { tokens } from '@/view/theme';
import * as teamsVmModule from '@/viewmodel/useTeamsViewModel';
import type { TeamsActions, TeamsState } from '@/viewmodel/useTeamsViewModel';

const createMockActions = (): TeamsActions => ({
  setNewTeamName: jest.fn(),
  handleAddTeam: jest.fn(async () => {}),
  handleRemoveTeam: jest.fn(async () => {}),
  handleStartRound: jest.fn(),
  handleSelectNav: jest.fn(),
  clearError: jest.fn(),
  handleRetry: jest.fn(async () => {}),
});

const baseState: TeamsState = {
  teams: [
    { id: 't1', name: 'Tribo de Judá', score: 0 },
    { id: 't2', name: 'Leões da Fé', score: 0 },
  ],
  newTeamName: '',
  errorMessage: null,
  error: null,
  errorVisualKind: null,
  loadFailed: false,
  loading: false,
  canStartRound: true,
};

describe('TeamsScreen — Testes de Tela com Mocks de ViewModel (UC01 / UC02)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve reexportar a tela corretamente na rota fina src/app/teams.tsx', () => {
    expect(TeamsRoute).toBe(TeamsScreen);
  });

  it('mantém a barra inferior no carregamento e só mostra o texto após 300 ms (#114)', () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const hasLoadingText = () =>
      tree.root
        .findAllByType('Text' as any)
        .some((t) => t.props.children === 'Carregando equipes do Pequeno Grupo...');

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

  it('deve renderizar o estado com equipes cadastradas, contador 2/6 e botão Escolher Jogo habilitado', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'Tribo de Judá')).toBe(true);
    expect(texts.some((t) => t.props.children === 'Leões da Fé')).toBe(true);
    expect(texts.some((t) => t.props.children === '2/6')).toBe(true);
    expect(texts.some((t) => t.props.children === 'Escolher Jogo')).toBe(true);
  });

  it('deve renderizar o estado vazio quando não houver equipes', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([
        { ...baseState, teams: [], canStartRound: false },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(
      texts.some((t) => t.props.children === 'Nenhuma equipe cadastrada ainda')
    ).toBe(true);
  });

  it('deve acionar handleRemoveTeam ao clicar no botão de exclusão de equipe', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const removeBtn = tree.root.findByProps({
      accessibilityLabel: 'Remover equipe Tribo de Judá',
    });

    act(() => {
      removeBtn.props.onPress();
    });

    expect(actions.handleRemoveTeam).toHaveBeenCalledWith('t1');
  });

  it('deve acionar handleStartRound ao tocar no botão Escolher Jogo', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const startBtn = tree.root.findByProps({
      accessibilityLabel: 'Escolher Jogo',
    });

    act(() => {
      startBtn.props.onPress();
    });

    expect(actions.handleStartRound).toHaveBeenCalled();
  });

  it('deve navegar pelas abas da ShortNavigationBar sem exibir botão Voltar', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const backButtons = tree.root.findAll(
      (node) => node.props?.accessibilityLabel === 'Voltar'
    );
    expect(backButtons).toHaveLength(0);

    const homeTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Início',
    });
    const scoreboardTab = tree.root.findByProps({
      accessibilityLabel: 'Ir para Placar',
    });

    act(() => {
      homeTab.props.onPress();
      scoreboardTab.props.onPress();
    });

    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(1, 'games');
    expect(actions.handleSelectNav).toHaveBeenNthCalledWith(2, 'scoreboard');
  });

  it('deve tratar o teclado com behavior padding e rolagem persistente (Issue #159)', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TeamsScreen />);
    });

    const keyboards = tree.root.findAllByType('KeyboardAvoidingView' as any);
    expect(keyboards.length).toBeGreaterThan(0);
    expect(keyboards.every((node) => node.props.behavior === 'padding')).toBe(
      true
    );

    const scrolls = tree.root.findAllByType('ScrollView' as any);
    expect(
      scrolls.some((node) => node.props.keyboardShouldPersistTaps === 'handled')
    ).toBe(true);
    expect(
      scrolls.some((node) => node.props.automaticallyAdjustKeyboardInsets === true)
    ).toBe(true);
  });

  it('deve exibir ErrorStateCard com ShortNavigationBar em loadFailed e FeedbackBanner em erro de ação (#187)', () => {
    const actions = createMockActions();
    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([
        {
          ...baseState,
          teams: [],
          loadFailed: true,
          error: 'Não foi possível carregar as equipes.',
          errorVisualKind: 'generic',
        },
        actions,
      ]);

    let errorTree!: renderer.ReactTestRenderer;
    act(() => {
      errorTree = renderer.create(<TeamsScreen />);
    });

    expect(errorTree.root.findAllByType(ErrorStateCard)).toHaveLength(1);
    expect(errorTree.root.findAllByType(ShortNavigationBar)).toHaveLength(1);

    const retryBtn = errorTree.root.findByProps({
      accessibilityLabel: 'Tentar novamente',
    });
    act(() => {
      retryBtn.props.onPress();
    });
    expect(actions.handleRetry).toHaveBeenCalledTimes(1);

    jest
      .spyOn(teamsVmModule, 'useTeamsViewModel')
      .mockReturnValue([
        {
          ...baseState,
          loadFailed: false,
          error: 'Cadastre pelo menos 2 equipes para escolher um jogo.',
          errorVisualKind: 'validation',
        },
        actions,
      ]);

    let bannerTree!: renderer.ReactTestRenderer;
    act(() => {
      bannerTree = renderer.create(<TeamsScreen />);
    });

    expect(bannerTree.root.findAllByType(FeedbackBanner)).toHaveLength(1);
    const closeBtn = bannerTree.root.findByProps({
      accessibilityLabel: 'Fechar aviso',
    });
    act(() => {
      closeBtn.props.onPress();
    });
    expect(actions.clearError).toHaveBeenCalledTimes(1);
  });
});
