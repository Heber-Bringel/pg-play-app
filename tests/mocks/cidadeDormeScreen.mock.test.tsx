import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet, useColorScheme } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import CidadeDormeRoute from '@/app/cidade-dorme';
import type { CidadeDormeRoom } from '@/model/entities/multiplayerSession';
import CidadeDormeScreen from '@/view/cidade-dorme';
import {
  darkTokens,
  ThemeProvider,
  tokens,
  useTheme,
  type AppTokens,
} from '@/view/theme';
import * as cidadeDormeVmModule from '@/viewmodel/useCidadeDormeViewModel';
import type {
  CidadeDormeActions,
  CidadeDormeState,
} from '@/viewmodel/useCidadeDormeViewModel';

const createMockActions = (): CidadeDormeActions => ({
  handleCreateRoom: jest.fn(async () => true),
  handleJoinRoom: jest.fn(async () => true),
  handleRemovePlayer: jest.fn(async () => {}),
  handleUpdateConfig: jest.fn(async () => {}),
  handleStartMatch: jest.fn(async () => {}),
  handleToggleRoleVisibility: jest.fn(),
  handleConfirmRoleReady: jest.fn(async () => {}),
  handleToggleNightCardVisibility: jest.fn(),
  handleHideNightCard: jest.fn(),
  handleDismissMissedNightActionNotice: jest.fn(),
  handleSelectNightTarget: jest.fn(),
  handleConfirmAssassinTarget: jest.fn(async () => {}),
  handleConfirmAngelProtection: jest.fn(async () => {}),
  handleConfirmDetectiveInvestigation: jest.fn(async () => {}),
  handleAdvanceToDawn: jest.fn(async () => {}),
  handleAutoAdvanceNightTurn: jest.fn(async () => {}),
  handleStartVotingPhase: jest.fn(async () => {}),
  handleSelectVoteTarget: jest.fn(),
  handleCastVote: jest.fn(async () => {}),
  handleTallyVotes: jest.fn(async () => {}),
  handleRequestTallyVotes: jest.fn(async () => {}),
  handleCancelPartialTally: jest.fn(),
  handleConfirmPartialTally: jest.fn(async () => {}),
  handleStartNextNight: jest.fn(async () => {}),
  handleRestartMatch: jest.fn(async () => {}),
  handleSetReduceMotion: jest.fn(),
  handleRequestExit: jest.fn(),
  handleCancelExit: jest.fn(),
  handleExitArena: jest.fn(),
  handleReturnToEntry: jest.fn(),
  handleReconnect: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleCancelRequest: jest.fn(),
  handleOpenLobbySettings: jest.fn(),
  handleCloseLobbySettings: jest.fn(),
  handleOpenPlayersModal: jest.fn(),
  handleClosePlayersModal: jest.fn(),
  handleCopyPin: jest.fn(),
  handleDismissError: jest.fn(),
  handleDismissHostTransferNotice: jest.fn(),
});

const baseRoom: CidadeDormeRoom = {
  id: 'room-cd-1',
  code: 'CD2026',
  gameType: 'cidade-dorme',
  hostId: 'cd-player-1',
  phase: 'lobby',
  version: 0,
  config: {
    narratorVoice: 'masculina',
    assassinCount: 1,
    dayDebateSeconds: 120,
    nightTurnSeconds: 30,
    revealRoleOnDeath: true,
  },
  currentRound: 1,
  phaseEndsAt: null,
  narratorCaption: 'A cidade dorme... Todos fecham os olhos.',
  players: [
    {
      id: 'cd-player-1',
      nickname: 'Líder do PG',
      isHost: true,
      isAlive: true,
      isReady: false,
      role: 'detetive',
      hasVoted: false,
    },
    {
      id: 'cd-player-2',
      nickname: 'Ana',
      isHost: false,
      isAlive: true,
      isReady: false,
      role: 'assassino',
      hasVoted: false,
    },
    {
      id: 'cd-player-3',
      nickname: 'Lucas',
      isHost: false,
      isAlive: true,
      isReady: false,
      role: 'anjo',
      hasVoted: false,
    },
    {
      id: 'cd-player-4',
      nickname: 'Beatriz',
      isHost: false,
      isAlive: true,
      isReady: false,
      role: 'cidadao',
      hasVoted: false,
    },
    {
      id: 'cd-player-5',
      nickname: 'Pedro',
      isHost: false,
      isAlive: true,
      isReady: false,
      role: 'cidadao',
      hasVoted: false,
    },
  ],
  allyAssassinIds: [],
  nightTargetId: null,
  nightProtectedId: null,
  detectiveVerdict: null,
  votesByPlayerId: {},
  dawnReport: null,
  voteReport: null,
  winner: null,
};

const baseState: CidadeDormeState = {
  room: baseRoom,
  currentPlayerId: 'cd-player-1',
  currentPlayer: baseRoom.players[0],
  currentRoleMeta: {
    role: 'detetive',
    title: 'Detetive',
    alignmentLabel: 'Cidade (Bem)',
    description: 'Investiga um suspeito durante a noite.',
    icon: 'magnify',
  },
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
  isNightPhase: false,
  isRoleVisible: false,
  isNightCardRevealed: false,
  hasSubmittedNightAction: false,
  confirmedNightActionLabel: null,
  missedNightActionNotice: null,
  selectedNightTargetId: 'cd-player-2',
  selectedVoteTargetId: 'cd-player-2',
  votingProgress: null,
  isDebateEndedEarly: false,
  isVotingTimeUp: false,
  confirmingPartialTally: false,
  secondsRemaining: 30,
  reduceMotion: false,
  phaseTimeline: [
    { id: 'night', label: 'Noite', isActive: false, isCompleted: false },
    { id: 'dawn', label: 'Amanhecer', isActive: false, isCompleted: false },
    { id: 'debate', label: 'Debate', isActive: false, isCompleted: false },
    { id: 'voting', label: 'Votação', isActive: false, isCompleted: false },
  ],
  aliveCount: 5,
  eliminatedCount: 0,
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
  confirmingExit: false,
  pendingAction: null,
  isPlayersModalVisible: false,
  isLobbySettingsOpen: false,
  pinCopied: false,
  voteOutcomeSummary: null,
};

