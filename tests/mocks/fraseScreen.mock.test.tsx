import React from 'react';
import renderer, { act } from 'react-test-renderer';
import FraseScreen from '@/view/frase';
import type {
  FraseActions,
  FraseState,
} from '@/viewmodel/useFraseViewModel';

const mockUseFraseViewModel = jest.fn();

jest.mock('@/viewmodel/useFraseViewModel', () => {
  const actual = jest.requireActual('@/viewmodel/useFraseViewModel');
  return {
    ...actual,
    useFraseViewModel: () => mockUseFraseViewModel(),
  };
});

const createMockActions = (): FraseActions => ({
  setReduceMotion: jest.fn(),
  reloadTeams: jest.fn(async () => {}),
  togglePack: jest.fn(),
  dismissPackWarning: jest.fn(),
  selectTranslation: jest.fn(),
  selectDuration: jest.fn(),
  selectPhrasesPerTeam: jest.fn(),
  startMatch: jest.fn(async () => {}),
  startTurn: jest.fn(),
  selectBlank: jest.fn(),
  setAnswer: jest.fn(),
  revealHint: jest.fn(),
  submitAnswers: jest.fn(),
  nextTurn: jest.fn(async () => {}),
  restartMatch: jest.fn(),
  requestExit: jest.fn(),
  cancelExit: jest.fn(),
  confirmExit: jest.fn(),
  goToTeams: jest.fn(),
  goToScoreboard: jest.fn(),
  dismissError: jest.fn(),
  dismissOfflineNotice: jest.fn(),
  cancelRequest: jest.fn(),
  retryRequest: jest.fn(async () => {}),
});

const baseState = (): FraseState => ({
  reduceMotion: false,
  preGameStep: null,
  loading: false,
  loadError: null,
  isLoadingVisible: false,
  isSlow: false,
  canRetry: false,
  error: null,
  errorVisualKind: null,
  inlineErrorVisualKind: null,
  offlineNotice: null,
  phase: 'setup',
  teams: [
    { id: 't1', name: 'Alfa', score: 0 },
    { id: 't2', name: 'Beta', score: 0 },
  ],
  availablePacks: ['Ditados Populares', 'Evangelhos'],
  packWarning: null,
  selectedPacks: ['Evangelhos'],
  hasBiblePack: true,
  translationId: 'por_onbv',
  durationSeconds: 45,
  phrasesPerTeam: 3,
  phrases: [],
  currentPhraseIndex: 0,
  currentPhrase: null,
  currentTeam: null,
  secondsRemaining: 45,
  activeBlankIndex: 1,
  answersByIndex: {},
  usedHint: false,
  hints: [],
  results: [],
  turnPoints: 0,
  sessionScoresByTeamId: {},
  exitConfirmVisible: false,
});

