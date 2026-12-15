import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  gameFeedbackUseCases,
  pgPlayUseCases,
} from '@/di/container';
import type { ForcaCategory, ForcaPuzzle } from '@/model/entities/arenaChallenge';
import {
  DIFFICULTY_FILTER_OPTIONS,
  DIFFICULTY_LABELS,
  type DifficultyFilter,
} from '@/model/entities/difficulty';
import {
  DEFAULT_MATCH_SETTINGS,
  type ForcaAttemptsOption,
  type MatchSettings,
} from '@/model/entities/matchSettings';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';

export type ForcaPhase = 'setup' | 'pass-turn' | 'playing' | 'word-result' | 'finished';

export type { ForcaAttemptsOption } from '@/model/entities/matchSettings';

export const MAX_SWAPS_PER_TEAM = 1;

export type DifficultyChip = { value: DifficultyFilter; label: string };

/** Chips da fileira "Nível de dificuldade" (RF29, Spec 042). */
export const DIFFICULTY_CHIPS: readonly DifficultyChip[] = DIFFICULTY_FILTER_OPTIONS.map(
  (value) => ({ value, label: DIFFICULTY_LABELS[value] })
);

export type MaskedLetter = {
  original: string;
  normalized: string;
  revealed: boolean;
  isSpecial: boolean;
};

export type ForcaState = {
  reduceMotion: boolean;
  preGameStep: PreGameCountdownStep | null;
  phase: ForcaPhase;
  teams: Team[];
  sortedTeams: Team[];
  currentTeamIndex: number;
  currentTeam: Team | null;
  nextTeamName: string | null;
  isLastTurn: boolean;
  currentRound: number;
  totalRounds: number;
  maxAttempts: ForcaAttemptsOption;
  difficulty: DifficultyFilter;
  remainingAttempts: number;
  availableCategories: ForcaCategory[];
  selectedCategories: ForcaCategory[];
  currentPuzzle: ForcaPuzzle | null;
  remainingPuzzlesCount: number;
  guessedLetters: string[];
  maskedWord: MaskedLetter[];
  wordWon: boolean;
  wordLost: boolean;
  earnedPoints: number;
  bonusPoints: number;
  confirmingExit: boolean;
  confirmingSwap: boolean;
  remainingSwapsForCurrentTeam: number;
  canSwapWord: boolean;
  loading: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  inlineError: string | null;
  inlineErrorVisualKind: ErrorVisualKind | null;
  categoryWarning: string | null;
  difficultyWarning: string | null;
};

export type ForcaActions = {
  handleSetReduceMotion: (enabled: boolean) => void;
  handleStartMatch: () => void;
  handleStartTurn: () => void;
  handleGuessLetter: (letter: string) => Promise<void>;
  handleRequestSwapWord: () => void;
  handleCancelSwapWord: () => void;
  handleConfirmSwapWord: () => void;
  handleNextWord: () => void;
  handleSelectAttempts: (attempts: ForcaAttemptsOption) => Promise<void>;
  handleSelectDifficulty: (difficulty: DifficultyFilter) => Promise<void>;
  handleSelectRounds: (rounds: number) => Promise<void>;
  handleToggleCategory: (category: ForcaCategory) => Promise<void>;
  handleRequestExit: () => void;
  handleCancelExit: () => void;
  handleConfirmExit: () => void;
  handleGoToTeams: () => void;
  handleGoToScoreboard: () => void;
  handleDismissInlineError: () => void;
  handleDismissCategoryWarning: () => void;
  handleDismissDifficultyWarning: () => void;
  handleRetry: () => Promise<void>;
};