describe('CidadeDormeScreen — Testes de Tela com Mocks de ViewModel (UC07)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    (useColorScheme as jest.Mock).mockReturnValue('light');
  });

  it('deve reexportar a tela corretamente na rota fina src/app/cidade-dorme.tsx', () => {
    expect(CidadeDormeRoute).toBe(CidadeDormeScreen);
  });

  it('deve renderizar loading e a etapa de entrada (Criar Sala e Entrar com PIN, sem Sala Demo Offline)', async () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let loadingTree!: renderer.ReactTestRenderer;
    act(() => {
      loadingTree = renderer.create(<CidadeDormeScreen />);
    });
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    act(() => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });
    const loadingTexts = loadingTree.root.findAllByType('Text' as any);
    expect(
      loadingTexts.some(
        (t) => t.props.children === 'Conectando à Sala do Cidade Dorme...'
      )
    ).toBe(true);
    jest.useRealTimers();

    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: null,
          error: 'Informe um apelido válido.',
        },
        actions,
      ]);

    let entryTree!: renderer.ReactTestRenderer;
    act(() => {
      entryTree = renderer.create(<CidadeDormeScreen />);
    });

    const nickInput = entryTree.root.findByProps({
      accessibilityLabel: 'Seu Apelido',
    } as any);
    act(() => {
      nickInput.props.onChangeText('Héber');
    });

    const createBtn = entryTree.root.findByProps({
      accessibilityLabel: 'Criar Sala (Moderador)',
    } as any);
    await act(async () => {
      createBtn.props.onPress();
    });
    expect(actions.handleCreateRoom).toHaveBeenCalledWith('Héber');

    const demoBtns = entryTree.root.findAllByProps({
      accessibilityLabel: 'Entrar na Sala Demo Offline (CD2026)',
    } as any);
    expect(demoBtns).toHaveLength(0);

    // Botão primário desabilitado com rótulo Conectando... mantendo formulário montado
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        { ...baseState, room: null, loading: true, isLoadingVisible: true },
        actions,
      ]);
    let entryLoadingTree!: renderer.ReactTestRenderer;
    act(() => {
      entryLoadingTree = renderer.create(<CidadeDormeScreen />);
    });
    const connectingBtn = entryLoadingTree.root.findByProps({
      accessibilityLabel: 'Conectando...',
    } as any);
    expect(connectingBtn.props.accessibilityState?.disabled).toBe(true);
  });

  it('deve renderizar o Lobby, selecionar a voz do Narrador e iniciar a partida (RF18, RF19)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
    });

    const voiceFemaleChip = tree.root.findByProps({
      accessibilityLabel: 'Selecionar Voz Feminina (Líder)',
    } as any);
    await act(async () => {
      voiceFemaleChip.props.onPress();
    });
    expect(actions.handleUpdateConfig).toHaveBeenCalledWith({
      narratorVoice: 'feminina',
    });

    const startBtn = tree.root.findByProps({
      accessibilityLabel: 'Distribuir Papéis e Iniciar',
    } as any);
    await act(async () => {
      startBtn.props.onPress();
    });
    expect(actions.handleStartMatch).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar a Revelação Secreta de Papel e A Noite em Tema Escuro com veredito do Detetive (RF18, RF19)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: { ...baseRoom, phase: 'role_reveal' },
          isRoleVisible: true,
        },
        actions,
      ]);

    let roleTree!: renderer.ReactTestRenderer;
    act(() => {
      roleTree = renderer.create(<CidadeDormeScreen />);
    });

    const confirmRoleBtn = roleTree.root.findByProps({
      accessibilityLabel: 'Esconder e Estou Pronto',
    } as any);
    await act(async () => {
      confirmRoleBtn.props.onPress();
    });
    expect(actions.handleConfirmRoleReady).toHaveBeenCalledTimes(1);

    // Fase da Noite (Detetive com veredito de Assassino confirmado: oculta lista e botão manual de amanhecer)
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          isNightCardRevealed: true,
          room: {
            ...baseRoom,
            phase: 'night_detective',
            detectiveVerdict: {
              targetPlayerId: 'cd-player-2',
              targetNickname: 'Ana',
              isAssassin: true,
              roundNumber: 1,
            },
          },
        },
        actions,
      ]);

    let nightTree!: renderer.ReactTestRenderer;
    act(() => {
      nightTree = renderer.create(<CidadeDormeScreen />);
    });

    expect(
      nightTree.root.findAllByProps({
        accessibilityLabel: 'Concluir Noite e Amanhecer',
      } as any)
    ).toHaveLength(0);
    expect(
      nightTree.root.findAllByProps({
        accessibilityLabel: 'Investigar Suspeito',
      } as any)
    ).toHaveLength(0);
    expect(
      nightTree.root.findAllByProps({
        accessibilityLabel: 'Suspeito Confirmado: Ana é Assassino',
      } as any).length
    ).toBeGreaterThan(0);
  });

  const partialProgress = {
    votesCast: 0,
    aliveCount: baseRoom.players.filter((p) => p.isAlive).length,
    missingVoters: baseRoom.players
      .filter((p) => p.isAlive)
      .map((p) => ({ id: p.id, nickname: p.nickname })),
    isComplete: false,
  };

  it('deve renderizar O Dia (Boletim da Manhã, Votação Secreta e Fim de Jogo com Revanche) (RF19, RF20)', async () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          selectedVoteTargetId: 'cd-player-2',
          votingProgress: partialProgress,
          room: {
            ...baseRoom,
            phase: 'day_voting',
          },
        },
        actions,
      ]);

    let voteTree!: renderer.ReactTestRenderer;
    act(() => {
      voteTree = renderer.create(<CidadeDormeScreen />);
    });

    const castVoteBtn = voteTree.root.findByProps({
      accessibilityLabel: 'Confirmar Voto em Ana',
    } as any);
    const tallyBtn = voteTree.root.findByProps({
      accessibilityLabel: 'Apurar Votos (0/5)',
    } as any);

    await act(async () => {
      castVoteBtn.props.onPress();
      tallyBtn.props.onPress();
    });
    expect(actions.handleCastVote).toHaveBeenCalledTimes(1);
    // A tela só pede a apuração; a ViewModel decide se precisa confirmar (#192).
    expect(actions.handleRequestTallyVotes).toHaveBeenCalledTimes(1);
    expect(actions.handleTallyVotes).not.toHaveBeenCalled();

    // Com o modal aberto pela ViewModel, "Apurar agora" confirma a apuração parcial.
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          votingProgress: partialProgress,
          confirmingPartialTally: true,
          room: { ...baseRoom, phase: 'day_voting' },
        },
        actions,
      ]);
    act(() => {
      voteTree.update(<CidadeDormeScreen />);
    });
    const confirmPartialBtn = voteTree.root.findByProps({
      accessibilityLabel: 'Apurar agora',
    } as any);
    await act(async () => {
      confirmPartialBtn.props.onPress();
    });
    expect(actions.handleConfirmPartialTally).toHaveBeenCalledTimes(1);

    // Tela de Fim de Jogo (Vitória da Cidade)
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: {
            ...baseRoom,
            phase: 'finished',
            winner: 'cidade',
          },
        },
        actions,
      ]);

    let finishedTree!: renderer.ReactTestRenderer;
    act(() => {
      finishedTree = renderer.create(<CidadeDormeScreen />);
    });

    const rematchBtn = finishedTree.root.findByProps({
      accessibilityLabel: 'Jogar Novamente (Revanche)',
    } as any);
    await act(async () => {
      rematchBtn.props.onPress();
    });
    expect(actions.handleRestartMatch).toHaveBeenCalledTimes(1);
  });

  it('deve aplicar permissões estritas da RNF11 (ocultar veredito do Detetive para não-Detetives e controles do Moderador para convidados)', () => {
    const actions = createMockActions();

    // Anfitrião com papel de Cidadão NÃO pode ver o veredito do Detetive
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isCurrentPlayerHost: true,
          isNightPhase: true,
          currentPlayer: {
            ...baseRoom.players[0],
            role: 'cidadao',
          },
          room: {
            ...baseRoom,
            phase: 'night_detective',
            detectiveVerdict: {
              targetPlayerId: 'cd-player-2',
              targetNickname: 'Ana',
              isAssassin: true,
              roundNumber: 1,
            },
          },
        },
        actions,
      ]);

    let nonDetectiveNightTree!: renderer.ReactTestRenderer;
    act(() => {
      nonDetectiveNightTree = renderer.create(<CidadeDormeScreen />);
    });
    expect(
      nonDetectiveNightTree.root.findAllByProps({
        accessibilityLabel: 'Concluir Noite e Amanhecer',
      } as any)
    ).toHaveLength(0);
    expect(
      nonDetectiveNightTree.root.findAllByProps({
        accessibilityLabel: 'Suspeito Confirmado: Ana é Assassino',
      } as any)
    ).toHaveLength(0);

    // Convidado em day_debate não vê botão de iniciar votação
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isCurrentPlayerHost: false,
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: { ...baseRoom, phase: 'day_debate' },
        },
        actions,
      ]);

    let guestDebateTree!: renderer.ReactTestRenderer;
    act(() => {
      guestDebateTree = renderer.create(<CidadeDormeScreen />);
    });
    expect(
      guestDebateTree.root.findAllByProps({
        accessibilityLabel: 'Iniciar Votação Secreta',
      } as any)
    ).toHaveLength(0);

    // Convidado em vote_result não vê botão de próxima noite
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isCurrentPlayerHost: false,
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: { ...baseRoom, phase: 'vote_result' },
        },
        actions,
      ]);

    let guestVoteResultTree!: renderer.ReactTestRenderer;
    act(() => {
      guestVoteResultTree = renderer.create(<CidadeDormeScreen />);
    });
    expect(
      guestVoteResultTree.root.findAllByProps({
        accessibilityLabel: 'Iniciar Próxima Noite',
      } as any)
    ).toHaveLength(0);

    // Convidado em finished não vê botão de revanche, mas vê Trocar de Jogo
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isCurrentPlayerHost: false,
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: { ...baseRoom, phase: 'finished', winner: 'cidade' },
        },
        actions,
      ]);

    let guestFinishedTree!: renderer.ReactTestRenderer;
    act(() => {
      guestFinishedTree = renderer.create(<CidadeDormeScreen />);
    });
    expect(
      guestFinishedTree.root.findAllByProps({
        accessibilityLabel: 'Jogar Novamente (Revanche)',
      } as any)
    ).toHaveLength(0);
    expect(
      guestFinishedTree.root.findAllByProps({
        accessibilityLabel: 'Voltar aos Jogos',
      } as any).length
    ).toBeGreaterThan(0);
  });

  it('deve aplicar melhorias de IHC (#42, #43): cabeçalho contextual, aviso para convidados, opções numeradas sem A-D e filtragem de alvos', () => {
    const actions = createMockActions();

    // 1. Cabeçalho contextual por fase na TopBar limpa (Figma PG Play Expressive)
    const phaseExpectations: Array<{
      phase: CidadeDormeRoom['phase'];
      expectedText: string;
    }> = [
      { phase: 'lobby', expectedText: 'Sala de Espera' },
      { phase: 'role_reveal', expectedText: 'Seu Papel' },
      { phase: 'night_assassin', expectedText: 'Noite 1 · Assassino' },
      { phase: 'day_debate', expectedText: 'Dia 1 · Debate' },
      { phase: 'finished', expectedText: 'Fim de Jogo' },
    ];

    for (const item of phaseExpectations) {
      jest
        .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
        .mockReturnValue([
          {
            ...baseState,
            isNightPhase: item.phase.startsWith('night_'),
            room: { ...baseRoom, phase: item.phase },
          },
          actions,
        ]);
      let phaseTree!: renderer.ReactTestRenderer;
      act(() => {
        phaseTree = renderer.create(<CidadeDormeScreen />);
      });
      const texts = phaseTree.root.findAllByType('Text' as any);
      expect(texts.some((t) => t.props.children === item.expectedText)).toBe(
        true
      );
      expect(texts.some((t) => t.props.children === 'Dia 1 · Debate')).toBe(
        item.phase === 'day_debate'
      );
    }

    // 2. Aviso claro na tela de Configurações para convidados
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isCurrentPlayerHost: false,
          isLobbySettingsOpen: true,
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: { ...baseRoom, phase: 'lobby' },
        },
        actions,
      ]);
    let guestLobbyTree!: renderer.ReactTestRenderer;
    act(() => {
      guestLobbyTree = renderer.create(<CidadeDormeScreen />);
    });
    const guestLobbyTexts = guestLobbyTree.root.findAllByType('Text' as any);
    expect(
      guestLobbyTexts.some(
        (t) =>
          t.props.children ===
          'Somente Líder do PG (Moderador) altera as configurações da sala.'
      )
    ).toBe(true);

    // 3. Noite do Assassino: exclui a si mesmo e aliados em allyAssassinIds antes de confirmar
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          isNightCardRevealed: true,
          isCurrentPlayerHost: false,
          hasSubmittedNightAction: false,
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: {
            ...baseRoom,
            phase: 'night_assassin',
            allyAssassinIds: ['cd-player-3'],
            players: baseRoom.players.map((p) =>
              p.id === 'cd-player-2' ? p : { ...p, role: null }
            ),
          },
        },
        actions,
      ]);
    let assassinNightTree!: renderer.ReactTestRenderer;
    act(() => {
      assassinNightTree = renderer.create(<CidadeDormeScreen />);
    });
    const nightTargetButtons = assassinNightTree.root
      .findAllByType('Pressable' as any)
      .map((p) => String(p.props.accessibilityLabel ?? ''));
    expect(nightTargetButtons.some((l) => l.includes(': Ana'))).toBe(false);
    expect(nightTargetButtons.some((l) => l.includes(': Lucas'))).toBe(false);
    expect(
      nightTargetButtons.some((l) => l.includes(': Líder do PG'))
    ).toBe(true);

    // 3b. Após confirmar ação noturna: exibe card de confirmação explícita com "Ocultar Agora" e bloqueia reenvio (Spec 072)
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          isNightCardRevealed: true,
          isCurrentPlayerHost: false,
          hasSubmittedNightAction: true,
          confirmedNightActionLabel: 'Alvo confirmado: Líder do PG',
          currentPlayerId: 'cd-player-2',
          currentPlayer: baseRoom.players[1],
          room: {
            ...baseRoom,
            phase: 'night_assassin',
            allyAssassinIds: ['cd-player-3'],
            players: baseRoom.players.map((p) =>
              p.id === 'cd-player-2' ? p : { ...p, role: null }
            ),
          },
        },
        actions,
      ]);
    let confirmedNightTree!: renderer.ReactTestRenderer;
    act(() => {
      confirmedNightTree = renderer.create(<CidadeDormeScreen />);
    });
    const confirmedTexts = confirmedNightTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children ?? ''));
    expect(confirmedTexts).toContain('Ação Registrada');
    expect(confirmedTexts).toContain('Alvo confirmado: Líder do PG');
    expect(confirmedTexts).toContain('Ocultar Agora');

    // 4. Votação do Dia: exclui próprio jogador, usa SelectableOptionItem sem A-D e ícones corretos
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          currentPlayerId: 'cd-player-1',
          currentPlayer: baseRoom.players[0],
          room: { ...baseRoom, phase: 'day_voting' },
        },
        actions,
      ]);
    let voteDayTree!: renderer.ReactTestRenderer;
    act(() => {
      voteDayTree = renderer.create(<CidadeDormeScreen />);
    });
    const voteTexts = voteDayTree.root.findAllByType('Text' as any);
    const voteTargetButtons = voteDayTree.root
      .findAllByType('Pressable' as any)
      .map((p) => String(p.props.accessibilityLabel ?? ''));
    // Próprio jogador (Líder do PG) não aparece como candidato
    expect(voteTargetButtons.some((l) => l.includes(': Líder do PG'))).toBe(
      false
    );
    expect(voteTargetButtons.some((l) => l.includes(': Ana'))).toBe(true);
    expect(
      voteTexts.some((t) => t.props.children === 'Abster-se / Pular Voto')
    ).toBe(true);
    const voteIcons = voteDayTree.root.findAllByType(
      'MaterialCommunityIcons' as any
    );
    expect(voteIcons.some((i) => i.props.name === 'vote-outline')).toBe(true);
    expect(
      voteIcons.some((i) => i.props.name === 'hand-back-left-outline')
    ).toBe(true);
  });

  it('deve renderizar timeline, painel da cidade, barras de votação, paridade noturna (RNF11) e respeitar reduceMotion (RNF09) (#56)', async () => {
    const actions = createMockActions();

    // 1. Paridade noturna (RNF11): mesma linha do tempo, painel e legenda para quem age e quem dorme
    const nightTimeline = [
      { id: 'night' as const, label: 'Noite', isActive: true, isCompleted: false },
      { id: 'dawn' as const, label: 'Amanhecer', isActive: false, isCompleted: false },
      { id: 'debate' as const, label: 'Debate', isActive: false, isCompleted: false },
      { id: 'voting' as const, label: 'Votação', isActive: false, isCompleted: false },
    ];
    const nightRoom: CidadeDormeRoom = {
      ...baseRoom,
      phase: 'night_angel',
      currentRound: 2,
      players: baseRoom.players.map((p, idx) =>
        idx === 4 ? { ...p, isAlive: false } : p
      ),
    };

    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          currentPlayerId: 'cd-player-3',
          currentPlayer: nightRoom.players[2], // Anjo (age nesta fase)
          phaseTimeline: nightTimeline,
          aliveCount: 4,
          eliminatedCount: 1,
          room: nightRoom,
        },
        actions,
      ]);
    let angelTree!: renderer.ReactTestRenderer;
    act(() => {
      angelTree = renderer.create(<CidadeDormeScreen />);
    });

    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          currentPlayerId: 'cd-player-4',
          currentPlayer: nightRoom.players[3], // Cidadão (dorme nesta fase)
          phaseTimeline: nightTimeline,
          aliveCount: 4,
          eliminatedCount: 1,
          room: nightRoom,
        },
        actions,
      ]);
    let citizenTree!: renderer.ReactTestRenderer;
    act(() => {
      citizenTree = renderer.create(<CidadeDormeScreen />);
    });

    const angelTexts = angelTree.root.findAllByType('Text' as any).map((t) => t.props.children);
    const citizenTexts = citizenTree.root.findAllByType('Text' as any).map((t) => t.props.children);
    expect(angelTexts).toContain('Noite 2 · Anjo');
    expect(citizenTexts).toContain('Noite 2 · Anjo');
    expect(angelTexts).toContain('4 vivos');
    expect(citizenTexts).toContain('4 vivos');
    // Nenhum papel secreto aparece na tela neutra noturna
    expect(citizenTexts).not.toContain('Assassino');
    expect(citizenTexts).not.toContain('Anjo');

    // 2. Resultado da votação: barras com contagem agregada sem revelar votantes
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          phaseTimeline: [
            { id: 'night', label: 'Noite', isActive: false, isCompleted: true },
            { id: 'dawn', label: 'Amanhecer', isActive: false, isCompleted: true },
            { id: 'debate', label: 'Debate', isActive: false, isCompleted: true },
            { id: 'voting', label: 'Votação', isActive: false, isCompleted: true },
          ],
          aliveCount: 4,
          eliminatedCount: 1,
          room: {
            ...baseRoom,
            phase: 'vote_result',
            voteReport: {
              roundNumber: 1,
              eliminatedPlayerId: 'cd-player-2',
              eliminatedNickname: 'Ana',
              eliminatedRole: 'assassino',
              tieOrSkipped: false,
              voteCounts: { 'cd-player-2': 3 },
              skipCount: 1,
            },
          },
        },
        actions,
      ]);
    let voteResultTree!: renderer.ReactTestRenderer;
    act(() => {
      voteResultTree = renderer.create(<CidadeDormeScreen />);
    });
    const voteResultTexts = voteResultTree.root.findAllByType('Text' as any);
    expect(voteResultTexts.some((t) => t.props.children === '3 voto(s)')).toBe(true);
    expect(voteResultTexts.some((t) => t.props.children === '1 voto(s)')).toBe(true);

    // 3. Fim de jogo exibe ícones específicos por papel
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: {
            ...baseRoom,
            phase: 'finished',
            winner: 'cidade',
          },
        },
        actions,
      ]);
    let finishedTree!: renderer.ReactTestRenderer;
    act(() => {
      finishedTree = renderer.create(<CidadeDormeScreen />);
    });
    const finishedIcons = finishedTree.root
      .findAllByType('MaterialCommunityIcons' as any)
      .map((i) => i.props.name);
    expect(finishedIcons).toContain('incognito');
    expect(finishedIcons).toContain('shield-check');
    expect(finishedIcons).toContain('magnify');
    expect(finishedIcons).toContain('home-account');

    // 4. Com reduceMotion=true, AccessibilityInfo sincroniza e animações não são disparadas
    // A tela e o FadeThroughView leem "Reduzir movimento" (spec 040).
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          reduceMotion: true,
          isNightPhase: true,
          secondsRemaining: 5,
          room: { ...baseRoom, phase: 'night_assassin' },
        },
        actions,
      ]);

    await act(async () => {
      renderer.create(<CidadeDormeScreen />);
      await Promise.resolve();
    });

    expect(actions.handleSetReduceMotion).toHaveBeenCalledWith(true);
    expect(springSpy).not.toHaveBeenCalled();
    // Só a entrada do FadeThroughView, disparada antes de o sistema responder;
    // nenhuma animação da Cidade Dorme roda.
    expect(timingSpy).toHaveBeenCalledTimes(1);
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: tokens.semantic.motion.duration.medium })
    );
    (AccessibilityInfo.isReduceMotionEnabled as jest.Mock).mockResolvedValue(false);
  });

  it('deve garantir paridade visual estrita à noite antes do toque (RNF11, Issue #66)', () => {
    const actions = createMockActions();
    const nightTimeline = [
      { id: 'night' as const, label: 'Noite', isActive: true, isCompleted: false },
      { id: 'dawn' as const, label: 'Amanhecer', isActive: false, isCompleted: false },
      { id: 'debate' as const, label: 'Debate', isActive: false, isCompleted: false },
      { id: 'voting' as const, label: 'Votação', isActive: false, isCompleted: false },
    ];

    const nightPhases: Array<{
      phase: CidadeDormeRoom['phase'];
      actorIndex: number;
    }> = [
      { phase: 'night_assassin', actorIndex: 1 },
      { phase: 'night_angel', actorIndex: 2 },
      { phase: 'night_detective', actorIndex: 0 },
    ];

    for (const scenario of nightPhases) {
      const nightRoom: CidadeDormeRoom = {
        ...baseRoom,
        phase: scenario.phase,
        currentRound: 2,
      };
      const actor = nightRoom.players[scenario.actorIndex];
      const sleeper = nightRoom.players[3];

      jest
        .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
        .mockReturnValue([
          {
            ...baseState,
            isNightPhase: true,
            isNightCardRevealed: false,
            isCurrentPlayerHost: actor.isHost,
            currentPlayerId: actor.id,
            currentPlayer: actor,
            phaseTimeline: nightTimeline,
            room: nightRoom,
          },
          actions,
        ]);
      let actorTree!: renderer.ReactTestRenderer;
      act(() => {
        actorTree = renderer.create(<CidadeDormeScreen />);
      });

      jest
        .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
        .mockReturnValue([
          {
            ...baseState,
            isNightPhase: true,
            isNightCardRevealed: false,
            isCurrentPlayerHost: sleeper.isHost,
            currentPlayerId: sleeper.id,
            currentPlayer: sleeper,
            phaseTimeline: nightTimeline,
            room: nightRoom,
          },
          actions,
        ]);
      let sleeperTree!: renderer.ReactTestRenderer;
      act(() => {
        sleeperTree = renderer.create(<CidadeDormeScreen />);
      });

      // Antes de qualquer interação, a árvore renderizada de quem age e de quem dorme deve ser idêntica
      expect(JSON.stringify(actorTree.toJSON())).toEqual(
        JSON.stringify(sleeperTree.toJSON())
      );
    }

    // Toque em "Tocar para Consultar Turno" dispara handleToggleNightCardVisibility
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          isNightCardRevealed: false,
          currentPlayerId: baseRoom.players[3].id,
          currentPlayer: baseRoom.players[3],
          room: { ...baseRoom, phase: 'night_assassin' },
        },
        actions,
      ]);
    let beforeTapTree!: renderer.ReactTestRenderer;
    act(() => {
      beforeTapTree = renderer.create(<CidadeDormeScreen />);
    });
    const consultBtn = beforeTapTree.root.findByProps({
      accessibilityLabel: 'Consultar Meu Turno',
    } as any);
    act(() => {
      consultBtn.props.onPress();
    });
    expect(actions.handleToggleNightCardVisibility).toHaveBeenCalledTimes(1);

    // Quem dorme ao tocar vê aviso neutro + botão Ocultar tela
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          isNightCardRevealed: true,
          currentPlayerId: baseRoom.players[3].id,
          currentPlayer: baseRoom.players[3],
          room: { ...baseRoom, phase: 'night_assassin' },
        },
        actions,
      ]);
    let sleeperRevealedTree!: renderer.ReactTestRenderer;
    act(() => {
      sleeperRevealedTree = renderer.create(<CidadeDormeScreen />);
    });
    const revealedTexts = sleeperRevealedTree.root
      .findAllByType('Text' as any)
      .map((t) => t.props.children);
    expect(revealedTexts).toContain(
      'Mantenha os olhos fechados e oculte a tela para preservar o sigilo na mesa.'
    );
    const hideBtn = sleeperRevealedTree.root.findByProps({
      accessibilityLabel: 'Ocultar Tela Noturna',
    } as any);
    act(() => {
      hideBtn.props.onPress();
    });
    expect(actions.handleHideNightCard).toHaveBeenCalledTimes(1);
  });

  it('deve aplicar os ajustes visuais da noite, votação e revelação (Issue #67)', () => {
    const actions = createMockActions();

    // Em night_assassin, a tela força modo escuro (surface escura) e exibe o estado neutro sem rolagem
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          room: { ...baseRoom, phase: 'night_assassin' },
        },
        actions,
      ]);
    let nightCardTree!: renderer.ReactTestRenderer;
    act(() => {
      nightCardTree = renderer.create(<CidadeDormeScreen />);
    });
    const nightTexts = nightCardTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(nightTexts).toContain('A cidade dorme...');

    // Issue #67 Item 4: em role_reveal, "Prontos 0/5" aparece uma única vez
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: { ...baseRoom, phase: 'role_reveal' },
        },
        actions,
      ]);
    let roleRevealTree!: renderer.ReactTestRenderer;
    act(() => {
      roleRevealTree = renderer.create(<CidadeDormeScreen />);
    });
    const roleTexts = roleRevealTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(roleTexts.filter((txt) => txt.includes('Prontos'))).toHaveLength(1);
    expect(roleTexts).toContain('Sigilo Individual');

    // Em vote_result, o card de resultado exibe a tag "Eliminado no Voto" com ícone gavel
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          room: {
            ...baseRoom,
            phase: 'vote_result',
            voteReport: {
              roundNumber: 1,
              eliminatedPlayerId: 'cd-player-2',
              eliminatedNickname: 'Ana',
              eliminatedRole: 'assassino',
              tieOrSkipped: false,
              voteCounts: { 'cd-player-2': 3 },
              skipCount: 1,
            },
          },
        },
        actions,
      ]);
    let voteResultIconTree!: renderer.ReactTestRenderer;
    act(() => {
      voteResultIconTree = renderer.create(<CidadeDormeScreen />);
    });
    const voteResultTexts = voteResultIconTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(voteResultTexts).toContain('Eliminado no Voto');
    expect(voteResultTexts).toContain('Ana foi eliminado!');
  });

  it('força modo claro fora da Noite e modo escuro na Noite mesmo com sistema em dark, mantendo entrada e retorno ao sistema em dark', () => {
    (useColorScheme as jest.Mock).mockReturnValue('dark');
    const actions = createMockActions();
    const vmSpy = jest.spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel');

    let observedRootTokens!: AppTokens;
    const RootProbe = () => {
      observedRootTokens = useTheme();
      return null;
    };

    const renderWithRoot = (
      showScreen: boolean,
      treeRef?: renderer.ReactTestRenderer
    ): renderer.ReactTestRenderer => {
      const element = (
        <ThemeProvider>
          <RootProbe />
          {showScreen ? <CidadeDormeScreen /> : null}
        </ThemeProvider>
      );
      if (treeRef) {
        act(() => {
          treeRef.update(element);
        });
        return treeRef;
      }
      let created!: renderer.ReactTestRenderer;
      act(() => {
        created = renderer.create(element);
      });
      return created;
    };

    // 1. Entrada (room: null) acompanha o sistema operacional em modo escuro
    vmSpy.mockReturnValue([{ ...baseState, room: null }, actions]);
    const entryTree = renderWithRoot(true);
    expect(observedRootTokens).toBe(darkTokens);
    const entrySurface = entryTree.root.findByProps({
      testID: 'fade-through-view',
    } as any);
    expect(StyleSheet.flatten(entrySurface.props.style).backgroundColor).toBe(
      darkTokens.semantic.color.surface
    );
    const entryTexts = entryTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(entryTexts).toContain('Identificação na Sala');

    // 2. Todas as fases fora da Noite forçam modo claro (tokens) na sala e no ThemeProvider raiz
    const nonNightPhases: CidadeDormeRoom['phase'][] = [
      'lobby',
      'role_reveal',
      'day_debate',
      'day_voting',
      'vote_result',
      'finished',
    ];
    for (const phase of nonNightPhases) {
      const roomForPhase: CidadeDormeRoom = {
        ...baseRoom,
        phase,
        dawnReport:
          phase === 'day_debate'
            ? {
                roundNumber: 1,
                attackedPlayerId: 'cd-player-4',
                attackedNickname: 'Beatriz',
                eliminatedPlayerId: null,
                eliminatedNickname: null,
                eliminatedRole: null,
                savedByAngel: true,
              }
            : null,
        voteReport:
          phase === 'vote_result'
            ? {
                roundNumber: 1,
                eliminatedPlayerId: null,
                eliminatedNickname: null,
                eliminatedRole: null,
                tieOrSkipped: true,
                voteCounts: {},
                skipCount: 2,
              }
            : null,
        winner: phase === 'finished' ? 'cidade' : null,
      };
      vmSpy.mockReturnValue([
        {
          ...baseState,
          isNightPhase: false,
          room: roomForPhase,
        },
        actions,
      ]);

      const phaseTree = renderWithRoot(true);
      expect(observedRootTokens).toBe(tokens);
      const animatedRootView = phaseTree.root.findAllByType('View' as any)[1]; // [0] é o FadeThroughView
      expect(
        StyleSheet.flatten(animatedRootView.props.style).backgroundColor
      ).toBe(tokens.semantic.color.surface);

      const summaryCards = phaseTree.root.findAllByProps({
        accessibilityRole: 'summary',
      } as any);
      if (summaryCards.length > 0) {
        expect(
          StyleSheet.flatten(summaryCards[0].props.style).backgroundColor
        ).toBe(tokens.component.card.bg);
      }

      if (phase === 'day_debate') {
        const playersChip = phaseTree.root.findByProps({
          accessibilityLabel: 'Ver jogadores na roda (5 vivos)',
        } as any);
        expect(playersChip).toBeTruthy();
        const debateTitle = phaseTree.root.findByProps({
          children: 'Debate Presencial na Roda',
        } as any);
        expect(StyleSheet.flatten(debateTitle.props.style).color).toBe(
          tokens.semantic.color.onSurface
        );
      }
    }

    // 3. Transição contínua na mesma montagem sob sistema 'dark':
    // lobby (light) -> night_assassin (dark) -> day_debate (light) -> night_angel (dark) -> finished (light)
    const sequence: Array<{
      phase: CidadeDormeRoom['phase'];
      isNightPhase: boolean;
      expectedTokens: AppTokens;
    }> = [
      { phase: 'lobby', isNightPhase: false, expectedTokens: tokens },
      { phase: 'night_assassin', isNightPhase: true, expectedTokens: darkTokens },
      { phase: 'day_debate', isNightPhase: false, expectedTokens: tokens },
      { phase: 'night_angel', isNightPhase: true, expectedTokens: darkTokens },
      { phase: 'finished', isNightPhase: false, expectedTokens: tokens },
    ];

    let transitionTree: renderer.ReactTestRenderer | undefined;
    for (const step of sequence) {
      vmSpy.mockReturnValue([
        {
          ...baseState,
          reduceMotion: true,
          isNightPhase: step.isNightPhase,
          room: {
            ...baseRoom,
            phase: step.phase,
            winner: step.phase === 'finished' ? 'cidade' : null,
          },
        },
        actions,
      ]);

      transitionTree = renderWithRoot(true, transitionTree);
      expect(observedRootTokens).toBe(step.expectedTokens);

      const animatedRootView = transitionTree.root.findAllByType('View' as any)[1]; // [0] é o FadeThroughView
      expect(
        StyleSheet.flatten(animatedRootView.props.style).backgroundColor
      ).toBe(step.expectedTokens.semantic.color.surface);

      if (step.phase === 'night_assassin' || step.phase === 'night_angel') {
        const nightHeaderText = transitionTree.root.findByProps({
          children: step.phase === 'night_assassin' ? 'Noite 1 · Assassino' : 'Noite 1 · Anjo',
        } as any);
        expect(StyleSheet.flatten(nightHeaderText.props.style).color).toBe(
          darkTokens.semantic.color.onSurface
        );
      } else if (step.phase === 'day_debate') {
        const dayHeaderText = transitionTree.root.findByProps({
          children: 'Dia 1 · Debate',
        } as any);
        expect(StyleSheet.flatten(dayHeaderText.props.style).color).toBe(
          tokens.semantic.color.onSurface
        );
      }
    }

    // 4. Ao sair/desmontar a tela do Cidade Dorme, o ThemeProvider raiz volta para 'dark' (sistema)
    renderWithRoot(false, transitionTree);
    expect(observedRootTokens).toBe(darkTokens);
  });

  it('deve abrir e fechar o modal de jogadores da roda e a tela de Configurações do Lobby (Spec 048)', () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          room: { ...baseRoom, phase: 'night_assassin' },
        },
        actions,
      ]);

    let nightTree!: renderer.ReactTestRenderer;
    act(() => {
      nightTree = renderer.create(<CidadeDormeScreen />);
    });
    const playersChip = nightTree.root.findByProps({
      accessibilityLabel: 'Ver jogadores na roda (5 vivos)',
    } as any);
    act(() => {
      playersChip.props.onPress();
    });
    expect(actions.handleOpenPlayersModal).toHaveBeenCalledTimes(1);

    // Modal aberto renderiza jogadores vivos e fecha ao pressionar Fechar
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isPlayersModalVisible: true,
          room: { ...baseRoom, phase: 'day_debate' },
        },
        actions,
      ]);
    let modalTree!: renderer.ReactTestRenderer;
    act(() => {
      modalTree = renderer.create(<CidadeDormeScreen />);
    });
    const closeModalBtn = modalTree.root.findByProps({
      accessibilityLabel: 'Fechar',
    } as any);
    act(() => {
      closeModalBtn.props.onPress();
    });
    expect(actions.handleClosePlayersModal).toHaveBeenCalledTimes(1);

    // Engrenagem no Lobby abre Configurações e pinCopied exibe feedback Copiado!
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          pinCopied: true,
          room: { ...baseRoom, phase: 'lobby' },
        },
        actions,
      ]);
    let lobbyTree!: renderer.ReactTestRenderer;
    act(() => {
      lobbyTree = renderer.create(<CidadeDormeScreen />);
    });
    const cogBtn = lobbyTree.root.findByProps({
      accessibilityLabel: 'Configurar regras da partida',
    } as any);
    act(() => {
      cogBtn.props.onPress();
    });
    expect(actions.handleOpenLobbySettings).toHaveBeenCalledTimes(1);
    const lobbyTexts = lobbyTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(lobbyTexts).toContain('Copiado!');

    // Tela de Configurações aberta renderiza parâmetros e botão de fechar
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isLobbySettingsOpen: true,
          room: { ...baseRoom, phase: 'lobby' },
        },
        actions,
      ]);
    let settingsTree!: renderer.ReactTestRenderer;
    act(() => {
      settingsTree = renderer.create(<CidadeDormeScreen />);
    });
    const settingsTexts = settingsTree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(settingsTexts).toContain('Configurações');
  });

  it('deve renderizar TopBar compacta sem quebra de linha em Sair, título da fase e 5 vivos (#145)', () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: true,
          room: { ...baseRoom, phase: 'night_detective' },
        },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
    });

    const exitButton = tree.root
      .findAllByProps({
        accessibilityLabel: 'Sair',
      } as any)
      .find((node) => node.props.hitSlop !== undefined);
    expect(exitButton?.props.hitSlop).toBe(tokens.component.button.compact.hitSlop);

    const playersChip = tree.root
      .findAllByProps({
        accessibilityLabel: 'Ver jogadores na roda (5 vivos)',
      } as any)
      .find((node) => node.props.hitSlop !== undefined);
    expect(playersChip?.props.hitSlop).toBe(tokens.component.chip.compact.hitSlop);

    const exitText = tree.root.findByProps({ children: 'Sair' } as any);
    expect(exitText.props.numberOfLines).toBe(1);

    const aliveText = tree.root.findByProps({ children: '5 vivos' } as any);
    expect(aliveText.props.numberOfLines).toBe(1);

    const phaseTitle = tree.root.findByProps({
      children: 'Noite 1 · Detetive',
    } as any);
    expect(phaseTitle.props.numberOfLines).toBe(1);
    expect(phaseTitle.props.ellipsizeMode).toBe('tail');
  });

  it('deve tratar o teclado com behavior padding e rolagem persistente (Issue #159)', () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([baseState, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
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

  it('deve exibir "Nenhuma vítima foi escolhida a tempo" no Boletim do Amanhecer e o FeedbackBanner individual quando o turno expira (Issue #193 / Spec 072)', () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          isNightPhase: false,
          missedNightActionNotice:
            'O tempo do seu turno de Assassino esgotou antes da confirmação do alvo.',
          room: {
            ...baseRoom,
            phase: 'day_debate',
            narratorCaption:
              'A cidade acorda! Todos podem abrir os olhos. Nenhuma vítima foi escolhida a tempo durante a noite.',
            dawnReport: {
              roundNumber: 1,
              attackedPlayerId: null,
              attackedNickname: null,
              savedByAngel: false,
              eliminatedPlayerId: null,
              eliminatedNickname: null,
              eliminatedRole: null,
            },
          },
        },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children ?? ''));
    expect(texts).toContain('Nenhuma vítima foi escolhida a tempo');
    expect(
      texts.some((t) =>
        t.includes('O tempo do seu turno de Assassino esgotou')
      )
    ).toBe(true);
  });

  it('deve exibir redação unificada no ConfirmModal de saída da sala (Issue #202 / Spec 075)', () => {
    const actions = createMockActions();
    jest
      .spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel')
      .mockReturnValue([
        {
          ...baseState,
          confirmingExit: true,
          isNightPhase: true,
          exitConfirmDescription: '',
        },
        actions,
      ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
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
    jest.spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'lobby',
          hostId: 'cd-player-2',
          players: baseRoom.players.map((p) => ({
            ...p,
            isHost: p.id === 'cd-player-2',
          })),
        },
        currentPlayerId: 'cd-player-3',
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
      tree = renderer.create(<CidadeDormeScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Líder do PG saiu da sala e Ana assumiu a moderação.');
    expect(texts).toContain(
      'Aguardando Ana (Moderador) distribuir os papéis secretos da partida.'
    );
  });

  it('deve exibir voteOutcomeSummary real na fase vote_result sem o texto genérico anterior (Issue #199)', () => {
    const actions = createMockActions();
    jest.spyOn(cidadeDormeVmModule, 'useCidadeDormeViewModel').mockReturnValue([
      {
        ...baseState,
        room: {
          ...baseRoom,
          phase: 'vote_result',
          voteReport: {
            roundNumber: 1,
            eliminatedPlayerId: null,
            eliminatedNickname: null,
            eliminatedRole: null,
            tieOrSkipped: true,
            voteCounts: { 'cd-player-1': 1, 'cd-player-2': 1 },
            skipCount: 0,
          },
        },
        voteOutcomeSummary:
          'Houve empate entre Moderador e Ana (1 voto cada). 3 de 5 jogadores não votaram.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CidadeDormeScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((t) => String(t.props.children));
    expect(texts).toContain(
      'Houve empate entre Moderador e Ana (1 voto cada). 3 de 5 jogadores não votaram.'
    );
    expect(texts).not.toContain(
      'Houve empate ou maioria em Pular Voto na cidade.'
    );
  });
});
