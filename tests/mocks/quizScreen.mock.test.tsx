import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { tokens } from '@/view/theme';
import QuizRoute from '@/app/quiz';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { GameCard } from '@/view/components/gameCard';
import { QuizQuestionCard } from '@/view/components/quizQuestionCard';
import QuizScreen from '@/view/quiz';
import * as quizVmModule from '@/viewmodel/useQuizViewModel';
import type { QuizActions, QuizState } from '@/viewmodel/useQuizViewModel';

const createMockActions = (): QuizActions => ({
  handleSetReduceMotion: jest.fn(),
  handleSelectDifficulty: jest.fn(async () => {}),
  handleStartTurn: jest.fn(),
  handleSelectOption: jest.fn(async () => {}),
  handleTick: jest.fn(),
  handleNextQuestion: jest.fn(),
  handleSelectDuration: jest.fn(),
  handleSelectQuestionCount: jest.fn(),
  handleToggleCategory: jest.fn(async () => {}),
  handleRequestExit: jest.fn(),
  handleCancelExit: jest.fn(),
  handleConfirmExit: jest.fn(),
  handleGoToScoreboard: jest.fn(),
  handleGoToTeams: jest.fn(),
  handleRetry: jest.fn(async () => {}),
  handleDismissInlineError: jest.fn(),
  handleDismissCategoryWarning: jest.fn(),
  handleDismissDifficultyWarning: jest.fn(),
});

const baseState: QuizState = {
  reduceMotion: false,
  difficulty: 'misto',
  preGameStep: null,
  phase: 'pass-turn',
  teams: [
    { id: 't1', name: 'Tribo de Judá', score: 0 },
    { id: 't2', name: 'Leões da Fé', score: 0 },
  ],
  currentTeamIndex: 0,
  currentTeam: { id: 't1', name: 'Tribo de Judá', score: 0 },
  currentQuestionIndex: 0,
  totalQuestions: 4,
  isLastQuestion: false,
  questionsPerTeam: 2,
  configuredQuestionCount: 5,
  availableQuestionCounts: [5, 10],
  questionCountNotice: null,
  currentQuestion: {
    id: 'q1',
    question: 'Quem construiu a arca sob instrução de Deus?',
    category: 'Bíblico',
    difficulty: 'facil',
    correctKey: 'B',
    explanation: 'Noé construiu a arca conforme narrado em Gênesis 6.',
    options: [
      { key: 'A', text: 'Moisés' },
      { key: 'B', text: 'Noé' },
      { key: 'C', text: 'Abraão' },
      { key: 'D', text: 'Davi' },
    ],
  },
  availableCategories: ['Ciência', 'Bíblico'],
  selectedCategories: ['Bíblico', 'Ciência'],
  selectedOptionKey: null,
  isCorrect: null,
  answerOutcome: null,
  correctOption: { key: 'B', text: 'Noé' },
  secondsRemaining: 20,
  turnDurationSeconds: 20,
  turnScoreDelta: 0,
  confirmingExit: false,
  loading: false,
  error: null,
  errorVisualKind: null,
  inlineError: null,
  inlineErrorVisualKind: null,
  categoryWarning: null,
  difficultyWarning: null,
};

