import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  gameFeedbackUseCases,
  pgPlayUseCases,
} from '@/di/container';
import type {
  QuizCategory,
  QuizOptionItem,
  QuizOptionKey,
  QuizQuestion,
} from '@/model/entities/arenaChallenge';
import {
  DIFFICULTY_FILTER_OPTIONS,
  DIFFICULTY_LABELS,
  type DifficultyFilter,
} from '@/model/entities/difficulty';
import {
  DEFAULT_MATCH_SETTINGS,
  type QuizDurationOption,
  type QuizQuestionCountOption,
  type QuizSettings,
} from '@/model/entities/matchSettings';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';

export type QuizPhase = 'pass-turn' | 'playing' | 'answered' | 'finished';

export type QuizAnswerOutcome = 'correct' | 'wrong' | 'timeout';

export type DifficultyChip = { value: DifficultyFilter; label: string };

/** Chips da fileira "Nível de dificuldade" (RF29, Spec 042). */
export const DIFFICULTY_CHIPS: readonly DifficultyChip[] = DIFFICULTY_FILTER_OPTIONS.map(
  (value) => ({ value, label: DIFFICULTY_LABELS[value] })
);

export type { QuizDurationOption, QuizQuestionCountOption } from '@/model/entities/matchSettings';

export type QuizState = {
  reduceMotion: boolean;
  preGameStep: PreGameCountdownStep | null;
  phase: QuizPhase;
  teams: Team[];
  currentTeamIndex: number;
  currentTeam: Team | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  isLastQuestion: boolean;
  questionsPerTeam: number;
  configuredQuestionCount: QuizQuestionCountOption;
  availableQuestionCounts: QuizQuestionCountOption[];
  questionCountNotice: string | null;
  currentQuestion: QuizQuestion | null;
  availableCategories: QuizCategory[];
  selectedCategories: QuizCategory[];
  selectedOptionKey: QuizOptionKey | null;
  isCorrect: boolean | null;
  answerOutcome: QuizAnswerOutcome | null;
  correctOption: QuizOptionItem | null;
  secondsRemaining: number;
  turnDurationSeconds: QuizDurationOption;
  turnScoreDelta: number;
  confirmingExit: boolean;
  loading: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  inlineError: string | null;
  inlineErrorVisualKind: ErrorVisualKind | null;
  categoryWarning: string | null;
  difficultyWarning: string | null;
  difficulty: DifficultyFilter;
};

export type QuizActions = {
  handleSetReduceMotion: (enabled: boolean) => void;
  handleStartTurn: () => void;
  handleSelectOption: (key: QuizOptionKey) => Promise<void>;
  handleTick: () => void;
  handleNextQuestion: () => void;
  handleSelectDuration: (seconds: QuizDurationOption) => Promise<void>;
  handleSelectQuestionCount: (count: QuizQuestionCountOption) => Promise<void>;
  handleSelectDifficulty: (difficulty: DifficultyFilter) => Promise<void>;
  handleToggleCategory: (category: QuizCategory) => Promise<void>;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleConfirmExit: () => void;
  handleGoToScoreboard: () => void;
  handleGoToTeams: () => void;
  handleDismissInlineError: () => void;
  handleDismissCategoryWarning: () => void;
  handleDismissDifficultyWarning: () => void;
  handleRetry: () => Promise<void>;
};

