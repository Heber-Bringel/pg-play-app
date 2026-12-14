import React from 'react';
import renderer, { act } from 'react-test-renderer';
import * as ReactNative from 'react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import ForcaRoute from '@/app/forca';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { HangmanFigure } from '@/view/components/hangmanFigure';
import { LetterKey } from '@/view/components/letterKey';
import ForcaScreen from '@/view/forca';
import { darkTokens, ThemeProvider, tokens } from '@/view/theme';
import * as forcaVmModule from '@/viewmodel/useForcaViewModel';
import type { ForcaActions, ForcaState } from '@/viewmodel/useForcaViewModel';

const createMockActions = (): ForcaActions => ({
  handleSetReduceMotion: jest.fn(),
  handleSelectDifficulty: jest.fn(async () => {}),
  handleStartMatch: jest.fn(),
  handleStartTurn: jest.fn(),
  handleGuessLetter: jest.fn(async () => {}),
  handleRequestSwapWord: jest.fn(),
  handleCancelSwapWord: jest.fn(),
  handleConfirmSwapWord: jest.fn(),
  handleNextWord: jest.fn(),
  handleSelectAttempts: jest.fn(async () => {}),
  handleSelectRounds: jest.fn(async () => {}),
  handleToggleCategory: jest.fn(async () => {}),
  handleRequestExit: jest.fn(),
  handleCancelExit: jest.fn(),
  handleConfirmExit: jest.fn(),
  handleGoToTeams: jest.fn(),
  handleGoToScoreboard: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleDismissInlineError: jest.fn(),
  handleDismissCategoryWarning: jest.fn(),
  handleDismissDifficultyWarning: jest.fn(),
});

const baseState: ForcaState = {
  reduceMotion: false,
  difficulty: 'misto',
  preGameStep: null,
  phase: 'setup',
  teams: [
    { id: 't1', name: 'Tribo de Judá', score: 30 },
    { id: 't2', name: 'Leões da Fé', score: 10 },
  ],
  sortedTeams: [
    { id: 't1', name: 'Tribo de Judá', score: 30 },
    { id: 't2', name: 'Leões da Fé', score: 10 },
  ],
  currentTeamIndex: 0,
  currentTeam: { id: 't1', name: 'Tribo de Judá', score: 30 },
  nextTeamName: 'Leões da Fé',
  isLastTurn: false,
  currentRound: 1,
  totalRounds: 3,
  maxAttempts: 5,
  remainingAttempts: 5,
  availableCategories: ['Animais', 'Bíblico'],
  selectedCategories: ['Bíblico'],
  currentPuzzle: {
    id: 'f1',
    word: 'COMUNHÃO',
    hint: 'Propósito essencial de um Pequeno Grupo (PG)',
    category: 'Bíblico',
    difficulty: 'medio',
  },
  remainingPuzzlesCount: 10,
  guessedLetters: ['A', 'C'],
  maskedWord: [
    { original: 'C', normalized: 'C', revealed: true, isSpecial: false },
    { original: 'O', normalized: 'O', revealed: false, isSpecial: false },
    { original: 'M', normalized: 'M', revealed: false, isSpecial: false },
    { original: 'U', normalized: 'U', revealed: false, isSpecial: false },
    { original: 'N', normalized: 'N', revealed: false, isSpecial: false },
    { original: 'H', normalized: 'H', revealed: false, isSpecial: false },
    { original: 'Ã', normalized: 'A', revealed: true, isSpecial: false },
    { original: 'O', normalized: 'O', revealed: false, isSpecial: false },
  ],
  wordWon: false,
  wordLost: false,
  earnedPoints: 0,
  bonusPoints: 0,
  confirmingExit: false,
  confirmingSwap: false,
  remainingSwapsForCurrentTeam: 1,
  canSwapWord: true,
  loading: false,
  error: null,
  errorVisualKind: null,
  inlineError: null,
  inlineErrorVisualKind: null,
  categoryWarning: null,
  difficultyWarning: null,
};

