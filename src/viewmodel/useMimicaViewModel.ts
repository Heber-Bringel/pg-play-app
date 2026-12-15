import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  gameFeedbackUseCases,
  pgPlayUseCases,
} from '@/di/container';
import type { MimicaCard, MimicaCategory } from '@/model/entities/arenaChallenge';
import {
  DEFAULT_MATCH_SETTINGS,
  type MatchSettings,
  type MimicaDurationOption,
} from '@/model/entities/matchSettings';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';

export type MimicaPhase = 'pass-turn' | 'playing' | 'turn-summary' | 'finished';

export type { MimicaDurationOption } from '@/model/entities/matchSettings';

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

// Feedback visual de acerto/pulo (issue #90). `seq` muda a cada toque para a
// View reiniciar a animação mesmo quando o resultado se repete.
export type MimicaFeedback = {
  outcome: 'hit' | 'skip';
  pointsDelta: number;
  seq: number;
};

export const MIMICA_FEEDBACK_DURATION_MS = 900;

export type MimicaState = {
  reduceMotion: boolean;
  preGameStep: PreGameCountdownStep | null;
  lastFeedback: MimicaFeedback | null;
  phase: MimicaPhase;
  teams: Team[];
  currentTeamIndex: number;
  currentTeam: Team | null;
  currentRound: number;
  totalRounds: number;
  isLastTurn: boolean;
  turnDurationSeconds: MimicaDurationOption;
  secondsRemaining: number;
  availableCategories: MimicaCategory[];
  selectedCategories: MimicaCategory[];
  currentCard: MimicaCard | null;
  remainingCardsCount: number;
  wordVisible: boolean;
  turnHits: number;
  turnSkips: number;
  turnPointsDelta: number;
  confirmingExit: boolean;
  loading: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  inlineError: string | null;
  inlineErrorVisualKind: ErrorVisualKind | null;
  categoryWarning: string | null;
};

export type MimicaActions = {
  handleSetReduceMotion: (enabled: boolean) => void;
  handleStartTurn: () => void;
  handleToggleWordVisibility: () => void;
  handleHit: () => Promise<void>;
  handleSkip: () => Promise<void>;
  handleTick: () => void;
  handleNextTurn: () => void;
  handleSelectDuration: (seconds: MimicaDurationOption) => Promise<void>;
  handleSelectRounds: (rounds: number) => Promise<void>;
  handleToggleCategory: (category: MimicaCategory) => Promise<void>;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleConfirmExit: () => void;
  handleGoToTeams: () => void;
  handleGoToScoreboard: () => void;
  handleDismissInlineError: () => void;
  handleDismissCategoryWarning: () => void;
  handleRetry: () => Promise<void>;
};

