import React from 'react';
import { StyleSheet } from 'react-native';
import { tokens } from '@/view/theme';
import { act, fireEvent, render } from '@testing-library/react-native';
import DesenhoRoute from '@/app/desenho';
import type { DesenhoRoom } from '@/model/entities/multiplayerSession';
import { DesenhoScreen } from '@/view/desenho';
import type { DesenhoActions, DesenhoState } from '@/viewmodel/useDesenhoViewModel';

const mockUseDesenhoViewModel = jest.fn();

jest.mock('@/viewmodel/useDesenhoViewModel', () => ({
  ALL_DESENHO_CATEGORIES: [
    'Bíblico',
    'Animais',
    'Objetos',
    'Comidas',
    'Lugares e Natureza',
    'Transportes',
    'Profissões',
    'Esportes',
    'Ações',
    'Instrumentos Musicais',
  ],
  useDesenhoViewModel: () => mockUseDesenhoViewModel(),
}));

const createMockActions = (): DesenhoActions => ({
  handleSetReduceMotion: jest.fn(),
  handleCreateRoom: jest.fn().mockResolvedValue(true),
  handleJoinRoom: jest.fn().mockResolvedValue(true),
  handleJoinDemoRoom: jest.fn().mockResolvedValue(true),
  handleOpenLobbySettings: jest.fn(),
  handleCloseLobbySettings: jest.fn(),
  handleCopyPin: jest.fn(),
  handleSelectDuration: jest.fn().mockResolvedValue(undefined),
  handleSelectRounds: jest.fn().mockResolvedValue(undefined),
  handleToggleCategory: jest.fn().mockResolvedValue(undefined),
  handleStartMatch: jest.fn().mockResolvedValue(undefined),
  handleSelectTool: jest.fn(),
  handleSelectFillMode: jest.fn(),
  handleSelectColor: jest.fn(),
  handleSelectWidth: jest.fn(),
  handleCompleteElement: jest.fn().mockResolvedValue(undefined),
  handleUndoElement: jest.fn().mockResolvedValue(undefined),
  handleRedoElement: jest.fn().mockResolvedValue(undefined),
  handleClearCanvas: jest.fn().mockResolvedValue(undefined),
  handlePeekWord: jest.fn(),
  handleChangeGuessDraft: jest.fn(),
  handleSubmitGuess: jest.fn().mockResolvedValue(undefined),
  handleNudgeDrawer: jest.fn().mockResolvedValue(undefined),
  handleTick: jest.fn(),
  handleFinishTurn: jest.fn().mockResolvedValue(undefined),
  handleAdvanceTurn: jest.fn().mockResolvedValue(undefined),
  handleRestartLobby: jest.fn().mockResolvedValue(undefined),
  handleRequestExit: jest.fn(),
  handleCancelExit: jest.fn(),
  handleConfirmExit: jest.fn().mockResolvedValue(undefined),
  handleReturnToEntry: jest.fn(),
  handleReconnect: jest.fn(),
  handleRetry: jest.fn().mockResolvedValue(undefined),
  handleCancelRequest: jest.fn(),
  handleDismissError: jest.fn(),
  handleDismissHostTransferNotice: jest.fn(),
});

const createMockRoom = (overrides: Partial<DesenhoRoom> = {}): DesenhoRoom => ({
  id: 'room-1',
  code: 'DR2026',
  gameType: 'desenho',
  hostId: 'p1',
  phase: 'lobby',
  version: 1,
  phaseEndsAt: null,
  config: {
    turnDurationSeconds: 90,
    totalRounds: 2,
    categories: ['Bíblico', 'Animais', 'Objetos', 'Comidas', 'Lugares e Natureza'],
  },
  currentRound: 1,
  drawerOrder: ['p1', 'p2'],
  currentDrawerIndex: 0,
  currentDrawerId: 'p1',
  currentCardCategory: 'Bíblico',
  currentSecretWord: 'Arca de Noé',
  usedCardIds: ['desenho-1'],
  elements: [],
  guesses: [],
  players: [
    {
      id: 'p1',
      nickname: 'Roger',
      isHost: true,
      score: 15,
      drawingScore: 15,
      firstGuessCount: 0,
      hasGuessedCurrentTurn: false,
    },
    {
      id: 'p2',
      nickname: 'Ana',
      isHost: false,
      score: 20,
      drawingScore: 0,
      firstGuessCount: 1,
      hasGuessedCurrentTurn: false,
    },
  ],
  ...overrides,
});

