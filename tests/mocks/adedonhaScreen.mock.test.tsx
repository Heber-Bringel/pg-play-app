import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { tokens } from '@/view/theme';
import AdedonhaRoute from '@/app/adedonha';
import type { AdedonhaRoom } from '@/model/entities/multiplayerSession';
import AdedonhaScreen from '@/view/adedonha';
import * as adedonhaVmModule from '@/viewmodel/useAdedonhaViewModel';
import type {
  AdedonhaActions,
  AdedonhaState,
} from '@/viewmodel/useAdedonhaViewModel';

const createMockActions = (): AdedonhaActions => ({
  setReduceMotion: jest.fn(),
  handleCreateRoom: jest.fn(async () => true),
  handleJoinRoom: jest.fn(async () => true),
  handleJoinDemoRoom: jest.fn(async () => true),
  handleOpenLobbySettings: jest.fn(),
  handleCloseLobbySettings: jest.fn(),
  handleCopyPin: jest.fn(),
  handleRemovePlayer: jest.fn(async () => {}),
  handleAddColumn: jest.fn(async () => true),
  handleRemoveColumn: jest.fn(async () => {}),
  handleTogglePack: jest.fn(async () => {}),
  handleUpdateConfig: jest.fn(async () => {}),
  handleSpinRoulette: jest.fn(async () => {}),
  handleChangeAnswer: jest.fn(),
  handleTriggerAdedonha: jest.fn(async () => {}),
  handleRetrySubmitAnswers: jest.fn(async () => {}),
  handleFinalizeStopNow: jest.fn(async () => {}),
  handleTimeOut: jest.fn(async () => {}),
  handleRaiseDoubt: jest.fn(async () => {}),
  handleJudgeSubmission: jest.fn(async () => {}),
  handleAdvanceTallyColumn: jest.fn(async () => {}),
  handleAdvanceToNextRound: jest.fn(async () => {}),
  handleRestartMatch: jest.fn(async () => {}),
  handleGoToScoreboard: jest.fn(),
  handleRequestExit: jest.fn(),
  handleCancelExit: jest.fn(),
  handleExitArena: jest.fn(),
  handleReturnToEntry: jest.fn(),
  handleReconnect: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleCancelRequest: jest.fn(),
  handleRouletteSpin: jest.fn(),
  handleRouletteLock: jest.fn(),
  handleLetterReveal: jest.fn(),
  handleDismissError: jest.fn(),
  handleDismissHostTransferNotice: jest.fn(),
});

const baseRoom: AdedonhaRoom = {
  id: 'room-1',
  code: 'PG2026',
  gameType: 'adedonha',
  hostId: 'player-host',
  phase: 'lobby',
  version: 0,
  phaseEndsAt: null,
  config: {
    columns: ['Personagem Bíblico', 'Livro da Bíblia'],
    roundDurationSeconds: 90,
    totalRounds: 5,
    excludeHardLetters: true,
  },
  currentRound: 1,
  currentLetter: 'D',
  usedLetters: ['A'],
  currentTallyColumnIndex: 0,
  stopTriggeredBy: 'Líder do PG',
  players: [
    {
      id: 'player-host',
      nickname: 'Líder do PG',
      isHost: true,
      score: 20,
      stopCount: 1,
      uniqueAnswersCount: 2,
    },
    {
      id: 'player-2',
      nickname: 'Ana',
      isHost: false,
      score: 10,
      stopCount: 0,
      uniqueAnswersCount: 1,
    },
  ],
  submissions: [
    {
      id: 'sub-1',
      roomId: 'room-1',
      roundNumber: 1,
      playerId: 'player-host',
      playerNickname: 'Líder do PG',
      columnName: 'Personagem Bíblico',
      answerText: 'Débora',
      status: 'unique',
      doubtCount: 1,
      doubtPlayerIds: ['player-2'],
      points: 10,
    },
    {
      id: 'sub-2',
      roomId: 'room-1',
      roundNumber: 1,
      playerId: 'player-2',
      playerNickname: 'Ana',
      columnName: 'Personagem Bíblico',
      answerText: 'Davi',
      status: 'unique',
      doubtCount: 0,
      doubtPlayerIds: [],
      points: 10,
    },
  ],
};