describe('ForcaScreen — Testes de Tela com Mocks de ViewModel (UC05)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve reexportar a tela corretamente na rota fina src/app/forca.tsx', () => {
    expect(ForcaRoute).toBe(ForcaScreen);
  });

  it('deve renderizar o estado de carregamento (loading) centralizado com padding e gap do tema (#97)', () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(forcaVmModule, 'useForcaViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    act(() => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });

    const surfacePending = tree.root.findByProps({
      testID: 'fade-through-view-pending',
    } as any);
    expect(StyleSheet.flatten(surfacePending.props.style).backgroundColor).toBe(
      tokens.semantic.color.surface
    );

    const root = tree.root.findByProps({
      accessibilityLabel: 'Carregando Arena do Jogo da Forca',
    } as any);
    expect(root).toBeDefined();
    const flattened = StyleSheet.flatten(root.props.style);
    expect(flattened).toMatchObject({
      flex: 1,
      padding: tokens.semantic.space.lg,
      gap: tokens.semantic.space.md,
      justifyContent: 'center',
    });
    jest.useRealTimers();
  });

  it('deve renderizar o ErrorStateCard com espaçamento centerScreen, tentar novamente e voltar aos jogos', () => {
    const actions = createMockActions();
    jest
      .spyOn(forcaVmModule, 'useForcaViewModel')
      .mockReturnValue([{ ...baseState, error: 'Falha de conexão com os temas.' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const surfaceError = tree.root.findByProps({
      testID: 'fade-through-view',
    } as any);
    expect(StyleSheet.flatten(surfaceError.props.style).backgroundColor).toBe(
      tokens.semantic.color.surface
    );

    const errorCard = tree.root.findByProps({
      testID: 'forca-error-card',
    } as any);
    const alertRegion = errorCard.findByProps({
      accessibilityRole: 'alert',
    } as any);
    expect(alertRegion.props.accessibilityLiveRegion).toBe('assertive');
    expect(StyleSheet.flatten(errorCard.parent?.props.style)).toMatchObject({
      flex: 1,
      padding: tokens.semantic.space.lg,
      gap: tokens.semantic.space.md,
      justifyContent: 'center',
    });

    const retryBtn = tree.root.findByProps({
      accessibilityLabel: 'Tentar novamente',
    } as any);
    const backBtn = tree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    } as any);
    act(() => {
      retryBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.handleRetry).toHaveBeenCalledTimes(1);
    expect(actions.handleConfirmExit).toHaveBeenCalledTimes(1);
  });

  it('deve renderizar FeedbackBanner para inlineError e difficultyWarning no Jogo da Forca', () => {
    const actions = createMockActions();
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        inlineError: 'Não foi possível salvar a pontuação desta rodada.',
        difficultyWarning: 'Nenhuma palavra neste nível de dificuldade para os pacotes escolhidos.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Não foi possível salvar a pontuação desta rodada.');
    expect(texts).toContain(
      'Nenhuma palavra neste nível de dificuldade para os pacotes escolhidos.'
    );
  });

  it('deve renderizar o estado de equipes insuficientes com espaçamento centerScreen nos temas Claro e Escuro (#97)', () => {
    const actions = createMockActions();
    jest
      .spyOn(forcaVmModule, 'useForcaViewModel')
      .mockReturnValue([{ ...baseState, teams: [] }, actions]);

    (useColorScheme as jest.Mock).mockReturnValue('light');
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <ForcaScreen />
        </ThemeProvider>
      );
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'Equipes Insuficientes')).toBe(true);

    const surfaceLight = tree.root.findByProps({
      testID: 'fade-through-view',
    } as any);
    expect(StyleSheet.flatten(surfaceLight.props.style).backgroundColor).toBe(
      tokens.semantic.color.surface
    );

    const containerLight = tree.root.findByProps({
      accessibilityLabel: 'Aviso de equipes insuficientes no Jogo da Forca',
    } as any);
    expect(StyleSheet.flatten(containerLight.props.style)).toMatchObject({
      flex: 1,
      padding: tokens.semantic.space.lg,
      gap: tokens.semantic.space.md,
      justifyContent: 'center',
    });

    const teamsBtn = tree.root.findByProps({
      accessibilityLabel: 'Cadastrar Equipes',
    } as any);
    const backBtn = tree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    } as any);
    act(() => {
      teamsBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.handleGoToTeams).toHaveBeenCalledTimes(1);
    expect(actions.handleConfirmExit).toHaveBeenCalledTimes(1);

    // Verifica também no Tema Escuro
    (useColorScheme as jest.Mock).mockReturnValue('dark');
    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <ForcaScreen />
        </ThemeProvider>
      );
    });
    const surfaceDark = tree.root.findByProps({
      testID: 'fade-through-view',
    } as any);
    expect(StyleSheet.flatten(surfaceDark.props.style).backgroundColor).toBe(
      darkTokens.semantic.color.surface
    );

    const containerDark = tree.root.findByProps({
      accessibilityLabel: 'Aviso de equipes insuficientes no Jogo da Forca',
    } as any);
    expect(StyleSheet.flatten(containerDark.props.style)).toMatchObject({
      flex: 1,
      padding: darkTokens.semantic.space.lg,
      gap: darkTokens.semantic.space.md,
      justifyContent: 'center',
    });
    (useColorScheme as jest.Mock).mockReturnValue('light');
  });

  it('deve renderizar as fases setup, pass-turn, playing, word-result, finished e ações de jogo (#111)', () => {
    const actions = createMockActions();
    const spy = jest.spyOn(forcaVmModule, 'useForcaViewModel');

    // 0. setup (Pacotes + Começar Partida)
    spy.mockReturnValue([{ ...baseState, phase: 'setup', confirmingExit: true }, actions]);
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const biblicoChip = tree.root.findByProps({ accessibilityLabel: 'Pacote Bíblico' } as any);
    act(() => {
      biblicoChip.props.onPress();
    });
    expect(actions.handleToggleCategory).toHaveBeenCalledWith('Bíblico');

    const startMatchBtn = tree.root.findByProps({ accessibilityLabel: 'Começar Partida' } as any);
    act(() => {
      startMatchBtn.props.onPress();
    });
    expect(actions.handleStartMatch).toHaveBeenCalledTimes(1);

    // 1. pass-turn (handoff limpo)
    spy.mockReturnValue([{ ...baseState, phase: 'pass-turn' }, actions]);
    act(() => {
      tree.update(<ForcaScreen />);
    });

    const readyBtn = tree.root.findByProps({ accessibilityLabel: 'Estou Pronto!' } as any);
    act(() => {
      readyBtn.props.onPress();
    });
    expect(actions.handleStartTurn).toHaveBeenCalledTimes(1);

    // 2. playing com botão ícone Trocar palavra e ConfirmModal de troca
    spy.mockReturnValue([
      { ...baseState, phase: 'playing', confirmingSwap: true },
      actions,
    ]);
    act(() => {
      tree.update(<ForcaScreen />);
    });

    const swapIconBtn = tree.root.findByProps({ accessibilityLabel: 'Trocar palavra' } as any);
    act(() => {
      swapIconBtn.props.onPress();
    });
    expect(actions.handleRequestSwapWord).toHaveBeenCalledTimes(1);

    const confirmSwapBtn = tree.root.findByProps({
      accessibilityLabel: 'Trocar Palavra (1 restante)',
    } as any);
    act(() => {
      confirmSwapBtn.props.onPress();
    });
    expect(actions.handleConfirmSwapWord).toHaveBeenCalledTimes(1);

    // 3. word-result vitória com Placar Parcial e CTA com próxima equipe
    spy.mockReturnValue([
      {
        ...baseState,
        phase: 'word-result',
        wordWon: true,
        earnedPoints: 40,
        bonusPoints: 10,
      },
      actions,
    ]);
    act(() => {
      tree.update(<ForcaScreen />);
    });

    const resultTexts = tree.root.findAllByType('Text' as any);
    expect(resultTexts.some((t) => t.props.children === 'Placar Parcial')).toBe(true);
    expect(resultTexts.some((t) => t.props.children === '+40 pts')).toBe(true);
    expect(resultTexts.some((t) => t.props.children === 'Líder')).toBe(false);
    expect(resultTexts.some((t) => t.props.children === 'Palavra Descoberta!')).toBe(true);
    expect(
      tree.root.findByProps({
        accessibilityLabel: baseState.currentPuzzle?.word,
      } as any)
    ).toBeDefined();

    const nextWordBtn = tree.root.findByProps({
      accessibilityLabel: 'Passar para Leões da Fé',
    } as any);
    act(() => {
      nextWordBtn.props.onPress();
    });
    expect(actions.handleNextWord).toHaveBeenCalledTimes(1);

    // 4. word-result derrota exibe HangmanFigure completo (6/6) e palavra revelada
    spy.mockReturnValue([
      {
        ...baseState,
        phase: 'word-result',
        wordWon: false,
        wordLost: true,
        isLastTurn: true,
        nextTeamName: null,
      },
      actions,
    ]);
    act(() => {
      tree.update(<ForcaScreen />);
    });
    expect(
      tree.root.findByProps({ testID: 'hangman-figure' } as any)
    ).toBeDefined();
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Ver Placar Final' } as any)
    ).toBeDefined();

    // 5. finished
    spy.mockReturnValue([{ ...baseState, phase: 'finished' }, actions]);
    act(() => {
      tree.update(<ForcaScreen />);
    });

    const scoreboardBtn = tree.root.findByProps({
      accessibilityLabel: 'Ir para o Placar Final',
    } as any);
    act(() => {
      scoreboardBtn.props.onPress();
    });
    expect(actions.handleGoToScoreboard).toHaveBeenCalledTimes(1);
  });

  it('deve calcular a quantidade de teclas da row responsivamente usando useWindowDimensions', () => {
    const actions = createMockActions();
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'playing',
        currentPuzzle: { id: 'f1', word: 'TESTE', hint: 'Dica', category: 'Bíblico', difficulty: 'facil' },
        guessedLetters: [],
        maskedWord: [
          { original: 'T', normalized: 'T', revealed: false, isSpecial: false },
          { original: 'E', normalized: 'E', revealed: false, isSpecial: false },
        ],
      },
      actions,
    ]);

    // Teste com largura padrão (360)
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });
    const keys = tree.root.findAllByType(LetterKey);
    expect(keys.length).toBe(26);

    // Teste com largura maior (tablet - 768)
    const dimSpy = jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      width: 768,
      height: 1024,
      scale: 1,
      fontScale: 1,
    });

    act(() => {
      tree.update(<ForcaScreen />);
    });
    const tabletKeys = tree.root.findAllByType(LetterKey);
    expect(tabletKeys.length).toBe(26);

    dimSpy.mockRestore();
  });

  it('deve exibir os Parâmetros da Partida na fase setup e ocultá-los no pass-turn (RF29, #111)', () => {
    const actions = createMockActions();
    const spy = jest
      .spyOn(forcaVmModule, 'useForcaViewModel')
      .mockReturnValue([{ ...baseState, phase: 'setup' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const chip8 = tree.root.findAllByProps({ accessibilityLabel: '8 tentativas por palavra' })[0];
    const chip1 = tree.root.findAllByProps({ accessibilityLabel: '1 palavra por equipe' })[0];
    act(() => {
      chip8.props.onPress();
      chip1.props.onPress();
    });
    expect(actions.handleSelectAttempts).toHaveBeenCalledWith(8);
    expect(actions.handleSelectRounds).toHaveBeenCalledWith(1);

    spy.mockReturnValue([{ ...baseState, phase: 'pass-turn', currentRound: 1 }, actions]);
    act(() => {
      tree.update(<ForcaScreen />);
    });
    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'Tentativas por palavra')).toBe(false);
  });

  it('deve agrupar palavras compostas por espaço, renderizar hífen sem sublinhado e expor accessibilityLabel dinâmico (RF28, RNF06)', () => {
    const actions = createMockActions();
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'playing',
        currentPuzzle: {
          id: 'forca-ibge-pais-624',
          word: 'GUINÉ-BISSAU',
          hint: 'País do Oeste da África',
          category: 'Países e Cidades' as const,
          difficulty: 'medio',
        },
        guessedLetters: ['G'],
        maskedWord: [
          { original: 'G', normalized: 'G', revealed: true, isSpecial: false },
          { original: 'U', normalized: 'U', revealed: false, isSpecial: false },
          { original: '-', normalized: '-', revealed: true, isSpecial: true },
          { original: ' ', normalized: ' ', revealed: true, isSpecial: true },
          { original: 'B', normalized: 'B', revealed: false, isSpecial: false },
        ],
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const slotsContainer = tree.root.findByProps({
      accessibilityLabel: 'Palavra secreta: G, lacuna, hífen, espaço, lacuna',
    } as any);
    expect(slotsContainer).toBeDefined();

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === '-')).toBe(true);
  });

  it('deve exibir HangmanFigure na fase playing e ocultar a tag numérica redundante (#107)', () => {
    const actions = createMockActions();
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'playing',
        maxAttempts: 6,
        remainingAttempts: 4,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const figure = tree.root.findByProps({
      testID: 'hangman-figure',
    } as any);
    expect(figure.props.accessibilityLabel).toBe(
      'Progresso da forca: 2 de 6 erros, 4 tentativas restantes'
    );

    const oldTagMatches = tree.root.findAllByProps({
      accessibilityLabel: '4 tentativas restantes',
    } as any);
    expect(oldTagMatches).toHaveLength(0);
  });

  it('deve exibir a fileira Nível de dificuldade e acionar handleSelectDifficulty (RF29, Spec 042)', () => {
    const actions = createMockActions();
    jest
      .spyOn(forcaVmModule, 'useForcaViewModel')
      .mockReturnValue([{ ...baseState, phase: 'setup', difficulty: 'facil' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const facil = tree.root.findAllByProps({ accessibilityLabel: 'Nível Fácil' })[0];
    const misto = tree.root.findAllByProps({ accessibilityLabel: 'Nível Misto' })[0];
    expect(facil.props.selected).toBe(true);
    expect(misto.props.selected).toBe(false);
    act(() => {
      tree.root.findAllByProps({ accessibilityLabel: 'Nível Difícil' })[0].props.onPress();
    });
    expect(actions.handleSelectDifficulty).toHaveBeenCalledWith('dificil');
  });

  it('deve renderizar nome de equipe longo no ArenaTopBar sem sobrepor Sair na fase playing (#138/#158)', () => {
    const actions = createMockActions();
    const longTeamName =
      'Os Mensageiros da Esperança e Comunhão do Pequeno Grupo';
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'playing',
        currentTeam: { id: 't1', name: longTeamName, score: 30 },
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });

    const center = tree.root.find(
      (node) => node.props.testID === 'arena-top-bar-center'
    );
    const centerStyle = StyleSheet.flatten(center.props.style);
    expect(centerStyle.position).not.toBe('absolute');
    expect(centerStyle).toMatchObject({
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    });

    const titleNode = tree.root.find(
      (node) => node.props.children === longTeamName
    );
    expect(titleNode.props.numberOfLines).toBe(1);
    expect(titleNode.props.ellipsizeMode).toBe('tail');

    const exitBtn = tree.root.find(
      (node) =>
        node.props.accessibilityLabel === 'Sair' &&
        typeof node.props.onPress === 'function'
    );
    const swapBtn = tree.root.find(
      (node) =>
        node.props.accessibilityLabel === 'Trocar palavra' &&
        typeof node.props.onPress === 'function'
    );
    act(() => {
      exitBtn.props.onPress();
      swapBtn.props.onPress();
    });
    expect(actions.handleRequestExit).toHaveBeenCalledTimes(1);
    expect(actions.handleRequestSwapWord).toHaveBeenCalledTimes(1);
  });

  it('deve aplicar tokens de componente nas bordas de vitória e derrota do resultado (#176)', () => {
    const actions = createMockActions();
    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'word-result',
        wordWon: true,
        wordLost: false,
      },
      actions,
    ]);

    let winTree!: renderer.ReactTestRenderer;
    act(() => {
      winTree = renderer.create(
        <ThemeProvider>
          <ForcaScreen />
        </ThemeProvider>
      );
    });

    const hasBorderColor = (tree: renderer.ReactTestRenderer, expected: string) =>
      tree.root.findAll((node) => {
        const flat = StyleSheet.flatten(node.props?.style);
        return flat?.borderColor === expected;
      }).length > 0;

    expect(hasBorderColor(winTree, tokens.component.card.borderSuccess)).toBe(true);

    jest.spyOn(forcaVmModule, 'useForcaViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'word-result',
        wordWon: false,
        wordLost: true,
      },
      actions,
    ]);

    let lossTree!: renderer.ReactTestRenderer;
    act(() => {
      lossTree = renderer.create(
        <ThemeProvider>
          <ForcaScreen />
        </ThemeProvider>
      );
    });

    expect(hasBorderColor(lossTree, tokens.component.card.borderError)).toBe(true);
  });

  it('deve centralizar ExpressiveTag em pass-turn/playing, compactar palavra de 9 letras e evitar quebra no resultado (#172)', () => {
    const actions = createMockActions();
    const indonesiaPuzzle = {
      id: 'forca-indonesia',
      word: 'INDONÉSIA',
      hint: 'País do Sudeste Asiático',
      category: 'Países e Cidades' as const,
      difficulty: 'medio' as const,
    };
    const indonesiaMasked = 'INDONÉSIA'.split('').map((ch) => ({
      original: ch,
      normalized: ch === 'É' ? 'E' : ch,
      revealed: false,
      isSpecial: false,
    }));

    const spy = jest.spyOn(forcaVmModule, 'useForcaViewModel');

    // 1. pass-turn: tag Passa-Celular centralizada
    spy.mockReturnValue([
      { ...baseState, phase: 'pass-turn', currentRound: 1, totalRounds: 1 },
      actions,
    ]);
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForcaScreen />);
    });
    const passTag = tree.root.findByType(ExpressiveTag);
    expect(passTag.props.align).toBe('center');

    // 2. playing com INDONÉSIA (9 letras): tag centralizada e slots em modo compacto
    spy.mockReturnValue([
      {
        ...baseState,
        phase: 'playing',
        maxAttempts: 6,
        remainingAttempts: 6,
        currentPuzzle: indonesiaPuzzle,
        maskedWord: indonesiaMasked,
      },
      actions,
    ]);
    act(() => {
      tree.update(<ForcaScreen />);
    });
    const categoryTag = tree.root.findByType(ExpressiveTag);
    expect(categoryTag.props.align).toBe('center');

    // 3. word-result derrota com INDONÉSIA: linha única sem quebra, HangmanFigure compacto e borda card.borderError
    spy.mockReturnValue([
      {
        ...baseState,
        phase: 'word-result',
        wordWon: false,
        wordLost: true,
        maxAttempts: 6,
        remainingAttempts: 0,
        currentPuzzle: indonesiaPuzzle,
      },
      actions,
    ]);
    act(() => {
      tree.update(<ForcaScreen />);
    });

    const tags = tree.root.findAllByType(ExpressiveTag);
    expect(tags.every((t) => t.props.align === 'center')).toBe(true);

    const figure = tree.root.findByType(HangmanFigure);
    expect(figure.props.compact).toBe(true);

    const wordContainer = tree.root.findAllByProps({
      accessibilityLabel: 'INDONÉSIA',
    } as any)[0];
    const singleLineRows = wordContainer.findAll(
      (node) => StyleSheet.flatten(node.props?.style)?.flexWrap === 'nowrap'
    );
    expect(singleLineRows.length).toBeGreaterThan(0);

    const heroCardsWithErrorBorder = tree.root.findAll(
      (node) => {
        const flat = StyleSheet.flatten(node.props?.style);
        return (
          flat?.borderColor === tokens.component.card.borderError &&
          flat?.borderRadius === tokens.component.card.radius
        );
      }
    );
    expect(heroCardsWithErrorBorder.length).toBeGreaterThan(0);
  });
});