const createMockState = (overrides: Partial<DesenhoState> = {}): DesenhoState => ({
  room: null,
  currentPlayerId: 'p1',
  currentPlayer: null,
  currentDrawer: null,
  isCurrentPlayerHost: true,
  hostNickname: 'Líder do PG',
  nextHostNickname: 'Ana',
  moderatorLabel: 'Líder do PG (Moderador)',
  hostTransferNotice: null,
  exitConfirmDescription:
    'Ao sair, a moderação da sala será transferida automaticamente para Ana.',
  isCurrentPlayerDrawer: true,
  isRealtimeEnabled: false,
  savedNickname: '',
  savedRoomCode: '',
  reduceMotion: false,
  secondsRemaining: 90,
  isTurnTimeExpired: false,
  isGuessClosed: false,
  themeBannerSecondsLeft: 0,
  isThemeBannerVisible: false,
  isPeekingTheme: false,
  isCanvasExpanded: false,
  hasDrawerStarted: false,
  isDrawerInactiveWarning: false,
  isNudgeOnCooldown: false,
  nudgeNotice: null,
  selectedTool: 'freehand',
  selectedFillMode: 'stroke',
  selectedColor: 'ink',
  selectedWidth: 'thin',
  canRedo: false,
  guessDraft: '',
  guessFeedback: null,
  guessFeedbackTone: null,
  rankedPlayers: [],
  awards: { generalChampion: null, bestArtist: null, eagleEye: null },
  confirmingExit: false,
  isLobbySettingsOpen: false,
  pinCopied: false,
  pendingAction: null,
  loading: false,
  isLoadingVisible: false,
  isSlow: false,
  isActionSlow: false,
  canRetry: false,
  error: null,
  errorVisualKind: null,
  errorFieldTarget: null,
  connectionStatus: 'connected',
  roomClosedMessage: null,
  isRoomClosed: false,
  categoryWarning: null,
  ...overrides,
});