/** Embaralha (Fisher–Yates) sem mutar a lista original; `randomFn` injetável para testes. */
export function shuffleDeck<T>(items: T[], randomFn: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function useQuizViewModel(
  useCase: IPgPlayUseCases = pgPlayUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  randomFn: () => number = Math.random,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [QuizState, QuizActions] {
  const router = useRouter();
  const randomFnRef = useRef(randomFn);
  randomFnRef.current = randomFn;

  const [phase, setPhase] = useState<QuizPhase>('pass-turn');
  const [teams, setTeams] = useState<Team[]>([]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState<number>(0);
  const [availableCategories] = useState<QuizCategory[]>(() =>
    contentPacks.listCategories('quiz')
  );
  const [selectedCategories, setSelectedCategories] =
    useState<QuizCategory[]>(availableCategories);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(
    DEFAULT_MATCH_SETTINGS.quiz.difficulty
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [selectedOptionKey, setSelectedOptionKey] = useState<QuizOptionKey | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [answerOutcome, setAnswerOutcome] = useState<QuizAnswerOutcome | null>(null);
  const [turnScoreDelta, setTurnScoreDelta] = useState<number>(0);
  const [turnDurationSeconds, setTurnDurationSeconds] = useState<QuizDurationOption>(
    DEFAULT_MATCH_SETTINGS.quiz.durationSeconds
  );
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    DEFAULT_MATCH_SETTINGS.quiz.durationSeconds
  );

  // Feedback tátil do cronômetro (issue #77): a regra de quando vibrar fica
  // no GameFeedbackUseCases; aqui só informamos o segundo anterior e o atual.
  const [reduceMotion, setReduceMotionState] = useState<boolean>(false);
  const previousSecondsRef = useRef<number>(secondsRemaining);

  useEffect(() => {
    const previousSeconds = previousSecondsRef.current;
    previousSecondsRef.current = secondsRemaining;
    // Mudar só o reduceMotion repete o mesmo segundo, e o UseCase ignora.
    void gameFeedback
      .notifyTimerTick(previousSeconds, secondsRemaining, {
        reduceMotion,
      })
      .catch(() => {});
  }, [secondsRemaining, reduceMotion, gameFeedback]);

  const handleSetReduceMotion = useCallback((enabled: boolean) => {
    setReduceMotionState(enabled);
  }, []);
  const [configuredQuestionCount, setConfiguredQuestionCount] =
    useState<QuizQuestionCountOption>(
      DEFAULT_MATCH_SETTINGS.quiz.questionCount
    );
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [categoryWarning, setCategoryWarning] = useState<string | null>(null);
  const [difficultyWarning, setDifficultyWarning] = useState<string | null>(null);

  const loadData = useCallback(
    async (categoriesToLoad: QuizCategory[]) => {
      setLoading(true);
      setError(null);
      setErrorVisualKind(null);
      setInlineError(null);
      setInlineErrorVisualKind(null);
      setCategoryWarning(null);
      setDifficultyWarning(null);
      try {
        const [loadedTeams, settings] = await Promise.all([
          useCase.listTeams(),
          useCase.getMatchSettings(),
        ]);
        setDifficulty(settings.quiz.difficulty);
        setTurnDurationSeconds(settings.quiz.durationSeconds);
        setSecondsRemaining(settings.quiz.durationSeconds);
        setConfiguredQuestionCount(settings.quiz.questionCount);

        if (loadedTeams.length < 2) {
          setTeams(loadedTeams);
          setPhase('pass-turn');
          return;
        }

        const loadedQuestions = await useCase.listQuizQuestions(
          categoriesToLoad,
          settings.quiz.difficulty
        );

        if (loadedQuestions.length === 0) {
          setTeams(loadedTeams);
          setError('Nenhuma pergunta encontrada para os temas selecionados.');
          setErrorVisualKind('validation');
          return;
        }

        setTeams(loadedTeams);
        setQuestions(shuffleDeck(loadedQuestions, randomFnRef.current));
        setCurrentTeamIndex(0);
        setCurrentQuestionIndex(0);
        setSelectedOptionKey(null);
        setIsCorrect(null);
        setAnswerOutcome(null);
        setTurnScoreDelta(0);
        setPhase('pass-turn');
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError('Não foi possível inicializar a Arena de Quiz. Tente novamente.');
          setErrorVisualKind('generic');
        }
      } finally {
        setLoading(false);
      }
    },
    [useCase]
  );

  useEffect(() => {
    void loadData(availableCategories);
  }, [availableCategories, loadData]);

  const currentTeam: Team | null = teams[currentTeamIndex] ?? null;
  const currentQuestion: QuizQuestion | null = questions[currentQuestionIndex] ?? null;
  const correctOption: QuizOptionItem | null = currentQuestion
    ? (currentQuestion.options.find((opt) => opt.key === currentQuestion.correctKey) ?? null)
    : null;

  const handleTick = useCallback(() => {
    setSecondsRemaining((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    // O cronômetro pausa enquanto a confirmação de saída está aberta.
    if (phase !== 'playing' || confirmingExit) {
      return undefined;
    }
    const timerId = setInterval(() => {
      handleTick();
    }, 1000);
    return () => clearInterval(timerId);
  }, [phase, confirmingExit, handleTick]);

  useEffect(() => {
    if (phase === 'playing' && !confirmingExit && secondsRemaining <= 0) {
      setPhase('answered');
      setIsCorrect(false);
      setAnswerOutcome('timeout');
      setTurnScoreDelta(0);
    }
  }, [phase, confirmingExit, secondsRemaining]);

  // Contagem pré-jogo "3, 2, 1, VAI!" (issue #99): a pergunta só abre no fim.
  const [preGameStep, setPreGameStep] = useState<PreGameCountdownStep | null>(null);
  const cancelPreGameRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      cancelPreGameRef.current?.();
    },
    []
  );

  const beginTurn = useCallback(() => {
    setSelectedOptionKey(null);
    setIsCorrect(null);
    setAnswerOutcome(null);
    setTurnScoreDelta(0);
    setSecondsRemaining(turnDurationSeconds);
    setPhase('playing');
  }, [turnDurationSeconds]);

  const matchPlan = useCase.planQuizMatch(
    configuredQuestionCount,
    questions.length,
    teams.length
  );
  const totalQuestions = matchPlan.totalQuestions;
  const availableQuestionCounts = useCase.listAvailableQuizQuestionCounts(questions.length);
  const isLastQuestion = currentQuestionIndex + 1 >= totalQuestions;

  const handleStartTurn = useCallback(() => {
    if (preGameStep !== null) {
      return;
    }
    if (!currentTeam) {
      setInlineError('Cadastre pelo menos 2 equipes antes de iniciar o Quiz.');
      setInlineErrorVisualKind('validation');
      return;
    }
    if (totalQuestions === 0 || questions.length === 0) {
      setInlineError(
        'Nenhuma pergunta disponível para todas as equipes com os filtros escolhidos.'
      );
      setInlineErrorVisualKind('validation');
      return;
    }
    setInlineError(null);
    setInlineErrorVisualKind(null);
    setCategoryWarning(null);
    setDifficultyWarning(null);
    cancelPreGameRef.current = gameFeedback.startPreGameCountdown({
      reduceMotion,
      onStep: setPreGameStep,
      onDone: () => {
        cancelPreGameRef.current = null;
        setPreGameStep(null);
        beginTurn();
      },
    });
  }, [preGameStep, currentTeam, totalQuestions, questions.length, gameFeedback, reduceMotion, beginTurn]);

  const handleSelectOption = useCallback(
    async (key: QuizOptionKey) => {
      if (phase !== 'playing' || !currentQuestion || !currentTeam || selectedOptionKey !== null) {
        return;
      }

      const match = key === currentQuestion.correctKey;
      setSelectedOptionKey(key);
      setIsCorrect(match);
      setAnswerOutcome(match ? 'correct' : 'wrong');
      setPhase('answered');
      // Só a escolha da equipe vibra; o tempo esgotado já tem a vibração própria.
      void gameFeedback.notifyAnswer(match ? 'correct' : 'wrong').catch(() => {});

      const delta = match ? 10 : 0;
      setTurnScoreDelta(delta);

      try {
        setInlineError(null);
        setInlineErrorVisualKind(null);
        const updatedTeams = await useCase.scoreQuizAnswer(currentTeam.id, match, 10);
        setTeams(updatedTeams);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setInlineError(err.message);
          setInlineErrorVisualKind(toErrorVisualKind(err));
        } else {
          setInlineError('Não foi possível salvar a pontuação desta resposta. Tente novamente.');
          setInlineErrorVisualKind('generic');
        }
      }
    },
    [phase, currentQuestion, currentTeam, selectedOptionKey, useCase, gameFeedback]
  );

  let questionCountNotice: string | null = null;
  if (questions.length > 0 && totalQuestions !== configuredQuestionCount) {
    const bankNotice = matchPlan.limitedByBank
      ? `O pacote atual tem ${questions.length} perguntas. `
      : '';
    questionCountNotice =
      `${bankNotice}Serão ${totalQuestions} perguntas, ` +
      `${matchPlan.questionsPerTeam} por equipe, para todas responderem a mesma quantidade.`;
  }

  const handleNextQuestion = useCallback(() => {
    const nextIndex = currentQuestionIndex + 1;
    if (nextIndex >= totalQuestions) {
      setAnswerOutcome(null);
      setPhase('finished');
      return;
    }

    setCurrentQuestionIndex(nextIndex);
    setCurrentTeamIndex((prev) => (prev + 1) % teams.length);
    setSelectedOptionKey(null);
    setIsCorrect(null);
    setAnswerOutcome(null);
    setTurnScoreDelta(0);
    setPhase('pass-turn');
  }, [currentQuestionIndex, teams.length, totalQuestions]);

  const applySettings = useCallback((changes: Partial<QuizSettings>) => {
    if (changes.durationSeconds !== undefined) {
      setTurnDurationSeconds(changes.durationSeconds);
      setSecondsRemaining(changes.durationSeconds);
    }
    if (changes.questionCount !== undefined) {
      setConfiguredQuestionCount(changes.questionCount);
    }
    if (changes.difficulty !== undefined) {
      setDifficulty(changes.difficulty);
    }
  }, []);

  // O chip responde na hora; se o UseCase rejeitar, volta ao que está salvo.
  const saveSettings = useCallback(
    async (changes: Partial<QuizSettings>) => {
      setInlineError(null);
      setInlineErrorVisualKind(null);
      applySettings(changes);
      try {
        await useCase.updateQuizSettings(changes);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setInlineError(err.message);
          setInlineErrorVisualKind(toErrorVisualKind(err));
        } else {
          setInlineError('Não foi possível salvar as configurações da partida. Tente novamente.');
          setInlineErrorVisualKind('generic');
        }
        try {
          const stored = await useCase.getMatchSettings();
          applySettings(stored.quiz);
        } catch {
          // Mantém a mensagem de erro original.
        }
      }
    },
    [applySettings, useCase]
  );

  const handleSelectDuration = useCallback(
    (seconds: QuizDurationOption) => saveSettings({ durationSeconds: seconds }),
    [saveSettings]
  );

  const handleSelectQuestionCount = useCallback(
    (count: QuizQuestionCountOption) => saveSettings({ questionCount: count }),
    [saveSettings]
  );

  const handleToggleCategory = useCallback(
    async (category: QuizCategory) => {
      try {
        setCategoryWarning(null);
        setDifficultyWarning(null);
        const nextCategories = contentPacks.toggleCategory(
          'quiz',
          selectedCategories,
          category
        );
        const filteredQuestions = await useCase.listQuizQuestions(nextCategories, difficulty);
        setSelectedCategories(nextCategories);
        setQuestions(shuffleDeck(filteredQuestions, randomFnRef.current));
        setCurrentQuestionIndex(0);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setCategoryWarning(err.message);
        } else {
          setCategoryWarning('Não foi possível atualizar os pacotes de perguntas.');
        }
      }
    },
    [contentPacks, difficulty, selectedCategories, useCase]
  );

  // Troca o nível só se a combinação com os pacotes atuais tiver itens (RF29, Spec 042).
  const handleSelectDifficulty = useCallback(
    async (nextDifficulty: DifficultyFilter) => {
      setDifficultyWarning(null);
      try {
        const filteredQuestions = await useCase.listQuizQuestions(
          selectedCategories,
          nextDifficulty
        );
        setQuestions(shuffleDeck(filteredQuestions, randomFnRef.current));
        setCurrentQuestionIndex(0);
        await saveSettings({ difficulty: nextDifficulty });
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setDifficultyWarning(err.message);
        } else {
          setDifficultyWarning('Não foi possível trocar o nível de dificuldade.');
        }
      }
    },
    [saveSettings, selectedCategories, useCase]
  );

  const handleRequestExit = useCallback(() => {
    setConfirmingExit(true);
  }, []);

  const handleCancelExit = useCallback(() => {
    setConfirmingExit(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    setConfirmingExit(false);
    router.replace('/hub');
  }, [router]);

  const handleGoToScoreboard = useCallback(() => {
    router.push('/scoreboard');
  }, [router]);

  const handleGoToTeams = useCallback(() => {
    router.push('/teams');
  }, [router]);

  const handleDismissInlineError = useCallback(() => {
    setInlineError(null);
    setInlineErrorVisualKind(null);
  }, []);

  const handleDismissCategoryWarning = useCallback(() => {
    setCategoryWarning(null);
  }, []);

  const handleDismissDifficultyWarning = useCallback(() => {
    setDifficultyWarning(null);
  }, []);

  const handleRetry = useCallback(async () => {
    await loadData(selectedCategories);
  }, [loadData, selectedCategories]);

  const state: QuizState = {
    reduceMotion,
    preGameStep,
    phase,
    teams,
    currentTeamIndex,
    currentTeam,
    currentQuestionIndex,
    totalQuestions,
    isLastQuestion,
    questionsPerTeam: matchPlan.questionsPerTeam,
    configuredQuestionCount,
    availableQuestionCounts,
    questionCountNotice,
    difficulty,
    currentQuestion,
    availableCategories,
    selectedCategories,
    selectedOptionKey,
    isCorrect,
    answerOutcome,
    correctOption,
    secondsRemaining,
    turnDurationSeconds,
    turnScoreDelta,
    confirmingExit,
    loading,
    error,
    errorVisualKind,
    inlineError,
    inlineErrorVisualKind,
    categoryWarning,
    difficultyWarning,
  };

  const actions: QuizActions = {
    handleSetReduceMotion,
    handleStartTurn,
    handleSelectOption,
    handleTick,
    handleNextQuestion,
    handleSelectDuration,
    handleSelectQuestionCount,
    handleSelectDifficulty,
    handleToggleCategory,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
    handleGoToScoreboard,
    handleGoToTeams,
    handleDismissInlineError,
    handleDismissCategoryWarning,
    handleDismissDifficultyWarning,
    handleRetry,
  };

  return [state, actions];
}