const baseState: AdedonhaState = {
  reduceMotion: false,
  room: baseRoom,
  currentPlayerId: 'player-host',
  isCurrentPlayerHost: true,
  hostNickname: 'Líder do PG',
  nextHostNickname: 'Ana',
  moderatorLabel: 'Líder do PG (Moderador)',
  hostTransferNotice: null,
  exitConfirmDescription:
    'Ao sair, a moderação da sala será transferida automaticamente para Ana.',
  isRealtimeEnabled: false,
  savedNickname: '',
  savedRoomCode: '',
  isRestoringSession: false,
  loading: false,
  isLoadingVisible: false,
  isSlow: false,
  isActionSlow: false,
  canRetry: false,
  pendingAction: null,
  isLobbySettingsOpen: false,
  pinCopied: false,
  error: null,
  errorVisualKind: null,
  errorFieldTarget: null,
  connectionStatus: 'connected',
  roomClosedMessage: null,
  isRoomClosed: false,
  availablePacks: ['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico'],
  selectedPacks: ['Bíblico'],
  suggestedColumns: ['Personagem Bíblico', 'Livro da Bíblia', 'Milagre ou Parábola'],
  availableLetters: ['B', 'C', 'D'],
  answers: {
    'Personagem Bíblico': 'Débora',
    'Livro da Bíblia': 'Daniel',
  },
  fieldErrors: {
    'Personagem Bíblico': null,
    'Livro da Bíblia': null,
  },
  canTriggerAdedonha: true,
  secondsRemaining: 45,
  stopLockSecondsRemaining: 0,
  lostStopRaceWinner: null,
  incompleteColumnsOnStop: [],
  submissionSyncStatus: 'confirmed',
  submissionSyncError: null,
  submittedPlayersCount: 2,
  missingTallyPlayers: [],
  currentTallyColumnName: 'Personagem Bíblico',
  currentColumnSubmissions: baseRoom.submissions,
  rankedPlayers: baseRoom.players,
  roundSummaryByPlayerId: {},
  hasTie: false,
  tieBreakCriterion:
    'Desempate: maior pontuação → mais respostas únicas → mais gritos ADEDONHA!',
  lastJoinedPlayerName: null,
  recentlyJoinedPlayerIds: [],
  awards: {
    generalChampion: baseRoom.players[0],
    fastestHand: baseRoom.players[0],
    rareVocabulary: baseRoom.players[0],
  },
  confirmingExit: false,
};

