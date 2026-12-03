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
  handleCreateRoom: jest.fn(async () => true),
  handleJoinRoom: jest.fn(async () => true),
  handleJoinDemoRoom: jest.fn(async () => true),
  handleOpenLobbySettings: jest.fn(),
  handleCloseLobbySettings: jest.fn(),
  handleCopyPin: jest.fn(),
  handleRemovePlayer: jest.fn(async () => {}),
  handleAddColumn: jest.fn(async () => true),
  handleRemoveColumn: jest.fn(async () => {}),
  handleUpdateConfig: jest.fn(async () => {}),
  handleSpinRoulette: jest.fn(async () => {}),
  handleChangeAnswer: jest.fn(),
  handleTriggerAdedonha: jest.fn(async () => {}),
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
  handleRetry: jest.fn(async () => {}),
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
      points: 10,
    },
  ],
};

const baseState: AdedonhaState = {
  room: baseRoom,
  currentPlayerId: 'player-host',
  isCurrentPlayerHost: true,
  isRealtimeEnabled: false,
  loading: false,
  pendingAction: null,
  isLobbySettingsOpen: false,
  pinCopied: false,
  error: null,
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
  currentTallyColumnName: 'Personagem Bíblico',
  currentColumnSubmissions: baseRoom.submissions,
  rankedPlayers: baseRoom.players,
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
        (t) => t.props.children === 'Conectando à Sala da Adedonha Bíblica...'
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
      accessibilityLabel: 'Entrar na Sala Demo Offline (PG2026)',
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

    await act(async () => {
      spinBtn.props.onPress();
    });
    expect(actions.handleSpinRoulette).toHaveBeenCalledTimes(1);

    const copyBtn = tree.root.findByProps({
      accessibilityLabel: 'Copiar código da sala PG2026',
    } as any);
    const settingsBtn = tree.root.findByProps({
      accessibilityLabel: 'Configurar parâmetros da partida',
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
      accessibilityLabel: 'Voltar ao Lobby',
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

  it('deve renderizar a fase de preenchimento e acionar o botão Jumbo ADEDONHA! (RF22)', () => {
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

    const stopBtn = tree.root.findByProps({
      accessibilityLabel: 'ADEDONHA! (Parar Rodada)',
    } as any);
    act(() => {
      stopBtn.props.onPress();
    });
    expect(actions.handleTriggerAdedonha).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar a Apuração Assistida refatorada (Levantar Dúvida e Veredito do Moderador) e o Pódio Final (RF23)', async () => {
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

    const doubtBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Levantar Dúvida · Líder do PG',
    } as any);
    const uniqueBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Validar Única (+10) · Líder do PG',
    } as any);
    const nextColBtn = tallyTree.root.findByProps({
      accessibilityLabel: 'Confirmar e Próxima Coluna',
    } as any);

    act(() => {
      doubtBtn.props.onPress();
      uniqueBtn.props.onPress();
      nextColBtn.props.onPress();
    });

    expect(actions.handleRaiseDoubt).toHaveBeenCalledWith('sub-1');
    expect(actions.handleJudgeSubmission).toHaveBeenCalledWith(
      'sub-1',
      'unique'
    );
    expect(actions.handleAdvanceTallyColumn).toHaveBeenCalledTimes(1);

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
    const scoreboardBtn = summaryTree.root.findByProps({
      accessibilityLabel: 'Ir para o Placar Final',
    } as any);

    act(() => {
      nextRoundBtn.props.onPress();
      scoreboardBtn.props.onPress();
    });

    expect(actions.handleAdvanceToNextRound).toHaveBeenCalledTimes(1);
    expect(actions.handleGoToScoreboard).toHaveBeenCalledTimes(1);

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
      accessibilityLabel: 'Voltar ao Hub de Jogos',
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
});