describe('QuizScreen — Testes de Tela com Mocks de ViewModel (UC04)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve reexportar a tela corretamente na rota fina src/app/quiz.tsx', () => {
    expect(QuizRoute).toBe(QuizScreen);
  });

  it('deve renderizar o estado de carregamento (loading)', () => {
    jest.useFakeTimers();
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, loading: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });
    // O texto de carregamento só aparece após motion.duration.medium (#114, spec 040).
    act(() => {
      jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(
      texts.some((t) => t.props.children === 'Carregando perguntas do Quiz Relâmpago...')
    ).toBe(true);
    jest.useRealTimers();
  });

  it('deve renderizar Equipes Insuficientes apenas quando houver menos de 2 equipes sem falha de carregamento', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        teams: [],
        error: null,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const configBtn = tree.root.findByProps({
      accessibilityLabel: 'Configurar Equipes',
    });
    expect(configBtn).toBeDefined();

    const backBtn = tree.root.findByProps({
      accessibilityLabel: 'Voltar aos Jogos',
    });
    expect(backBtn).toBeDefined();

    act(() => {
      configBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.handleGoToTeams).toHaveBeenCalled();
    expect(actions.handleConfirmExit).toHaveBeenCalled();
  });

  it('deve renderizar ErrorStateCard em falha de carregamento mesmo com teams vazio sem exibir Equipes Insuficientes', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        teams: [],
        error: 'Não foi possível ler as equipes salvas.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any).map((t) => t.props.children);
    expect(texts).toContain('Não foi possível ler as equipes salvas.');
    expect(texts).not.toContain('Equipes Insuficientes');

    const retryBtn = tree.root.findByProps({ accessibilityLabel: 'Tentar novamente' });
    const backBtn = tree.root.findByProps({ accessibilityLabel: 'Voltar aos Jogos' });
    act(() => {
      retryBtn.props.onPress();
      backBtn.props.onPress();
    });
    expect(actions.handleRetry).toHaveBeenCalledTimes(1);
    expect(actions.handleConfirmExit).toHaveBeenCalledTimes(1);
  });

  it('deve exibir FeedbackBanner para inlineError e difficultyWarning no Quiz', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        inlineError: 'Erro ao registrar a resposta desta pergunta.',
        difficultyWarning: 'Nenhuma pergunta neste nível de dificuldade para os pacotes escolhidos.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any).map((t) => t.props.children);
    expect(texts).toContain('Erro ao registrar a resposta desta pergunta.');
    expect(texts).toContain(
      'Nenhuma pergunta neste nível de dificuldade para os pacotes escolhidos.'
    );
  });

  it('deve renderizar a fase de confirmação de saída (confirmingExit)', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, confirmingExit: true }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const stayBtn = tree.root.findByProps({
      accessibilityLabel: 'Continuar Jogando',
    });
    expect(stayBtn).toBeDefined();

    const confirmExitBtn = tree.root.findByProps({
      accessibilityLabel: 'Confirmar Saída',
    });
    expect(confirmExitBtn).toBeDefined();

    act(() => {
      stayBtn.props.onPress();
      confirmExitBtn.props.onPress();
    });
    expect(actions.handleCancelExit).toHaveBeenCalled();
    expect(actions.handleConfirmExit).toHaveBeenCalled();
  });

  it('deve renderizar a fase pass-turn com nome da equipe e botão Estou Pronto!', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, phase: 'pass-turn' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => t.props.children === 'Tribo de Judá')).toBe(true);

    const readyBtn = tree.root.findByProps({
      accessibilityLabel: 'Estou Pronto!',
    });
    act(() => {
      readyBtn.props.onPress();
    });
    expect(actions.handleStartTurn).toHaveBeenCalled();

    const biblicoChip = tree.root.findByProps({
      accessibilityLabel: 'Pacote Bíblico',
    });
    act(() => {
      biblicoChip.props.onPress();
    });
    expect(actions.handleToggleCategory).toHaveBeenCalledWith('Bíblico');
  });

  it('deve renderizar a fase playing com as alternativas de A a D e acionar handleSelectOption', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, phase: 'playing' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const optB = tree.root.findByProps({
      accessibilityLabel: 'Alternativa B: Noé',
    });
    expect(optB).toBeDefined();

    act(() => {
      optB.props.onPress();
    });
    expect(actions.handleSelectOption).toHaveBeenCalledWith('B');
  });

  it('deve mostrar "Pergunta X/Y" na tag do card da pergunta, sem repetir no topo nem mostrar categoria e pontos', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, phase: 'playing' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    expect(tree.root.findAllByType(GameCard)).toHaveLength(0);
    const card = tree.root.findByType(QuizQuestionCard);
    expect(card.props.progressLabel).toBe('Pergunta 1/4');
    const tags = tree.root
      .findAllByType(ExpressiveTag)
      .map((tag) => tag.props.label);
    // Só a tag do próprio card; o topo fica apenas com a equipe.
    expect(tags.filter((label) => label === 'Pergunta 1/4')).toHaveLength(1);
    expect(tags).toContain('Tribo de Judá');
    const texts = tree.root
      .findAllByType('Text' as any)
      .map((text) => text.props.children);
    expect(texts).not.toContain('Bíblico · +10 pts');
    expect(texts).not.toContain(
      'Toque na alternativa correta antes que o tempo acabe.'
    );
  });

  it('deve abrir o modal sobreposto na fase answered com resposta correta, explicação e botão Próxima Pergunta sem empurrar o layout (#91)', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'answered',
        selectedOptionKey: 'B',
        isCorrect: true,
        answerOutcome: 'correct',
        turnScoreDelta: 10,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const modals = tree.root.findAllByType('Modal' as any);
    expect(modals).toHaveLength(1);

    const modalTexts = modals[0].findAllByType('Text' as any);
    expect(
      modalTexts.some((t) => t.props.children === 'Resposta Correta! (+10 pts)')
    ).toBe(true);
    expect(
      modalTexts.some((t) => t.props.children === 'B · Noé')
    ).toBe(true);
    expect(
      modalTexts.some(
        (t) => t.props.children === 'Noé construiu a arca conforme narrado em Gênesis 6.'
      )
    ).toBe(true);

    // O ScrollView principal da tela não deve conter o título do feedback empurrando as alternativas
    const mainScrollView = tree.root.findAllByType('ScrollView' as any)[0];
    const mainTexts = mainScrollView.findAllByType('Text' as any);
    expect(
      mainTexts.some((t) => t.props.children === 'Resposta Correta! (+10 pts)')
    ).toBe(false);

    const nextBtn = modals[0].findByProps({
      accessibilityLabel: 'Próxima Pergunta',
    });
    act(() => {
      nextBtn.props.onPress();
    });
    expect(actions.handleNextQuestion).toHaveBeenCalled();
  });

  it('deve exibir erro no modal sobreposto e ocultar o modal de resposta se confirmingExit estiver ativo (#91)', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'answered',
        selectedOptionKey: 'A',
        isCorrect: false,
        answerOutcome: 'wrong',
        turnScoreDelta: 0,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const wrongTexts = tree.root.findAllByType('Text' as any);
    expect(
      wrongTexts.some((t) => t.props.children === 'Não foi dessa vez... (0 pts)')
    ).toBe(true);
    expect(
      wrongTexts.some((t) => t.props.children === 'B · Noé')
    ).toBe(true);

    // Com confirmingExit ativo, apenas o ConfirmModal fica aberto (evita conflito de 2 Modals nativos)
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'answered',
        selectedOptionKey: 'A',
        isCorrect: false,
        answerOutcome: 'wrong',
        confirmingExit: true,
      },
      actions,
    ]);

    act(() => {
      tree.update(<QuizScreen />);
    });

    const modals = tree.root.findAllByType('Modal' as any);
    expect(modals).toHaveLength(1);
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Próxima Pergunta' })
    ).toHaveLength(0);
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Confirmar Saída' })
    ).toBeDefined();
  });

  it('deve desativar quantidades de perguntas que o pacote não cumpre', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const chip = (label: string) =>
      tree.root.findAll(
        (node) => node.props.accessibilityLabel === label && node.props.disabled !== undefined
      )[0];
    expect(chip('10 perguntas').props.disabled).toBe(false);
    expect(chip('15 perguntas, indisponível no pacote atual').props.disabled).toBe(true);
  });

  it('mantém visível a quantidade salva mesmo quando o pacote não a cumpre', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      { ...baseState, configuredQuestionCount: 15 },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const saved = tree.root.findAll(
      (node) =>
        node.props.accessibilityLabel === '15 perguntas, indisponível no pacote atual' &&
        node.props.disabled !== undefined
    )[0];
    expect(saved.props.selected).toBe(true);
    expect(saved.props.disabled).toBe(false);
  });

  it('deve trocar o botão para Ver Resultado na última pergunta', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        phase: 'answered',
        currentQuestionIndex: 3,
        isLastQuestion: true,
        selectedOptionKey: 'B',
        isCorrect: true,
        answerOutcome: 'correct',
        turnScoreDelta: 10,
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Próxima Pergunta' })
    ).toHaveLength(0);
    const resultBtn = tree.root.findByProps({
      accessibilityLabel: 'Ver Resultado',
    });
    act(() => {
      resultBtn.props.onPress();
    });
    expect(actions.handleNextQuestion).toHaveBeenCalled();
  });

  it('deve renderizar a fase finished com botão para ir ao placar final', () => {
    const actions = createMockActions();
    jest
      .spyOn(quizVmModule, 'useQuizViewModel')
      .mockReturnValue([{ ...baseState, phase: 'finished' }, actions]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const scoreboardBtn = tree.root.findByProps({
      accessibilityLabel: 'Ir para o Placar Final',
    });
    act(() => {
      scoreboardBtn.props.onPress();
    });
    expect(actions.handleGoToScoreboard).toHaveBeenCalled();
  });

  it('deve repassar os parâmetros e exibir o aviso de perguntas por equipe (RF29)', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      {
        ...baseState,
        questionCountNotice: 'Serão 4 perguntas, 2 por equipe, para todas responderem a mesma quantidade.',
      },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const chip30 = tree.root.findAllByProps({ accessibilityLabel: '30 segundos por pergunta' })[0];
    const chip10 = tree.root.findAllByProps({ accessibilityLabel: '10 perguntas' })[0];
    act(() => {
      chip30.props.onPress();
      chip10.props.onPress();
    });
    expect(actions.handleSelectDuration).toHaveBeenCalledWith(30);
    expect(actions.handleSelectQuestionCount).toHaveBeenCalledWith(10);

    const texts = tree.root.findAllByType('Text' as any);
    expect(texts.some((t) => String(t.props.children).includes('2 por equipe'))).toBe(true);
  });

  it('deve exibir a fileira Nível de dificuldade nos parâmetros e acionar handleSelectDifficulty (RF29, Spec 042)', () => {
    const actions = createMockActions();
    jest.spyOn(quizVmModule, 'useQuizViewModel').mockReturnValue([
      { ...baseState, difficulty: 'misto' },
      actions,
    ]);

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<QuizScreen />);
    });

    const misto = tree.root.findAllByProps({ accessibilityLabel: 'Nível Misto' })[0];
    expect(misto.props.selected).toBe(true);
    act(() => {
      tree.root.findAllByProps({ accessibilityLabel: 'Nível Médio' })[0].props.onPress();
    });
    expect(actions.handleSelectDifficulty).toHaveBeenCalledWith('medio');
  });
});