describe('FraseScreen (Mocks)', () => {
  it('renderiza estado de carregamento', () => {
    mockUseFraseViewModel.mockReturnValue([
      { ...baseState(), loading: true },
      createMockActions(),
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(texts).toContain('Carregando frases...');
  });

  it('renderiza erro de validação e estado de preparação', () => {
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        packWarning: 'Mantenha pelo menos 1 pacote selecionado.',
      },
      createMockActions(),
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(texts).toContain('Preparar Partida');
    expect(
      texts.some(
        (text) =>
          typeof text === 'string' &&
          text.includes('escolhe a palavra correta entre as opções (A–D)')
      )
    ).toBe(true);
    expect(texts).toContain(
      'Mantenha pelo menos 1 pacote selecionado.'
    );
    expect(texts).toContain('Nova Bíblia Viva (NBV)');
    expect(texts).toContain('Bíblia Livre');
  });

  it('renderiza fase de jogo com opções A-D, dica 50/50 e botão Conferir', () => {
    const actions = createMockActions();
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        phase: 'playing',
        currentTeam: { id: 't1', name: 'Alfa', score: 0 },
        currentPhrase: {
          id: 'verse-php-4-13',
          pack: 'Cartas de Paulo',
          textWithBlanks: 'Tudo posso naquele que me ______ (1).',
          fullText: 'Tudo posso naquele que me fortalece.',
          blanks: [
            {
              index: 1,
              answer: 'fortalece',
              options: ['sustenta', 'fortalece', 'ilumina', 'acompanha'],
            },
          ],
          reference: 'Filipenses 4:13',
          translation: 'Bíblia Livre',
        },
        phrases: [
          {
            id: 'verse-php-4-13',
            pack: 'Cartas de Paulo',
            textWithBlanks: 'Tudo posso naquele que me ______ (1).',
            fullText: 'Tudo posso naquele que me fortalece.',
            blanks: [
              {
                index: 1,
                answer: 'fortalece',
                options: ['sustenta', 'fortalece', 'ilumina', 'acompanha'],
              },
            ],
            reference: 'Filipenses 4:13',
            translation: 'Bíblia Livre',
          },
        ],
        usedHint: true,
        hints: [
          {
            index: 1,
            maskedWord: 'F _ _ _ _ _ _ _ _',
            eliminatedOptions: ['sustenta', 'ilumina'],
          },
        ],
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(texts).toContain('Tudo posso naquele que me ______ (1).');
    expect(texts).toContain('fortalece');

    const optionB = tree.root.findByProps({
      accessibilityLabel: 'Opção B: fortalece',
    } as any);
    act(() => {
      optionB.props.onPress();
    });
    expect(actions.setAnswer).toHaveBeenCalledWith(1, 'fortalece');

    const conferirBtn = tree.root.findByProps({
      accessibilityLabel: 'Conferir',
    } as any);
    act(() => {
      conferirBtn.props.onPress();
    });
    expect(actions.submitAnswers).toHaveBeenCalledTimes(1);
  });

  it('renderiza conferência com referência revelada e sem botão Aceitar mesmo assim', () => {
    const actions = createMockActions();
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        phase: 'review',
        currentTeam: { id: 't1', name: 'Alfa', score: 0 },
        currentPhrase: {
          id: 'verse-php-4-13',
          pack: 'Cartas de Paulo',
          textWithBlanks: 'Tudo posso naquele que me ______ (1).',
          fullText: 'Tudo posso naquele que me fortalece.',
          blanks: [
            {
              index: 1,
              answer: 'fortalece',
              options: ['sustenta', 'fortalece', 'ilumina', 'acompanha'],
            },
          ],
          reference: 'Filipenses 4:13',
          translation: 'Bíblia Livre',
        },
        results: [
          {
            index: 1,
            userAnswer: 'ajuda',
            expectedAnswer: 'fortalece',
            isCorrect: false,
            pointsAwarded: 0,
          },
        ],
        turnPoints: 0,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Filipenses 4:13 · Bíblia Livre');
    expect(texts).toContain('Palavra correta: fortalece');
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Aceitar mesmo assim' } as any)
    ).toHaveLength(0);
  });

  it('esconde versão bíblica, referência e tradução com Ditados Populares (#235)', () => {
    const saying = {
      id: 'saying-caca-com-gato',
      pack: 'Ditados Populares' as const,
      textWithBlanks: 'Quem não tem cão caça com ______ (1).',
      fullText: 'Quem não tem cão caça com gato.',
      blanks: [
        { index: 1, answer: 'gato', options: ['rede', 'gato', 'isca', 'arco'] },
      ],
    };
    const neutralState = (): FraseState => ({
      ...baseState(),
      selectedPacks: ['Ditados Populares'],
      hasBiblePack: false,
      currentTeam: { id: 't1', name: 'Alfa', score: 0 },
      phrases: [saying],
      currentPhrase: saying,
    });
    const renderTexts = (state: FraseState) => {
      mockUseFraseViewModel.mockReturnValue([state, createMockActions()]);
      let tree!: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(<FraseScreen />);
      });
      return tree.root
        .findAllByType('Text' as any)
        .map((n) => n.props.children);
    };

    const setup = renderTexts(neutralState());
    expect(setup).toContain('Ditados Populares');
    expect(setup).not.toContain('Versão Bíblica');

    const handoff = renderTexts({ ...neutralState(), phase: 'handoff' });
    expect(handoff).toContain('Pacote: Ditados Populares · Tempo: 45s');

    const playing = renderTexts({ ...neutralState(), phase: 'playing' });
    expect(playing).toContain('Ditados Populares');
    expect(playing.join(' ')).not.toContain('Referência oculta');

    const review = renderTexts({ ...neutralState(), phase: 'review' });
    expect(review).toContain('Quem não tem cão caça com gato.');
    expect(review.join(' ')).not.toContain('undefined');
  });

  it('destaca a palavra selecionada dentro da passagem e ordena placar na conclusão', () => {
    const actions = createMockActions();
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        phase: 'playing',
        currentTeam: { id: 't1', name: 'Equipe com Nome Muito Longo no PG', score: 0 },
        currentPhrase: {
          id: 'verse-php-4-13',
          pack: 'Cartas de Paulo',
          textWithBlanks: 'Tudo posso naquele que me ______ (1).',
          fullText: 'Tudo posso naquele que me fortalece.',
          blanks: [
            {
              index: 1,
              answer: 'fortalece',
              options: ['sustenta', 'fortalece', 'ilumina', 'acompanha'],
            },
          ],
          reference: 'Filipenses 4:13',
          translation: 'Nova Bíblia Viva (NBV)',
        },
        answersByIndex: { 1: 'fortalece' },
      },
      actions,
    ]);

    let playingTree!: renderer.ReactTestRenderer;
    act(() => {
      playingTree = renderer.create(<FraseScreen />);
    });
    const playingTexts = playingTree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(playingTexts).toContain('fortalece (1)');

    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        phase: 'finished',
        teams: [
          { id: 't1', name: 'Alfa', score: 10 },
          { id: 't2', name: 'Beta Campeã', score: 25 },
        ],
        sessionScoresByTeamId: { t1: 10, t2: 25 },
      },
      actions,
    ]);

    let finishedTree!: renderer.ReactTestRenderer;
    act(() => {
      finishedTree = renderer.create(<FraseScreen />);
    });
    const finishedTexts = finishedTree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    // #248: cada linha mostra posição, nome e pontos da partida separados.
    const summaries = finishedTree.root
      .findAllByProps({ accessibilityRole: 'summary' } as any)
      .filter((n) => typeof n.type === 'string')
      .map((n) => n.props.accessibilityLabel);
    expect(summaries).toEqual([
      '1º lugar, líder: Beta Campeã, 25 pontos',
      '2º lugar: Alfa, 10 pontos',
    ]);
    expect(finishedTexts).toContain('+25');
    expect(finishedTexts).toContain('+10');
  });

  it('renderiza estado padronizado de equipes insuficientes com Voltar aos Jogos', () => {
    const actions = createMockActions();
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        teams: [{ id: 't1', name: 'Alfa', score: 0 }],
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Equipes Insuficientes');

    const teamsBtn = tree.root.findByProps({
      accessibilityLabel: 'Cadastrar Equipes',
    });
    const backBtn = tree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    });

    act(() => {
      teamsBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.goToTeams).toHaveBeenCalled();
    expect(actions.confirmExit).toHaveBeenCalled();
  });

  it('renderiza ErrorStateCard em loadError mesmo com teams vazio e FeedbackBanner para offlineNotice', () => {
    const actions = createMockActions();
    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        teams: [],
        loadError: 'Falha ao acessar o armazenamento das equipes.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<FraseScreen />);
    });

    const texts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(texts).toContain('Falha ao acessar o armazenamento das equipes.');
    expect(texts).not.toContain('Equipes Insuficientes');

    const retryBtn = tree.root.findByProps({
      accessibilityLabel: 'Tentar novamente',
    });
    const backBtn = tree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    });
    act(() => {
      retryBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.reloadTeams).toHaveBeenCalledTimes(1);
    expect(actions.confirmExit).toHaveBeenCalledTimes(1);

    mockUseFraseViewModel.mockReturnValue([
      {
        ...baseState(),
        phase: 'handoff',
        currentTeam: { id: 't1', name: 'Alfa', score: 0 },
        phrases: [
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
        ],
        offlineNotice: 'Sem conexão com a tradução online; partida iniciada no catálogo offline Bíblia Livre.',
      },
      actions,
    ]);
    act(() => {
      tree.update(<FraseScreen />);
    });
    const handoffTexts = tree.root
      .findAllByType('Text' as any)
      .map((n) => n.props.children);
    expect(handoffTexts).toContain(
      'Sem conexão com a tradução online; partida iniciada no catálogo offline Bíblia Livre.'
    );
  });
});