export function normalizeChar(char: string): string {
  return char
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function buildMaskedWord(
  word: string,
  guessedLetters: string[],
  revealAll: boolean = false
): MaskedLetter[] {
  const guessedSet = new Set(guessedLetters.map((l) => normalizeChar(l)));

  return word.split('').map((char) => {
    const isSpecial = char === ' ' || char === '-';
    const norm = normalizeChar(char);
    const revealed = revealAll || isSpecial || guessedSet.has(norm);

    return {
      original: char,
      normalized: norm,
      revealed,
      isSpecial,
    };
  });
}

export function isWordCompleted(word: string, guessedLetters: string[]): boolean {
  const guessedSet = new Set(guessedLetters.map((l) => normalizeChar(l)));
  for (const char of word) {
    if (char === ' ' || char === '-') continue;
    const norm = normalizeChar(char);
    if (!guessedSet.has(norm)) {
      return false;
    }
  }
  return true;
}

export function shufflePuzzles(
  puzzles: ForcaPuzzle[],
  randomFn: () => number = Math.random
): ForcaPuzzle[] {
  const copy = puzzles.map((puzzle) => ({ ...puzzle }));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function useForcaViewModel(
  useCases: IPgPlayUseCases = pgPlayUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  randomFn: () => number = Math.random,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [ForcaState, ForcaActions] {
  const router = useRouter();
  const randomFnRef = useRef(randomFn);
  randomFnRef.current = randomFn;

  const [phase, setPhase] = useState<ForcaPhase>('setup');
  const [teams, setTeams] = useState<Team[]>([]);
  const [currentTeamIndex, setCurrentTeamIndex] = useState<number>(0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [totalRounds, setTotalRounds] = useState<number>(
    DEFAULT_MATCH_SETTINGS.forca.totalRounds
  );
  const [maxAttempts, setMaxAttempts] = useState<ForcaAttemptsOption>(
    DEFAULT_MATCH_SETTINGS.forca.maxAttempts
  );
  const [remainingAttempts, setRemainingAttempts] = useState<number>(
    DEFAULT_MATCH_SETTINGS.forca.maxAttempts
  );
  const [availableCategories] = useState<ForcaCategory[]>(() =>
    contentPacks.listCategories('forca')
  );
  const [selectedCategories, setSelectedCategories] =
    useState<ForcaCategory[]>(availableCategories);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(
    DEFAULT_MATCH_SETTINGS.forca.difficulty
  );
  const [freshDeck, setFreshDeck] = useState<ForcaPuzzle[]>([]);
  const [currentPuzzle, setCurrentPuzzle] = useState<ForcaPuzzle | null>(null);
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [wordWon, setWordWon] = useState<boolean>(false);
  const [wordLost, setWordLost] = useState<boolean>(false);
  const [earnedPoints, setEarnedPoints] = useState<number>(0);
  const [bonusPoints, setBonusPoints] = useState<number>(0);
  const [confirmingExit, setConfirmingExit] = useState<boolean>(false);
  const [confirmingSwap, setConfirmingSwap] = useState<boolean>(false);
  const [usedSwapTeamIds, setUsedSwapTeamIds] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [categoryWarning, setCategoryWarning] = useState<string | null>(null);
  const [difficultyWarning, setDifficultyWarning] = useState<string | null>(null);

  const loadSession = useCallback(
    async (categoriesToLoad: ForcaCategory[]) => {
      setLoading(true);
      setError(null);
      setErrorVisualKind(null);
      setInlineError(null);
      setInlineErrorVisualKind(null);
      setCategoryWarning(null);
      setDifficultyWarning(null);
      try {
        const [loadedTeams, settings] = await Promise.all([
          useCases.listTeams(),
          useCases.getMatchSettings(),
        ]);
        const loadedPuzzles = await useCases.listForcaPuzzles(
          categoriesToLoad,
          settings.forca.difficulty
        );
        setDifficulty(settings.forca.difficulty);
        const shuffledPuzzles = shufflePuzzles(loadedPuzzles, randomFnRef.current);
        setTeams(loadedTeams);
        setFreshDeck(shuffledPuzzles);
        setMaxAttempts(settings.forca.maxAttempts);
        setRemainingAttempts(settings.forca.maxAttempts);
        setTotalRounds(settings.forca.totalRounds);
        setGuessedLetters([]);
        setWordWon(false);
        setWordLost(false);
        setEarnedPoints(0);
        setBonusPoints(0);
        setPhase('setup');
        if (shuffledPuzzles.length > 0) {
          setCurrentPuzzle(shuffledPuzzles[0]);
        } else {
          setCurrentPuzzle(null);
        }
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError('Não foi possível carregar a Arena do Jogo da Forca. Tente novamente.');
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

  const currentTeam = teams[currentTeamIndex] ?? null;

  const sortedTeams = [...teams].sort((a, b) => b.score - a.score);

  const isLastTeam = teams.length > 0 && currentTeamIndex >= teams.length - 1;
  const nextRoundPreview = isLastTeam ? currentRound + 1 : currentRound;
  const nextTeamIndexPreview = isLastTeam ? 0 : currentTeamIndex + 1;
  const isLastTurn = nextRoundPreview > totalRounds || freshDeck.length <= 1;
  const nextTeamName = isLastTurn ? null : (teams[nextTeamIndexPreview]?.name ?? null);

  const remainingSwapsForCurrentTeam =
    currentTeam && !usedSwapTeamIds.includes(currentTeam.id) ? MAX_SWAPS_PER_TEAM : 0;
  const canSwapWord =
    phase === 'playing' && remainingSwapsForCurrentTeam > 0 && freshDeck.length > 1;

  const maskedWord = currentPuzzle
    ? buildMaskedWord(currentPuzzle.word, guessedLetters, wordWon || wordLost)
    : [];

  // Contagem pré-jogo "3, 2, 1, VAI!" (issue #99): o teclado só abre no fim.
  const [reduceMotion, setReduceMotionState] = useState<boolean>(false);
  const handleSetReduceMotion = useCallback((enabled: boolean) => {
    setReduceMotionState(enabled);
  }, []);
  const [preGameStep, setPreGameStep] = useState<PreGameCountdownStep | null>(null);
  const cancelPreGameRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      cancelPreGameRef.current?.();
    },
    []
  );

  const beginTurn = useCallback(() => {
    setGuessedLetters([]);
    setRemainingAttempts(maxAttempts);
    setWordWon(false);
    setWordLost(false);
    setEarnedPoints(0);
    setBonusPoints(0);
    setPhase('playing');
  }, [maxAttempts]);

  const handleStartMatch = useCallback(() => {
    setInlineError(null);
    setInlineErrorVisualKind(null);
    setCategoryWarning(null);
    setDifficultyWarning(null);
    if (!currentPuzzle) {
      setInlineError('Nenhuma palavra disponível para iniciar. Selecione outro pacote.');
      setInlineErrorVisualKind('validation');
      return;
    }
    setPhase('pass-turn');
  }, [currentPuzzle]);

  const handleStartTurn = useCallback(() => {
    if (preGameStep !== null) {
      return;
    }
    if (!currentPuzzle) {
      setInlineError('Nenhuma palavra disponível para esta rodada. Tente novamente.');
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
  }, [preGameStep, currentPuzzle, gameFeedback, reduceMotion, beginTurn]);

  const handleGuessLetter = useCallback(
    async (letter: string) => {
      if (phase !== 'playing' || !currentPuzzle || !currentTeam || wordWon || wordLost) {
        return;
      }

      const norm = normalizeChar(letter);
      if (guessedLetters.some((l) => normalizeChar(l) === norm)) {
        return;
      }

      const nextGuessed = [...guessedLetters, norm];
      setGuessedLetters(nextGuessed);

      const wordHasLetter = currentPuzzle.word
        .split('')
        .some((c) => normalizeChar(c) === norm);

      if (wordHasLetter) {
        const completed = isWordCompleted(currentPuzzle.word, nextGuessed);
        // Feedback tátil (issue #77): letra certa não vibra; palavra completa vibra sucesso.
        void (completed
          ? gameFeedback.notifyAnswer('correct')
          : gameFeedback.notifyLetterGuess(true)
        ).catch(() => {});
        if (completed) {
          setWordWon(true);
          const bonus = remainingAttempts * 2;
          const total = 30 + bonus;
          setBonusPoints(bonus);
          setEarnedPoints(total);
          setPhase('word-result');
          try {
            setInlineError(null);
            setInlineErrorVisualKind(null);
            const updatedTeams = await useCases.scoreForcaWord(
              currentTeam.id,
              remainingAttempts
            );
            setTeams(updatedTeams);
          } catch (err: unknown) {
            if (err instanceof DomainError) {
              setInlineError(err.message);
              setInlineErrorVisualKind(toErrorVisualKind(err));
            } else {
              setInlineError(
                'Não foi possível salvar a pontuação desta palavra. Tente novamente.'
              );
              setInlineErrorVisualKind('generic');
            }
          }
        }
      } else {
        const nextAttempts = remainingAttempts - 1;
        setRemainingAttempts(nextAttempts);
        // Letra errada vibra um toque curto; a última tentativa vibra só o erro.
        void (nextAttempts <= 0
          ? gameFeedback.notifyAnswer('wrong')
          : gameFeedback.notifyLetterGuess(false)
        ).catch(() => {});

        if (nextAttempts <= 0) {
          setWordLost(true);
          setEarnedPoints(0);
          setBonusPoints(0);
          setPhase('word-result');
        }
      }
    },
    [
      currentPuzzle,
      currentTeam,
      gameFeedback,
      guessedLetters,
      phase,
      remainingAttempts,
      useCases,
      wordLost,
      wordWon,
    ]
  );

  const handleRequestSwapWord = useCallback(() => {
    if (!canSwapWord) {
      return;
    }
    setConfirmingSwap(true);
  }, [canSwapWord]);

  const handleCancelSwapWord = useCallback(() => {
    setConfirmingSwap(false);
  }, []);

  const handleConfirmSwapWord = useCallback(() => {
    if (!canSwapWord || !currentTeam) {
      setConfirmingSwap(false);
      return;
    }
    const nextDeck = freshDeck.slice(1);
    setFreshDeck(nextDeck);
    setCurrentPuzzle(nextDeck[0] ?? null);
    setGuessedLetters([]);
    setRemainingAttempts(maxAttempts);
    setWordWon(false);
    setWordLost(false);
    setEarnedPoints(0);
    setBonusPoints(0);
    setUsedSwapTeamIds((prev) =>
      prev.includes(currentTeam.id) ? prev : [...prev, currentTeam.id]
    );
    setConfirmingSwap(false);
  }, [canSwapWord, currentTeam, freshDeck, maxAttempts]);

  const handleNextWord = useCallback(() => {
    const nextDeck = freshDeck.slice(1);
    setFreshDeck(nextDeck);

    const isLastTeam = currentTeamIndex >= teams.length - 1;
    const nextRound = isLastTeam ? currentRound + 1 : currentRound;
    const nextTeamIndex = isLastTeam ? 0 : currentTeamIndex + 1;

    const sessionFinished = nextRound > totalRounds || nextDeck.length === 0;

    if (sessionFinished) {
      setPhase('finished');
      return;
    }

    setCurrentRound(nextRound);
    setCurrentTeamIndex(nextTeamIndex);
    setCurrentPuzzle(nextDeck[0] ?? null);
    setGuessedLetters([]);
    setRemainingAttempts(maxAttempts);
    setWordWon(false);
    setWordLost(false);
    setEarnedPoints(0);
    setBonusPoints(0);
    setPhase('pass-turn');
  }, [
    currentRound,
    currentTeamIndex,
    freshDeck,
    maxAttempts,
    teams.length,
    totalRounds,
  ]);

  const applySettings = useCallback((changes: Partial<MatchSettings['forca']>) => {
    if (changes.maxAttempts !== undefined) {
      setMaxAttempts(changes.maxAttempts);
      setRemainingAttempts(changes.maxAttempts);
    }
    if (changes.totalRounds !== undefined) {
      setTotalRounds(changes.totalRounds);
    }
    if (changes.difficulty !== undefined) {
      setDifficulty(changes.difficulty);
    }
  }, []);

  // O chip responde na hora; se o UseCase rejeitar, volta ao que está salvo.
  const saveSettings = useCallback(
    async (changes: Partial<MatchSettings['forca']>) => {
      setInlineError(null);
      setInlineErrorVisualKind(null);
      applySettings(changes);
      try {
        await useCases.updateForcaSettings(changes);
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
          applySettings(stored.forca);
        } catch {
          // Mantém a mensagem de erro original.
        }
      }
    },
    [applySettings, useCases]
  );

  const handleSelectAttempts = useCallback(
    (attempts: ForcaAttemptsOption) => saveSettings({ maxAttempts: attempts }),
    [saveSettings]
  );

  const handleSelectRounds = useCallback(
    (rounds: number) => saveSettings({ totalRounds: rounds }),
    [saveSettings]
  );

  const handleToggleCategory = useCallback(
    async (category: ForcaCategory) => {
      try {
        setInlineError(null);
        setInlineErrorVisualKind(null);
        setCategoryWarning(null);
        setDifficultyWarning(null);
        const updated = contentPacks.toggleCategory(
          'forca',
          selectedCategories,
          category
        );
        const loadedPuzzles = await useCases.listForcaPuzzles(updated, difficulty);
        const shuffledPuzzles = shufflePuzzles(loadedPuzzles, randomFnRef.current);
        setSelectedCategories(updated);
        setFreshDeck(shuffledPuzzles);
        setCurrentPuzzle(shuffledPuzzles[0] ?? null);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setCategoryWarning(err.message);
        } else {
          setCategoryWarning('Não foi possível atualizar os pacotes de temas da Forca.');
        }
      }
    },
    [contentPacks, difficulty, selectedCategories, useCases]
  );

  // Troca o nível só se a combinação com os pacotes atuais tiver itens (RF29, Spec 042).
  const handleSelectDifficulty = useCallback(
    async (nextDifficulty: DifficultyFilter) => {
      setDifficultyWarning(null);
      try {
        const loadedPuzzles = await useCases.listForcaPuzzles(
          selectedCategories,
          nextDifficulty
        );
        const shuffledPuzzles = shufflePuzzles(loadedPuzzles, randomFnRef.current);
        setFreshDeck(shuffledPuzzles);
        setCurrentPuzzle(shuffledPuzzles[0] ?? null);
        await saveSettings({ difficulty: nextDifficulty });
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setDifficultyWarning(err.message);
        } else {
          setDifficultyWarning('Não foi possível trocar o nível de dificuldade.');
        }
      }
    },
    [saveSettings, selectedCategories, useCases]
  );

  const handleRequestExit = useCallback(() => {
    setConfirmingExit(true);
  }, []);

  const handleCancelExit = useCallback(() => {
    setConfirmingExit(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    router.replace('/hub');
  }, [router]);

  const handleGoToTeams = useCallback(() => {
    router.push('/teams');
  }, [router]);

  const handleGoToScoreboard = useCallback(() => {
    router.replace('/scoreboard');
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
    await loadSession(selectedCategories);
  }, [loadSession, selectedCategories]);

  return [
    {
      reduceMotion,
      preGameStep,
      phase,
      teams,
      sortedTeams,
      currentTeamIndex,
      currentTeam,
      nextTeamName,
      isLastTurn,
      currentRound,
      totalRounds,
      maxAttempts,
      difficulty,
      remainingAttempts,
      availableCategories,
      selectedCategories,
      currentPuzzle,
      remainingPuzzlesCount: freshDeck.length,
      guessedLetters,
      maskedWord,
      wordWon,
      wordLost,
      earnedPoints,
      bonusPoints,
      confirmingExit,
      confirmingSwap,
      remainingSwapsForCurrentTeam,
      canSwapWord,
      loading,
      error,
      errorVisualKind,
      inlineError,
      inlineErrorVisualKind,
      categoryWarning,
      difficultyWarning,
    },
    {
      handleSetReduceMotion,
      handleStartMatch,
      handleStartTurn,
      handleGuessLetter,
      handleRequestSwapWord,
      handleCancelSwapWord,
      handleConfirmSwapWord,
      handleNextWord,
      handleSelectAttempts,
      handleSelectDifficulty,
      handleSelectRounds,
      handleToggleCategory,
      handleRequestExit,
      handleCancelExit,
      handleConfirmExit,
      handleGoToTeams,
      handleGoToScoreboard,
      handleDismissInlineError,
      handleDismissCategoryWarning,
      handleDismissDifficultyWarning,
      handleRetry,
    },
  ];
}
