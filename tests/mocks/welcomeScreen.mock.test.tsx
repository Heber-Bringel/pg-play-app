import React from 'react';
import { tokens } from '@/view/theme';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import WelcomeRoute from '@/app/index';
import WelcomeScreen from '@/view/index';
import * as welcomeVmModule from '@/viewmodel/useWelcomeViewModel';
import type {
  WelcomeActions,
  WelcomeState,
} from '@/viewmodel/useWelcomeViewModel';

const createMockActions = (): WelcomeActions => ({
  handleStartGames: jest.fn(),
  handleOpenMultiplayer: jest.fn(),
  handleOpenTeams: jest.fn(),
  handleOpenScoreboard: jest.fn(),
  handleRequestReset: jest.fn(),
  handleCancelReset: jest.fn(),
  handleResetScoreboard: jest.fn(async () => {}),
  handleDismissSplash: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleDismissActionError: jest.fn(),
});

const baseState: WelcomeState = {
  teams: [
    { id: 't1', name: 'Leões de Judá', score: 60 },
    { id: 't2', name: 'Filhos da Luz', score: 50 },
    { id: 't3', name: 'Tribo Ágape', score: 30 },
  ],
  podiumTeams: [
    { id: 't1', name: 'Leões de Judá', score: 60 },
    { id: 't2', name: 'Filhos da Luz', score: 50 },
    { id: 't3', name: 'Tribo Ágape', score: 30 },
  ],
  totalTeams: 3,
  totalPoints: 140,
  loading: false,
  error: null,
  errorVisualKind: null,
  actionError: null,
  actionErrorKind: null,
  confirmingReset: false,
  splashVisible: false,
};

describe('WelcomeScreen — Testes de Tela com Mocks de ViewModel (Issue #80)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reexporta WelcomeScreen na rota inicial src/app/index.tsx (spec 082)', () => {
    expect(WelcomeRoute).toBe(WelcomeScreen);
  });

  it('renderiza estado de carregamento (loading)', async () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    await render(<WelcomeScreen />);
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    await act(async () => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });
    expect(screen.getByText('Preparando o Painel do Encontro...')).toBeTruthy();
    jest.useRealTimers();
  });

  it('renderiza estado de erro e aciona Tentar novamente', async () => {
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          error: 'Falha ao carregar equipes.',
          errorVisualKind: 'generic',
        },
        actions,
      ]);

    await render(<WelcomeScreen />);
    expect(screen.getByText('Falha ao carregar equipes.')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(actions.handleRetry).toHaveBeenCalledTimes(1);
  });

  it('exibe actionError inline preservando o pódio quando falha ao zerar placar (#187)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          actionError: 'Não foi possível zerar o placar agora.',
          actionErrorKind: 'generic',
        },
        actions,
      ]);

    await render(<WelcomeScreen />);
    expect(screen.getByText('Não foi possível zerar o placar agora.')).toBeTruthy();
    expect(screen.getByText('Ranking do Encontro')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Fechar aviso'));
    expect(actions.handleDismissActionError).toHaveBeenCalledTimes(1);
  });

  it('renderiza estado inicial sem equipes (0 equipes) sem pílula de contagem no topo', async () => {
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          teams: [],
          podiumTeams: [],
          totalTeams: 0,
          totalPoints: 0,
        },
        actions,
      ]);

    await render(<WelcomeScreen />);
    expect(screen.queryByText('Sem equipes')).toBeNull();
    expect(screen.getByText('Monte as equipes do encontro')).toBeTruthy();
    expect(screen.getByLabelText('Alternar para tema escuro')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Cadastrar Equipes'));
    expect(actions.handleOpenTeams).toHaveBeenCalledTimes(1);
  });

  it('renderiza o pódio, toggle de tema 1 toque, CTAs principais, modal de reset e splash overlay', async () => {
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          confirmingReset: true,
          splashVisible: true,
        },
        actions,
      ]);

    const { rerender } = await render(<WelcomeScreen />);

    // Durante o splash o conteúdo espera; o fade through só roda depois (spec 040).
    expect(
      screen.getByLabelText('Abrindo PG PLAY, Minigames para Pequenos Grupos')
    ).toBeTruthy();
    expect(screen.getByTestId('fade-through-view-pending')).toBeTruthy();
    expect(screen.queryByText('Ranking do Encontro')).toBeNull();

    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([{ ...baseState, confirmingReset: true }, actions]);
    await rerender(<WelcomeScreen />);

    expect(screen.queryByText('3 equipes · 140 pts')).toBeNull();
    expect(screen.queryByLabelText('Ir para Início')).toBeNull();
    expect(screen.getByLabelText('Alternar para tema escuro')).toBeTruthy();
    expect(screen.getByText('Ranking do Encontro')).toBeTruthy();
    expect(screen.getByText('Leões de Judá')).toBeTruthy();
    expect(screen.getByText('Zerar o placar do PG?')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Iniciar Jogos'));
    await fireEvent.press(screen.getByLabelText('Sala Multiplayer (PIN)'));
    await fireEvent.press(screen.getByLabelText('Confirmar e Zerar'));

    expect(actions.handleStartGames).toHaveBeenCalledTimes(1);
    expect(actions.handleOpenMultiplayer).toHaveBeenCalledTimes(1);
    expect(actions.handleResetScoreboard).toHaveBeenCalledTimes(1);
  });

  it('exibe saudação fixa, sem depender do relógio do aparelho (spec 082, RF-04)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(welcomeVmModule, 'useWelcomeViewModel')
      .mockReturnValue([baseState, actions]);

    const dateSpy = jest.spyOn(global, 'Date');

    await render(<WelcomeScreen />);

    expect(screen.getByText('Boas-vindas ao PG!')).toBeTruthy();
    expect(screen.getByText('Tudo pronto para abrir o encontro.')).toBeTruthy();
    expect(dateSpy).not.toHaveBeenCalled();
  });

  it('mantém a saudação e esconde a navegação inferior também sem equipes (spec 082)', async () => {
    const actions = createMockActions();
    jest.spyOn(welcomeVmModule, 'useWelcomeViewModel').mockReturnValue([
      {
        ...baseState,
        teams: [],
        podiumTeams: [],
        totalTeams: 0,
        totalPoints: 0,
      },
      actions,
    ]);

    await render(<WelcomeScreen />);

    expect(screen.getByText('Boas-vindas ao PG!')).toBeTruthy();
    expect(screen.getByText('Monte as equipes do encontro')).toBeTruthy();
    expect(screen.queryByLabelText('Ir para Início')).toBeNull();
  });
});