describe('AdedonhaScreen — Testes de Tela com Mocks de ViewModel (UC08)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve reexportar a tela corretamente na rota fina src/app/adedonha.tsx', () => {
    expect(AdedonhaRoute).toBe(AdedonhaScreen);
  });

  it('deve renderizar a etapa de identificação (Criar Sala / Entrar com PIN / Demo) e loading', async () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(adedonhaVmModule, 'useAdedonhaViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let loadingTree!: renderer.ReactTestRenderer;
    act(() => {
      loadingTree = renderer.create(<AdedonhaScreen />);
    });
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    act(() => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });
    const loadingTexts = loadingTree.root.findAllByType('Text' as any);
    expect(
      loadingTexts.some(
        (t) => t.props.children === 'Conectando à Sala da Adedonha...'
      )
    ).toBe(true);
    jest.useRealTimers();

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: null,
        error: 'Digite um apelido com pelo menos 2 letras.',
      },
      actions,
    ]);

    let entryTree!: renderer.ReactTestRenderer;
    act(() => {
      entryTree = renderer.create(<AdedonhaScreen />);
    });

    const nickInput = entryTree.root.findByProps({
      accessibilityLabel: 'Seu Apelido',
    } as any);
    act(() => {
      nickInput.props.onChangeText('Heber');
    });

    const createBtn = entryTree.root.findByProps({
      accessibilityLabel: 'Criar Sala (Moderador)',
    } as any);
    await act(async () => {
      createBtn.props.onPress();
    });
    expect(actions.handleCreateRoom).toHaveBeenCalledWith('Heber');

    const joinTab = entryTree.root.findByProps({
      accessibilityLabel: 'Modo Entrar com Código PIN',
    } as any);
    act(() => {
      joinTab.props.onPress();
    });

    const pinInput = entryTree.root.findByProps({
      accessibilityLabel: 'Código PIN da Sala',
    } as any);
    act(() => {
      pinInput.props.onChangeText('PG2026');
    });

    const joinBtn = entryTree.root.findByProps({
      accessibilityLabel: 'Entrar na Sala',
    } as any);
    await act(async () => {
      joinBtn.props.onPress();
    });
    expect(actions.handleJoinRoom).toHaveBeenCalledWith('PG2026', 'Heber');

    const demoBtn = entryTree.root.findByProps({
      accessibilityLabel: 'Jogar Partida de Exemplo',
    } as any);
    await act(async () => {
      demoBtn.props.onPress();
    });
    expect(actions.handleJoinDemoRoom).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar o Lobby, adicionar/remover colunas e girar a Roleta Expressiva (RF21)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(adedonhaVmModule, 'useAdedonhaViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    const spinBtn = tree.root.findByProps({
      accessibilityLabel: 'Girar Roleta Expressiva',
    } as any);
    const manualBtn = tree.root.findByProps({
      accessibilityLabel: 'Escolher Letra Manualmente',
    } as any);
    act(() => {
      manualBtn.props.onPress();
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Letra Z, disponível' } as any)
        .length
    ).toBeGreaterThan(0);

    await act(async () => {
      spinBtn.props.onPress();
    });
    expect(actions.handleSpinRoulette).toHaveBeenCalledTimes(1);

    const copyBtn = tree.root.findByProps({
      accessibilityLabel: 'Copiar código da sala PG2026',
    } as any);
    const settingsBtn = tree.root.findByProps({
      accessibilityLabel: 'Configurar regras da partida',
    } as any);
    const removePlayerBtn = tree.root.findByProps({
      accessibilityLabel: 'Remover participante Ana',
    } as any);

    act(() => {
      copyBtn.props.onPress();
      settingsBtn.props.onPress();
    });
    await act(async () => {
      removePlayerBtn.props.onPress();
    });
    expect(actions.handleCopyPin).toHaveBeenCalledTimes(1);
    expect(actions.handleOpenLobbySettings).toHaveBeenCalledTimes(1);
    expect(actions.handleRemovePlayer).toHaveBeenCalledWith('player-2');

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      { ...baseState, isLobbySettingsOpen: true },
      actions,
    ]);

    let settingsTree!: renderer.ReactTestRenderer;
    act(() => {
      settingsTree = renderer.create(<AdedonhaScreen />);
    });

    const addBtn = settingsTree.root.findByProps({
      accessibilityLabel: 'Adicionar Coluna',
    } as any);
    const removeBtn = settingsTree.root.findByProps({
      accessibilityLabel: 'Remover coluna Personagem Bíblico',
    } as any);
    const backLobbyBtn = settingsTree.root.findByProps({
      accessibilityLabel: 'Voltar à Sala',
    } as any);

    await act(async () => {
      addBtn.props.onPress();
      removeBtn.props.onPress();
    });
    act(() => {
      backLobbyBtn.props.onPress();
    });

    expect(actions.handleAddColumn).toHaveBeenCalledTimes(1);
    expect(actions.handleRemoveColumn).toHaveBeenCalledWith(
      'Personagem Bíblico'
    );
    expect(actions.handleCloseLobbySettings).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar a fase de preenchimento com animação da roleta, acionar ADEDONHA! e animar parada (RF22)', () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'filling' },
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    expect(
      tree.root.findAllByProps({ testID: 'adedonha-roulette-animation' } as any)
        .length
    ).toBeGreaterThan(0);

    const stopBtn = tree.root.findByProps({
      accessibilityLabel: 'ADEDONHA! (Parar Rodada)',
    } as any);
    act(() => {
      stopBtn.props.onPress();
    });
    expect(actions.handleTriggerAdedonha).toHaveBeenCalledTimes(1);

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'stop_countdown' },
      },
      actions,
    ]);
    let stopTree!: renderer.ReactTestRenderer;
    act(() => {
      stopTree = renderer.create(<AdedonhaScreen />);
    });
    expect(
      stopTree.root.findAllByProps({ testID: 'adedonha-stop-animation' } as any)
        .length
    ).toBeGreaterThan(0);
    jest.useRealTimers();
  });

  it('deve renderizar a Apuração Assistida (1 clique em Levantar Dúvida, CTA contextual da última coluna) e o Resumo/Pódio Final (RF23)', async () => {
    const actions = createMockActions();
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'tally' },
      },
      actions,
    ]);

    let tallyTree!: renderer.ReactTestRenderer;
    act(() => {
      tallyTree = renderer.create(<AdedonhaScreen />);
    });

    expect(
      tallyTree.root.findAllByProps({
        accessibilityLabel: 'Levantar Dúvida · Líder do PG',
      } as any)
    ).toHaveLength(0);

    const doubtBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Levantar Dúvida · Ana',
    } as any);
    const validBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Validar resposta · Líder do PG',
    } as any);
    const nextColBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Confirmar e Próxima Coluna',
    } as any);

    act(() => {
      doubtBtn.props.onPress();
      validBtn.props.onPress();
      nextColBtn.props.onPress();
    });

    expect(actions.handleRaiseDoubt).toHaveBeenCalledWith('sub-2');
    expect(actions.handleJudgeSubmission).toHaveBeenCalledWith(
      'sub-1',
      'valid'
    );
    expect(actions.handleAdvanceTallyColumn).toHaveBeenCalledTimes(1);

    // Quando o jogador já levantou dúvida e está na última coluna (rodada intermediária)
    const doubtedSubmissions = baseRoom.submissions.map((s) =>
      s.id === 'sub-2'
        ? { ...s, doubtCount: 1, doubtPlayerIds: ['player-host'] }
        : s
    );
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'tally',
          currentTallyColumnIndex: 1,
          submissions: doubtedSubmissions,
        },
        currentColumnSubmissions: doubtedSubmissions,
      },
      actions,
    ]);
    let lastColMidTree!: renderer.ReactTestRenderer;
    act(() => {
      lastColMidTree = renderer.create(<AdedonhaScreen />);
    });
    const registeredBtn = lastColMidTree.root.findByProps({
      accessibilityLabel: 'Dúvida registrada · Ana',
    } as any);
    expect(registeredBtn.props.disabled).toBe(true);
    expect(
      lastColMidTree.root.findAllByProps({
        accessibilityLabel: 'Concluir Apuração da Rodada',
      } as any).length
    ).toBeGreaterThan(0);

    // Na última coluna da última rodada, exibe CTA direto para o Placar Final
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'tally',
          currentRound: 5,
          currentTallyColumnIndex: 1,
          submissions: doubtedSubmissions,
        },
        currentColumnSubmissions: doubtedSubmissions,
      },
      actions,
    ]);
    let lastColFinalTree!: renderer.ReactTestRenderer;
    act(() => {
      lastColFinalTree = renderer.create(<AdedonhaScreen />);
    });
    expect(
      lastColFinalTree.root.findAllByProps({
        accessibilityLabel: 'Confirmar e Ir para o Placar Final',
      } as any).length
    ).toBeGreaterThan(0);

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'round_summary' },
      },
      actions,
    ]);

    let summaryTree!: renderer.ReactTestRenderer;
    act(() => {
      summaryTree = renderer.create(<AdedonhaScreen />);
    });

    const nextRoundBtn = summaryTree.root.findByProps({
      accessibilityLabel: 'Girar Próxima Letra',
    } as any);
    expect(
      summaryTree.root.findAllByProps({
        accessibilityLabel: 'Ir para o Placar Final',
      } as any)
    ).toHaveLength(0);

    act(() => {
      nextRoundBtn.props.onPress();
    });

    expect(actions.handleAdvanceToNextRound).toHaveBeenCalledTimes(1);

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'finished' },
      },
      actions,
    ]);

    let finishedTree!: renderer.ReactTestRenderer;
    act(() => {
      finishedTree = renderer.create(<AdedonhaScreen />);
    });

    const finishedTexts = finishedTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(finishedTexts).toContain('Vitória de Líder do PG!');
    expect(finishedTexts).toContain('Classificação Final');

    const rematchBtn = finishedTree.root.findByProps({
      accessibilityLabel: 'Jogar Novamente (Revanche)',
    } as any);
    const hubBtn = finishedTree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    } as any);

    await act(async () => {
      rematchBtn.props.onPress();
    });
    act(() => {
      hubBtn.props.onPress();
    });
    expect(actions.handleRestartMatch).toHaveBeenCalledTimes(1);
    expect(actions.handleExitArena).toHaveBeenCalledTimes(1);
  });

  it('deve tratar o teclado com behavior padding e rolagem persistente (Issue #159)', () => {
    const actions = createMockActions();
    jest
      .spyOn(adedonhaVmModule, 'useAdedonhaViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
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

  it('deve exibir redação unificada no ConfirmModal de saída da sala (Issue #202 / Spec 075)', () => {
    const actions = createMockActions();
    jest
      .spyOn(adedonhaVmModule, 'useAdedonhaViewModel')
      .mockReturnValue([
        { ...baseState, confirmingExit: true, exitConfirmDescription: '' },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children ?? ''));
    expect(texts).toContain('Deseja sair da sala?');
    expect(texts).toContain(
      'A partida continua para os demais jogadores da sala.'
    );
    expect(texts).toContain('Continuar Jogando');
    expect(texts).toContain('Confirmar Saída');
  });

  it('deve exibir banner de transferência de moderação e espera com nome do novo moderador (#203)', () => {
    const actions = createMockActions();
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'lobby',
          hostId: 'player-2',
          players: baseRoom.players.map((p) => ({
            ...p,
            isHost: p.id === 'player-2',
          })),
        },
        currentPlayerId: 'player-3',
        isCurrentPlayerHost: false,
        hostNickname: 'Ana',
        moderatorLabel: 'Ana (Moderador)',
        hostTransferNotice:
          'Líder do PG saiu da sala e Ana assumiu a moderação.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Líder do PG saiu da sala e Ana assumiu a moderação.');
    expect(texts).toContain(
      'Aguardando Ana (Moderador) girar a Roleta Expressiva para iniciar a rodada.'
    );
  });

  it('deve apenas renderizar state.error na tela da Adedonha sem filtrar texto na View (Issue #201)', () => {
    const actions = createMockActions();
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'filling', currentLetter: 'D' },
        secondsRemaining: 45,
        error: null,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    const textsWithoutError = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(textsWithoutError).not.toContain(
      'O tempo de envio desta rodada acabou.'
    );

    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'round_summary', currentLetter: 'D' },
        secondsRemaining: 0,
        error: 'O tempo de envio desta rodada acabou.',
      },
      actions,
    ]);

    act(() => {
      tree.update(<AdedonhaScreen />);
    });

    const textsWithError = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(textsWithError).toContain('O tempo de envio desta rodada acabou.');
  });

  it('exibe status real de envio (Enviando/Não enviado + Reenviar agora), presença Online/Offline e jogador sem envio (#194)', async () => {
    const actions = createMockActions();

    // 1) stop_countdown com falha de envio não deve exibir "Enviado", e sim "Não enviado" + botão "Reenviar agora"
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'stop_countdown' },
        submissionSyncStatus: 'failed',
        submissionSyncError: 'Sem conexão com a sala.',
        submittedPlayersCount: 1,
      },
      actions,
    ]);
    let failedTree!: renderer.ReactTestRenderer;
    act(() => {
      failedTree = renderer.create(<AdedonhaScreen />);
    });
    const failedTexts = failedTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(failedTexts).toContain('Não enviado');
    expect(failedTexts).not.toContain('Enviado');

    const retryBtn = failedTree.root.findByProps({
      accessibilityLabel: 'Reenviar agora',
    } as any);
    await act(async () => {
      retryBtn.props.onPress();
    });
    expect(actions.handleRetrySubmitAnswers).toHaveBeenCalledTimes(1);

    // 2) Lobby exibe Online e Offline por jogador
    const roomWithOffline: AdedonhaRoom = {
      ...baseRoom,
      players: [
        { ...baseRoom.players[0], isConnected: true },
        { ...baseRoom.players[1], isConnected: false },
      ],
    };
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: roomWithOffline,
      },
      actions,
    ]);
    let lobbyTree!: renderer.ReactTestRenderer;
    act(() => {
      lobbyTree = renderer.create(<AdedonhaScreen />);
    });
    expect(
      lobbyTree.root.findAllByProps({
        accessibilityLabel: 'Líder do PG: conectado',
      } as any).length
    ).toBeGreaterThan(0);
    expect(
      lobbyTree.root.findAllByProps({
        accessibilityLabel: 'Ana: desconectado',
      } as any).length
    ).toBeGreaterThan(0);

    // 3) Apuração exibe card "(Sem envio registrado)" e presença para jogador sem envio
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...roomWithOffline, phase: 'tally' },
        currentColumnSubmissions: [baseRoom.submissions[0]],
        missingTallyPlayers: [roomWithOffline.players[1]],
      },
      actions,
    ]);
    let tallyTree!: renderer.ReactTestRenderer;
    act(() => {
      tallyTree = renderer.create(<AdedonhaScreen />);
    });
    const tallyTexts = tallyTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(tallyTexts).toContain('(Sem envio registrado)');
    expect(
      tallyTree.root.findAllByProps({
        accessibilityLabel: 'Ana: sem envio registrado (0 pts)',
      } as any).length
    ).toBeGreaterThan(0);
  });

  it('exibe trava de tempo mínimo no botão, feedback de derrota na corrida e alerta de coluna incompleta (#189)', () => {
    const actions = createMockActions();

    // 1) Botão travado durante os 15s iniciais
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: { ...baseRoom, phase: 'filling' },
        canTriggerAdedonha: false,
        stopLockSecondsRemaining: 12,
      },
      actions,
    ]);
    let lockedTree!: renderer.ReactTestRenderer;
    act(() => {
      lockedTree = renderer.create(<AdedonhaScreen />);
    });
    const lockedBtn = lockedTree.root.findByProps({
      accessibilityLabel: 'ADEDONHA! (libera em 12s)',
    } as any);
    expect(lockedBtn.props.disabled).toBe(true);

    // 2) Corrida perdida para Davi + coluna incompleta no stop_countdown
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'stop_countdown',
          stopTriggeredBy: 'Davi',
        },
        lostStopRaceWinner: 'Davi',
        incompleteColumnsOnStop: ['Livro da Bíblia'],
        answers: {
          'Personagem Bíblico': 'Débora',
          'Livro da Bíblia': '',
        },
      },
      actions,
    ]);
    let raceLostTree!: renderer.ReactTestRenderer;
    act(() => {
      raceLostTree = renderer.create(<AdedonhaScreen />);
    });
    const texts = raceLostTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(texts).toContain('Davi gritou primeiro!');
    expect(texts).toContain('Suas respostas foram enviadas para a apuração.');
    expect(
      texts.some((t) =>
        t.includes('A coluna "Livro da Bíblia" não foi concluída a tempo')
      )
    ).toBe(true);
    expect(texts).toContain('Em branco');
  });
  it('exibe apenas controles Válida e Inválida na apuração, sem botão Repetida (+5), e bloqueia Válida em branco (#217)', () => {
    const actions = createMockActions();
    jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'tally',
          submissions: [
            {
              id: 'sub-rep',
              roomId: baseRoom.id,
              roundNumber: 1,
              columnName: 'Personagem Bíblico',
              playerId: 'player-host',
              playerNickname: 'Líder do PG',
              answerText: 'Davi',
              status: 'repeated',
              points: 5,
              doubtCount: 0,
            },
            {
              id: 'sub-blank',
              roomId: baseRoom.id,
              roundNumber: 1,
              columnName: 'Personagem Bíblico',
              playerId: 'player-2',
              playerNickname: 'Ana',
              answerText: '   ',
              status: 'invalid',
              points: 0,
              doubtCount: 0,
            },
          ],
        },
        isCurrentPlayerHost: true,
        currentTallyColumnName: 'Personagem Bíblico',
        currentColumnSubmissions: [
          {
            id: 'sub-rep',
            roomId: baseRoom.id,
            roundNumber: 1,
            columnName: 'Personagem Bíblico',
            playerId: 'player-host',
            playerNickname: 'Líder do PG',
            answerText: 'Davi',
            status: 'repeated',
            points: 5,
            doubtCount: 0,
          },
          {
            id: 'sub-blank',
            roomId: baseRoom.id,
            roundNumber: 1,
            columnName: 'Personagem Bíblico',
            playerId: 'player-2',
            playerNickname: 'Ana',
            answerText: '   ',
            status: 'invalid',
            points: 0,
            doubtCount: 0,
          },
        ],
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(texts).toContain('Válida');
    expect(texts).toContain('Inválida');
    expect(texts).not.toContain('Repetida (+5)');
    expect(texts).not.toContain('Única (+10)');
    expect(texts).toContain('Repetida (+5 pts)');
    expect(texts).toContain('Inválida (0 pts)');

    const blankValidBtn = tree.root.findByProps({
      accessibilityLabel: 'Validar resposta · Ana',
    } as any);
    expect(blankValidBtn.props.disabled).toBe(true);
  });

  it('deve esconder as ações da partida na sala encerrada e reconectar pelo "Tentar novamente" (#207)', () => {
    const actions = createMockActions();
    const spy = jest.spyOn(adedonhaVmModule, 'useAdedonhaViewModel');

    spy.mockReturnValue([
      { ...baseState, connectionStatus: 'disconnected' },
      actions,
    ]);
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AdedonhaScreen />);
    });
    const retryButton = tree.root.findByProps({
      label: 'Tentar novamente',
    } as any);
    act(() => {
      retryButton.props.onPress();
    });
    expect(actions.handleReconnect).toHaveBeenCalledTimes(1);
    expect(actions.handleRetry).not.toHaveBeenCalled();

    spy.mockReturnValue([
      { ...baseState, connectionStatus: 'closed', isRoomClosed: true },
      actions,
    ]);
    act(() => {
      tree.update(<AdedonhaScreen />);
    });
    expect(
      tree.root.findAllByProps({ testID: 'room-closed-banner' } as any).length
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAllByProps({
        accessibilityLabel: 'Girar Roleta Expressiva',
      } as any)
    ).toHaveLength(0);
  });
});