export function useMimicaViewModel(
  useCases: IPgPlayUseCases = pgPlayUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  randomFn: () => number = Math.random,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [MimicaState, MimicaActions] {
  const router = useRouter();
  const randomFnRef = useRef(randomFn);
  randomFnRef.current = randomFn;

  const [phase, setPhase] = useState<MimicaPhase>('pass-turn');
  const [teams, setTeams] = useState<Team[]>([]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState<number>(0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [totalRounds, setTotalRounds] = useState<number>(
    DEFAULT_MATCH_SETTINGS.mimica.totalRounds
  );
  const [turnDurationSeconds, setTurnDurationSeconds] = useState<MimicaDurationOption>(
    DEFAULT_MATCH_SETTINGS.mimica.durationSeconds
  );
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    DEFAULT_MATCH_SETTINGS.mimica.durationSeconds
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
  const [availableCategories] = useState<MimicaCategory[]>(() =>
    contentPacks.listCategories('mimica')
  );
  const [selectedCategories, setSelectedCategories] =
    useState<MimicaCategory[]>(availableCategories);
  const [freshDeck, setFreshDeck] = useState<MimicaCard[]>([]);
  const [skippedDeck, setSkippedDeck] = useState<MimicaCard[]>([]);
  const [wordVisible, setWordVisible] = useState<boolean>(true);
  const [turnHits, setTurnHits] = useState<number>(0);
  const [turnSkips, setTurnSkips] = useState<number>(0);
  const [turnPointsDelta, setTurnPointsDelta] = useState<number>(0);
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [categoryWarning, setCategoryWarning] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<MimicaFeedback | null>(null);
  const feedbackSeqRef = useRef<number>(0);
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFeedback = useCallback(() => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    setLastFeedback(null);
  }, []);

  // A carta avança na hora; o feedback só some depois, sem travar o jogo.
  const showFeedback = useCallback(
    (outcome: MimicaFeedback['outcome'], pointsDelta: number) => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
      feedbackSeqRef.current += 1;
      setLastFeedback({ outcome, pointsDelta, seq: feedbackSeqRef.current });
      feedbackTimeoutRef.current = setTimeout(() => {
        feedbackTimeoutRef.current = null;
        setLastFeedback(null);
      }, MIMICA_FEEDBACK_DURATION_MS);
    },
    []
  );

  useEffect(() => {
    if (phase !== 'playing') {
      clearFeedback();
    }
  }, [phase, clearFeedback]);

  useEffect(
    () => () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
    },
    []
  );

  const loadSession = useCallback(
    async (categoriesToLoad: MimicaCategory[]) => {
      setLoading(true);
      setError(null);
      setErrorVisualKind(null);
      setInlineError(null);
      setInlineErrorVisualKind(null);
      setCategoryWarning(null);
      try {
        const [loadedTeams, loadedCards, settings] = await Promise.all([
          useCases.listTeams(),
          useCases.listMimicaCards(categoriesToLoad),
          useCases.getMatchSettings(),
        ]);
        setTeams(loadedTeams);
        setFreshDeck(shuffleDeck(loadedCards, randomFnRef.current));
        setSkippedDeck([]);
        setTotalRounds(settings.mimica.totalRounds);
        setTurnDurationSeconds(settings.mimica.durationSeconds);
        setSecondsRemaining(settings.mimica.durationSeconds);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError('Não foi possível carregar a Arena de Mímica Expressiva. Tente novamente.');
          setErrorVisualKind('generic');
        }
      } finally {
        setLoading(false);
      }
    },
    [useCases]
  );

  useEffect(() => {
    void loadSession(availableCategories);
  }, [availableCategories, loadSession]);

  const currentCard: MimicaCard | null =
    freshDeck.length > 0
      ? freshDeck[0]
      : skippedDeck.length > 0
      ? skippedDeck[0]
      : null;

  const remainingCardsCount = freshDeck.length + skippedDeck.length;
  const currentTeam: Team | null = teams[currentTeamIndex] ?? null;
  const isLastTurn =
    remainingCardsCount === 0 ||
    (currentTeamIndex + 1 >= teams.length && currentRound >= totalRounds);

  const handleTick = useCallback(() => {
    if (phase !== 'playing' || inlineError || error) {
      return;
    }
    setSecondsRemaining((prev) => Math.max(0, prev - 1));
  }, [error, inlineError, phase]);

  useEffect(() => {
    // O cronômetro pausa enquanto a confirmação de saída ou erro inline estiverem abertos.
    if (phase !== 'playing' || confirmingExit || inlineError || error) {
      return undefined;
    }
    const timerId = setInterval(() => {
      handleTick();
    }, 1000);
    return () => clearInterval(timerId);
  }, [phase, confirmingExit, inlineError, error, handleTick]);

  useEffect(() => {
    if (phase === 'playing' && !confirmingExit && !inlineError && !error && secondsRemaining <= 0) {
      setPhase('turn-summary');
    }
  }, [phase, confirmingExit, inlineError, error, secondsRemaining]);

  // Contagem pré-jogo "3, 2, 1, VAI!" (issue #99): o turno só começa no fim.
  const [preGameStep, setPreGameStep] = useState<PreGameCountdownStep | null>(null);
  const cancelPreGameRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      cancelPreGameRef.current?.();
    },
    []
  );

  const beginTurn = useCallback(() => {
    setWordVisible(true);
    setTurnHits(0);
    setTurnSkips(0);
    setTurnPointsDelta(0);
    setSecondsRemaining(turnDurationSeconds);
    setPhase('playing');
  }, [turnDurationSeconds]);

  const handleStartTurn = useCallback(() => {
    if (preGameStep !== null) {
      return;
    }
    if (!currentTeam) {
      setInlineError('Cadastre pelo menos 2 equipes antes de iniciar a rodada.');
      setInlineErrorVisualKind('validation');
      return;
    }
    if (!currentCard) {
      setPhase('finished');
      return;
    }
    setInlineError(null);
    setInlineErrorVisualKind(null);
    setCategoryWarning(null);
    cancelPreGameRef.current = gameFeedback.startPreGameCountdown({
      reduceMotion,
      onStep: setPreGameStep,
      onDone: () => {
        cancelPreGameRef.current = null;
        setPreGameStep(null);
        beginTurn();
      },
    });
  }, [preGameStep, currentTeam, currentCard, gameFeedback, reduceMotion, beginTurn]);

  const handleToggleWordVisibility = useCallback(() => {
    setWordVisible((prev) => !prev);
  }, []);

  const handleHit = useCallback(async () => {
    if (phase !== 'playing' || !currentTeam || !currentCard) {
      return;
    }
    try {
      setInlineError(null);
      setInlineErrorVisualKind(null);
      const oldScore = currentTeam.score;
      const updatedTeams = await useCases.scoreMimicaHit(
        currentTeam.id,
        currentCard.points
      );
      const updatedTeam = updatedTeams.find((t) => t.id === currentTeam.id);
      const gained = updatedTeam ? updatedTeam.score - oldScore : currentCard.points;

      setTeams(updatedTeams);
      setTurnHits((prev) => prev + 1);
      setTurnPointsDelta((prev) => prev + gained);
      setWordVisible(true);
      void gameFeedback.notifyAnswer('correct').catch(() => {});
      showFeedback('hit', gained);

      const nextFresh = freshDeck.length > 0 ? freshDeck.slice(1) : freshDeck;
      const nextSkipped =
        freshDeck.length === 0 && skippedDeck.length > 0
          ? skippedDeck.slice(1)
          : skippedDeck;

      setFreshDeck(nextFresh);
      setSkippedDeck(nextSkipped);

      if (nextFresh.length + nextSkipped.length === 0) {
        setPhase('finished');
      }
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setInlineError(err.message);
        setInlineErrorVisualKind(toErrorVisualKind(err));
      } else {
        setInlineError('Não foi possível registrar o acerto na rodada. Tente novamente.');
        setInlineErrorVisualKind('generic');
      }
    }
  }, [phase, currentTeam, currentCard, useCases, gameFeedback, showFeedback, freshDeck, skippedDeck]);

  const handleSkip = useCallback(async () => {
    if (phase !== 'playing' || !currentTeam || !currentCard) {
      return;
    }
    try {
      setInlineError(null);
      setInlineErrorVisualKind(null);
      const oldScore = currentTeam.score;
      const updatedTeams = await useCases.scoreMimicaSkip(currentTeam.id);
      const updatedTeam = updatedTeams.find((t) => t.id === currentTeam.id);
      const diff = updatedTeam ? updatedTeam.score - oldScore : 0;

      setTeams(updatedTeams);
      setTurnSkips((prev) => prev + 1);
      setTurnPointsDelta((prev) => prev + diff);
      setWordVisible(true);
      void gameFeedback.notifyPass().catch(() => {});
      showFeedback('skip', diff);

      if (freshDeck.length > 0) {
        const [skippedCard, ...restFresh] = freshDeck;
        setFreshDeck(restFresh);
        setSkippedDeck((prev) => [...prev, skippedCard]);
      } else if (skippedDeck.length > 1) {
        const [skippedCard, ...restSkipped] = skippedDeck;
        setSkippedDeck([...restSkipped, skippedCard]);
      }
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setInlineError(err.message);
        setInlineErrorVisualKind(toErrorVisualKind(err));
      } else {
        setInlineError('Não foi possível registrar o pulo da palavra. Tente novamente.');
        setInlineErrorVisualKind('generic');
      }
    }
  }, [phase, currentTeam, currentCard, useCases, gameFeedback, showFeedback, freshDeck, skippedDeck]);

  const handleNextTurn = useCallback(() => {
    if (remainingCardsCount === 0) {
      setPhase('finished');
      return;
    }

    const nextIndex = currentTeamIndex + 1;
    if (nextIndex < teams.length) {
      setCurrentTeamIndex(nextIndex);
      setSecondsRemaining(turnDurationSeconds);
      setPhase('pass-turn');
      return;
    }

    const nextRound = currentRound + 1;
    if (nextRound > totalRounds) {
      setPhase('finished');
      return;
    }

    setCurrentTeamIndex(0);
    setCurrentRound(nextRound);
    setSecondsRemaining(turnDurationSeconds);
    setPhase('pass-turn');
  }, [remainingCardsCount, currentTeamIndex, teams.length, turnDurationSeconds, currentRound, totalRounds]);

  const applySettings = useCallback((changes: Partial<MatchSettings['mimica']>) => {
    if (changes.totalRounds !== undefined) {
      setTotalRounds(changes.totalRounds);
    }
    if (changes.durationSeconds !== undefined) {
      setTurnDurationSeconds(changes.durationSeconds);
      setSecondsRemaining(changes.durationSeconds);
    }
  }, []);

  // O chip responde na hora; se o UseCase rejeitar, volta ao que está salvo.
  const saveSettings = useCallback(
    async (changes: Partial<MatchSettings['mimica']>) => {
      setInlineError(null);
      setInlineErrorVisualKind(null);
      applySettings(changes);
      try {
        await useCases.updateMimicaSettings(changes);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setInlineError(err.message);
          setInlineErrorVisualKind(toErrorVisualKind(err));
        } else {
          setInlineError('Não foi possível salvar as configurações da partida. Tente novamente.');
          setInlineErrorVisualKind('generic');
        }
        try {
          const stored = await useCases.getMatchSettings();
          applySettings(stored.mimica);
        } catch {
          // Mantém a mensagem de erro original.
        }
      }
    },
    [applySettings, useCases]
  );

  const handleSelectDuration = useCallback(
    (seconds: MimicaDurationOption) => saveSettings({ durationSeconds: seconds }),
    [saveSettings]
  );

  const handleSelectRounds = useCallback(
    (rounds: number) => saveSettings({ totalRounds: rounds }),
    [saveSettings]
  );

  const handleToggleCategory = useCallback(
    async (category: MimicaCategory) => {
      try {
        setInlineError(null);
        setInlineErrorVisualKind(null);
        setCategoryWarning(null);
        const nextCategories = contentPacks.toggleCategory(
          'mimica',
          selectedCategories,
          category
        );
        const cards = await useCases.listMimicaCards(nextCategories);
        setSelectedCategories(nextCategories);
        setFreshDeck(shuffleDeck(cards, randomFnRef.current));
        setSkippedDeck([]);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setCategoryWarning(err.message);
        } else {
          setCategoryWarning('Não foi possível atualizar os pacotes de categorias.');
        }
      }
    },
    [contentPacks, selectedCategories, useCases]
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

  const handleGoToTeams = useCallback(() => {
    router.push('/teams');
  }, [router]);

  const handleGoToScoreboard = useCallback(() => {
    router.push('/scoreboard');
  }, [router]);

  const handleDismissInlineError = useCallback(() => {
    setInlineError(null);
    setInlineErrorVisualKind(null);
  }, []);

  const handleDismissCategoryWarning = useCallback(() => {
    setCategoryWarning(null);
  }, []);

  const handleRetry = useCallback(async () => {
    await loadSession(selectedCategories);
  }, [loadSession, selectedCategories]);

  const state: MimicaState = {
    reduceMotion,
    preGameStep,
    lastFeedback,
    phase,
    teams,
    currentTeamIndex,
    currentTeam,
    currentRound,
    totalRounds,
    isLastTurn,
    turnDurationSeconds,
    secondsRemaining,
    availableCategories,
    selectedCategories,
    currentCard,
    remainingCardsCount,
    wordVisible,
    turnHits,
    turnSkips,
    turnPointsDelta,
    confirmingExit,
    loading,
    error,
    errorVisualKind,
    inlineError,
    inlineErrorVisualKind,
    categoryWarning,
  };

  const actions: MimicaActions = {
    handleSetReduceMotion,
    handleStartTurn,
    handleToggleWordVisibility,
    handleHit,
    handleSkip,
    handleTick,
    handleNextTurn,
    handleSelectDuration,
    handleSelectRounds,
    handleToggleCategory,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
    handleGoToTeams,
    handleGoToScoreboard,
    handleDismissInlineError,
    handleDismissCategoryWarning,
    handleRetry,
  };

  return [state, actions];
}