describe('DesenhoScreen — Testes de Tela com Mock (UC12 Multiplayer)', () => {
  beforeEach(() => {
    mockUseDesenhoViewModel.mockReset();
  });

  it('deve reexportar DesenhoScreen pela rota fina src/app/desenho.tsx', () => {
    expect(DesenhoRoute).toBe(DesenhoScreen);
  });

  it('deve renderizar estado loading e tela inicial de entrada na sala', async () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({ loading: true, room: createMockRoom() }),
      actions,
    ]);
    const loadingScreen = await render(<DesenhoScreen />);
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    await act(async () => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });
    expect(
      loadingScreen.getByText('Preparando a Sala de Desenho Relâmpago...')
    ).toBeTruthy();
    jest.useRealTimers();

    mockUseDesenhoViewModel.mockReturnValue([createMockState(), actions]);
    const entryScreen = await render(<DesenhoScreen />);
    expect(entryScreen.getByText('Identificação na Sala')).toBeTruthy();
    expect(entryScreen.getByText('Criar Sala (Moderador)')).toBeTruthy();
    await fireEvent.press(
      entryScreen.getByText('Jogar Partida de Exemplo')
    );
    expect(actions.handleJoinDemoRoom).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar a Sala de Espera do Moderador no padrão da Adedonha, abrir Configurações e iniciar a partida', async () => {
    const actions = createMockActions();
    const room = createMockRoom({ phase: 'lobby' });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayer: room.players[0],
        isCurrentPlayerHost: true,
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    expect(screen.getByText('Sala de Espera')).toBeTruthy();
    expect(screen.getByText('DR2026')).toBeTruthy();
    expect(screen.getByText('Roger (Você)')).toBeTruthy();
    await fireEvent.press(screen.getByText('Começar Partida!'));
    expect(actions.handleStartMatch).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      screen.getByLabelText('Configurar regras da partida')
    );
    expect(actions.handleOpenLobbySettings).toHaveBeenCalledTimes(1);

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayer: room.players[0],
        isCurrentPlayerHost: true,
        isLobbySettingsOpen: true,
      }),
      actions,
    ]);
    const settingsScreen = await render(<DesenhoScreen />);
    expect(settingsScreen.getByText('Configurações')).toBeTruthy();
    expect(settingsScreen.getByText('Transportes')).toBeTruthy();
    expect(settingsScreen.getByText('Instrumentos Musicais')).toBeTruthy();
    await fireEvent.press(settingsScreen.getByText('Voltar à Sala'));
    expect(actions.handleCloseLobbySettings).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar visão do Desenhista com tema 5s, depois canvas expandido e botão Espiar palavra', async () => {
    const actions = createMockActions();
    const room = createMockRoom({ phase: 'drawing' });

    // Nos 5s iniciais: tema visível
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayer: room.players[0],
        currentDrawer: room.players[0],
        isCurrentPlayerDrawer: true,
        isThemeBannerVisible: true,
        isPeekingTheme: false,
        themeBannerSecondsLeft: 4,
        isCanvasExpanded: false,
      }),
      actions,
    ]);
    const initialScreen = await render(<DesenhoScreen />);
    expect(initialScreen.getByTestId('desenho-initial-theme-card')).toBeTruthy();
    expect(initialScreen.getByText('Arca de Noé')).toBeTruthy();
    expect(initialScreen.getByText('Some em 4s')).toBeTruthy();

    // Após 5s: tema some, canvas expandido e botão Espiar palavra disponível
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayer: room.players[0],
        currentDrawer: room.players[0],
        isCurrentPlayerDrawer: true,
        isThemeBannerVisible: false,
        isCanvasExpanded: true,
        canRedo: true,
      }),
      actions,
    ]);
    const expandedScreen = await render(<DesenhoScreen />);
    expect(expandedScreen.queryByTestId('desenho-initial-theme-card')).toBeNull();
    await fireEvent.press(expandedScreen.getByLabelText('Refazer'));
    expect(actions.handleRedoElement).toHaveBeenCalledTimes(1);
    await fireEvent.press(expandedScreen.getByText('Espiar palavra'));
    expect(actions.handlePeekWord).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar visão do Adivinhador sem palavra secreta e com envio de palpite', async () => {
    const actions = createMockActions();
    const room = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
      guesses: [
        {
          id: 'g-1',
          playerId: 'p2',
          playerNickname: 'Ana',
          text: 'barco',
          isCorrect: false,
          isClose: false,
          pointsAwarded: 0,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayerId: 'p2',
        currentPlayer: room.players[1],
        currentDrawer: room.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        isCanvasExpanded: true,
        guessDraft: 'Arca de Noé',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    expect(screen.getByText('Desenhando agora: Roger')).toBeTruthy();
    expect(screen.queryByLabelText('Forma Triângulo')).toBeNull();
    await fireEvent.press(screen.getByText('Enviar Palpite'));
    expect(actions.handleSubmitGuess).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar turn_summary e pódio finished com destaques', async () => {
    const actions = createMockActions();
    const summaryRoom = createMockRoom({ phase: 'turn_summary' });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: summaryRoom,
        currentDrawer: summaryRoom.players[0],
        rankedPlayers: [summaryRoom.players[1], summaryRoom.players[0]],
      }),
      actions,
    ]);

    const summaryScreen = await render(<DesenhoScreen />);
    expect(summaryScreen.getByText(/A palavra era: Arca de Noé/)).toBeTruthy();
    await fireEvent.press(summaryScreen.getByText('Próximo Desenhista'));
    expect(actions.handleAdvanceTurn).toHaveBeenCalledTimes(1);

    const finishedRoom = createMockRoom({ phase: 'finished' });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: finishedRoom,
        rankedPlayers: [finishedRoom.players[1], finishedRoom.players[0]],
        awards: {
          generalChampion: finishedRoom.players[1],
          bestArtist: finishedRoom.players[0],
          eagleEye: finishedRoom.players[1],
        },
      }),
      actions,
    ]);

    const finishedScreen = await render(<DesenhoScreen />);
    expect(finishedScreen.getByText('Pódio Final — Desenho Relâmpago')).toBeTruthy();
    expect(finishedScreen.getByText('Campeão: Ana')).toBeTruthy();
    expect(finishedScreen.getByText('Melhor Artista: Roger (Você)')).toBeTruthy();
  });

  it('deve travar e liberar o ScrollView durante desenho e redimensionamento pela alça inferior (Issue #124)', async () => {
    const actions = createMockActions();
    const room = createMockRoom({ phase: 'drawing' });

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room,
        currentPlayer: room.players[0],
        currentDrawer: room.players[0],
        isCurrentPlayerDrawer: true,
        isCanvasExpanded: true,
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    expect(screen.getByTestId('desenho-scroll-view').props.scrollEnabled).toBe(
      true
    );

    // Trava durante desenho na folha
    const paper = screen.getByTestId('drawing-canvas-paper');
    await act(async () => {
      paper.props.onResponderGrant({ nativeEvent: { locationX: 10, locationY: 10 } });
    });
    expect(screen.getByTestId('desenho-scroll-view').props.scrollEnabled).toBe(
      false
    );
    await act(async () => {
      paper.props.onResponderRelease();
    });
    expect(screen.getByTestId('desenho-scroll-view').props.scrollEnabled).toBe(
      true
    );

    // Trava durante redimensionamento pela alça inferior
    const handle = screen.getByTestId('drawing-canvas-resize-handle');
    await act(async () => {
      handle.props.onResponderGrant({ nativeEvent: {} });
    });
    expect(screen.getByTestId('desenho-scroll-view').props.scrollEnabled).toBe(
      false
    );
    await act(async () => {
      handle.props.onResponderRelease();
    });
    expect(screen.getByTestId('desenho-scroll-view').props.scrollEnabled).toBe(
      true
    );
  });

  it('deve renderizar DesenhoGuessFeed sem truncamento para Adivinhador (com KeyboardAvoidingView) e para Desenhista sem campo de envio (Issue #125)', async () => {
    const actions = createMockActions();
    const manyGuesses = Array.from({ length: 8 }, (_, index) => ({
      id: `g-${index + 1}`,
      playerId: index % 2 === 0 ? 'p2' : 'p3',
      playerNickname: index % 2 === 0 ? 'Ana' : 'Lucas',
      text: `tentativa-${index + 1}`,
      isCorrect: false,
      isClose: false,
      pointsAwarded: 0,
      createdAt: new Date().toISOString(),
    }));

    // Visão do Adivinhador: feed completo dentro de KeyboardAvoidingView + campo de envio
    const guesserRoom = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
      guesses: manyGuesses,
    });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: guesserRoom,
        currentPlayerId: 'p2',
        currentPlayer: guesserRoom.players[1],
        currentDrawer: guesserRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
      }),
      actions,
    ]);

    const guesserScreen = await render(<DesenhoScreen />);
    expect(guesserScreen.getByTestId('desenho-keyboard-avoiding')).toBeTruthy();
    expect(guesserScreen.getByTestId('desenho-guess-feed')).toBeTruthy();
    expect(guesserScreen.getByText('tentativa-1')).toBeTruthy();
    expect(guesserScreen.getByText('tentativa-8')).toBeTruthy();
    expect(guesserScreen.getByText('Enviar Palpite')).toBeTruthy();

    // Visão do Desenhista: feed presente (estado vazio) e sem formulário de envio
    const drawerRoom = createMockRoom({
      phase: 'drawing',
      guesses: [],
    });
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: drawerRoom,
        currentPlayerId: 'p1',
        currentPlayer: drawerRoom.players[0],
        currentDrawer: drawerRoom.players[0],
        isCurrentPlayerDrawer: true,
      }),
      actions,
    ]);

    const drawerScreen = await render(<DesenhoScreen />);
    expect(drawerScreen.getByTestId('desenho-guess-feed')).toBeTruthy();
    expect(
      drawerScreen.getByText('Nenhum palpite ainda. Seja o primeiro!')
    ).toBeTruthy();
    expect(drawerScreen.queryByText('Enviar Palpite')).toBeNull();
  });

  it('deve exibir banner warning "É quase isso!" com tokens semânticos, manter envio liberado e mascarar feed sem spoiler (Issue #126)', async () => {
    const actions = createMockActions();
    const guesserRoom = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
      guesses: [
        {
          id: 'g-close-1',
          playerId: 'p3',
          playerNickname: 'Lucas',
          text: 'Quase lá!',
          isCorrect: false,
          isClose: true,
          pointsAwarded: 0,
          createdAt: new Date().toISOString(),
        },
      ],
    });

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: guesserRoom,
        currentPlayerId: 'p2',
        currentPlayer: guesserRoom.players[1],
        currentDrawer: guesserRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        guessFeedback: 'É quase isso! Você está muito perto.',
        guessFeedbackTone: 'warning',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);

    const banner = screen.getByTestId('desenho-guess-feedback-banner');
    expect(banner.props.accessibilityLiveRegion).toBe('polite');
    const flatBannerStyle = StyleSheet.flatten(banner.props.style);
    expect(flatBannerStyle.backgroundColor).toBe(
      tokens.component.banner.warning.bg
    );
    expect(flatBannerStyle.borderColor).toBe(
      tokens.component.banner.warning.border
    );
    expect(
      screen.getByText('É quase isso! Você está muito perto.')
    ).toBeTruthy();

    // Feed público mostra marcador de proximidade sem expor a palavra
    expect(screen.getByText('🔥 Lucas está quase lá!')).toBeTruthy();
    expect(screen.queryByText('Arca de Noé')).toBeNull();

    // Formulário continua liberado para nova tentativa no dock acima do teclado
    expect(screen.getByTestId('desenho-guess-dock')).toBeTruthy();
    expect(screen.getByText('Enviar Palpite')).toBeTruthy();
  });

  it.each([
    ['info', 'Não é isso. Tente outro palpite!', 'close-circle-outline', 'info'],
    ['warning', 'É quase isso! Você está muito perto.', 'fire', 'warning'],
    ['success', 'Acertou! +20 pts', 'check-circle', 'success'],
  ] as const)(
    'deve diferenciar o retorno do palpite (%s) por texto, ícone e cor, nunca só por cor (Issue #200)',
    async (tone, message, iconName, bannerKind) => {
      const guesserRoom = createMockRoom({ phase: 'drawing', currentSecretWord: null });
      mockUseDesenhoViewModel.mockReturnValue([
        createMockState({
          room: guesserRoom,
          currentPlayerId: 'p2',
          currentPlayer: guesserRoom.players[1],
          currentDrawer: guesserRoom.players[0],
          isCurrentPlayerHost: false,
          isCurrentPlayerDrawer: false,
          guessFeedback: message,
          guessFeedbackTone: tone,
        }),
        createMockActions(),
      ]);

      const screen = await render(<DesenhoScreen />);

      const banner = screen.getByTestId('desenho-guess-feedback-banner');
      expect(StyleSheet.flatten(banner.props.style).backgroundColor).toBe(
        tokens.component.banner[bannerKind].bg
      );
      expect(screen.getByText(message)).toBeTruthy();
      const iconWrapper = screen.getByTestId('desenho-guess-feedback-banner-icon');
      const [iconElement] = React.Children.toArray(iconWrapper.props.children) as React.ReactElement<{ name: string }>[];
      expect(iconElement.props.name).toBe(iconName);
    }
  );

  it('deve enviar palpite via onSubmitEditing no dock e exibir feedback imediato de pendingAction (Issue #154)', async () => {
    const actions = createMockActions();
    const guesserRoom = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
    });

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: guesserRoom,
        currentPlayerId: 'p2',
        currentPlayer: guesserRoom.players[1],
        currentDrawer: guesserRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        guessDraft: 'Arca de Noé',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    const input = screen.getByLabelText('Qual é o desenho?');
    await fireEvent(input, 'submitEditing');
    expect(actions.handleSubmitGuess).toHaveBeenCalledTimes(1);

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: guesserRoom,
        currentPlayerId: 'p2',
        currentPlayer: guesserRoom.players[1],
        currentDrawer: guesserRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        pendingAction: 'submitting_guess',
      }),
      actions,
    ]);
    const submittingScreen = await render(<DesenhoScreen />);
    expect(submittingScreen.getByText('Enviando...')).toBeTruthy();

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({ phase: 'lobby' }),
        pendingAction: 'starting_match',
      }),
      actions,
    ]);
    const startingScreen = await render(<DesenhoScreen />);
    expect(startingScreen.getByText('Iniciando...')).toBeTruthy();

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({ phase: 'turn_summary' }),
        pendingAction: 'advancing_turn',
      }),
      actions,
    ]);
    const advancingScreen = await render(<DesenhoScreen />);
    expect(advancingScreen.getByText('Carregando...')).toBeTruthy();
  });

  it('deve tratar o teclado com behavior padding e rolagem persistente (Issue #159)', async () => {
    const actions = createMockActions();
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({ room: createMockRoom({ phase: 'lobby' }) }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    const keyboard = screen.getByTestId('desenho-keyboard-avoiding');
    expect(keyboard.props.behavior).toBe('padding');

    const scroll = screen.getByTestId('desenho-scroll-view');
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
  });

  it('deve exibir destaque do desenhista, banner de cutucada aos 15s para adivinhadores e StatusBannerCard de inatividade no turn_summary (Issue #190 / Spec 071)', async () => {
    const actions = createMockActions();
    const drawingRoom = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
      hasDrawerStarted: false,
    });

    // 1. Adivinhador aos 15s vê banner de inatividade com botão "Cutucar desenhista"
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: drawingRoom,
        currentPlayerId: 'p2',
        currentPlayer: drawingRoom.players[1],
        currentDrawer: drawingRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        hasDrawerStarted: false,
        isDrawerInactiveWarning: true,
      }),
      actions,
    ]);
    const guesserScreen = await render(<DesenhoScreen />);
    expect(guesserScreen.getByTestId('desenho-inactivity-banner')).toBeTruthy();
    await fireEvent.press(guesserScreen.getByText('Cutucar desenhista'));
    expect(actions.handleNudgeDrawer).toHaveBeenCalledTimes(1);

    // 2. Desenhista após 5s sem traço vê tag "Sua vez!" e lembrete persistente
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({ phase: 'drawing', hasDrawerStarted: false }),
        currentPlayer: drawingRoom.players[0],
        currentDrawer: drawingRoom.players[0],
        isCurrentPlayerDrawer: true,
        isThemeBannerVisible: false,
        hasDrawerStarted: false,
      }),
      actions,
    ]);
    const drawerScreen = await render(<DesenhoScreen />);
    expect(drawerScreen.getByText('Sua vez!')).toBeTruthy();
    expect(
      drawerScreen.getByTestId('desenho-drawer-reminder-banner')
    ).toBeTruthy();

    // 3. Resumo de turno pulado por inatividade exibe aviso claro
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({
          phase: 'turn_summary',
          lastTurnEndReason: 'drawer_inactive',
        }),
        currentDrawer: drawingRoom.players[0],
        rankedPlayers: [drawingRoom.players[1], drawingRoom.players[0]],
      }),
      actions,
    ]);
    const summaryScreen = await render(<DesenhoScreen />);
    expect(summaryScreen.getByText(/Turno pulado — Roger/)).toBeTruthy();
    expect(summaryScreen.getByText(/pulado por inatividade/)).toBeTruthy();
    expect(summaryScreen.getByText('Inatividade')).toBeTruthy();
  });

  it('deve exibir redação unificada no ConfirmModal de saída da sala (Issue #202 / Spec 075)', async () => {
    const actions = createMockActions();
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({ phase: 'lobby' }),
        confirmingExit: true,
        exitConfirmDescription: '',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    expect(screen.getByText('Deseja sair da sala?')).toBeTruthy();
    expect(
      screen.getByText('A partida continua para os demais jogadores da sala.')
    ).toBeTruthy();
    expect(screen.getByText('Continuar Jogando')).toBeTruthy();
    expect(screen.getByText('Confirmar Saída')).toBeTruthy();
  });

  it('deve exibir banner de transferência de moderação e modal de saída nomeando o próximo moderador (#203)', async () => {
    const actions = createMockActions();
    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: createMockRoom({
          hostId: 'p2',
          players: [
            {
              id: 'p2',
              nickname: 'Carla',
              isHost: true,
              score: 0,
              drawingScore: 0,
              firstGuessCount: 0,
              hasGuessedCurrentTurn: false,
            },
            {
              id: 'p3',
              nickname: 'Lucas',
              isHost: false,
              score: 0,
              drawingScore: 0,
              firstGuessCount: 0,
              hasGuessedCurrentTurn: false,
            },
          ],
        }),
        currentPlayerId: 'p3',
        isCurrentPlayerHost: false,
        hostNickname: 'Carla',
        moderatorLabel: 'Carla (Moderador)',
        nextHostNickname: 'Lucas',
        hostTransferNotice: 'Heber saiu da sala e Carla assumiu a moderação.',
        confirmingExit: true,
        exitConfirmDescription:
          'Ao sair, a moderação da sala será transferida automaticamente para Lucas.',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    expect(screen.getByTestId('desenho-host-transfer-banner')).toBeTruthy();
    expect(
      screen.getByText('Heber saiu da sala e Carla assumiu a moderação.')
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Aguardando Carla (Moderador) iniciar a partida de Desenho Relâmpago.'
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Ao sair, a moderação da sala será transferida automaticamente para Lucas.'
      )
    ).toBeTruthy();
  });

  it('deve desabilitar campo de palpite e botão de envio quando o tempo esgotar (Issue #197)', async () => {
    const actions = createMockActions();
    const guesserRoom = createMockRoom({
      phase: 'drawing',
      currentSecretWord: null,
    });

    mockUseDesenhoViewModel.mockReturnValue([
      createMockState({
        room: guesserRoom,
        currentPlayerId: 'p2',
        currentPlayer: guesserRoom.players[1],
        currentDrawer: guesserRoom.players[0],
        isCurrentPlayerHost: false,
        isCurrentPlayerDrawer: false,
        secondsRemaining: 0,
        isTurnTimeExpired: true,
        isGuessClosed: true,
        guessDraft: 'Arca',
      }),
      actions,
    ]);

    const screen = await render(<DesenhoScreen />);
    const input = screen.getByLabelText('Qual é o desenho?');
    expect(input.props.editable).toBe(false);
    expect(
      screen.getByText(
        'O tempo deste turno acabou. Os palpites estão encerrados.'
      )
    ).toBeTruthy();

    const expiredButton = screen.getByLabelText('Tempo Esgotado');
    expect(expiredButton.props.accessibilityState).toEqual({ disabled: true });

    await fireEvent(input, 'submitEditing');
    await fireEvent.press(expiredButton);
    expect(actions.handleSubmitGuess).not.toHaveBeenCalled();
  });
});
