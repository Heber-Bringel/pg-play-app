import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  versiculoUseCases as defaultVersiculoUseCases,
  gameFeedbackUseCases,
} from '@/di/container';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import type {
  VerseBlankResult,
  VerseDurationOption,
  VerseHint,
  VersePack,
  VersePassage,
  VerseTranslationId,
} from '@/model/entities/versePassage';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IVersiculoUseCases } from '@/usecase/iVersiculoUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import { useProgressiveRequestViewModel } from '@/viewmodel/useProgressiveRequestViewModel';

export const ALL_VERSE_PACKS: VersePack[] = [
  'Salmos e Provérbios',
  'Evangelhos',
  'Cartas de Paulo',
  'Antigo Testamento',
];

export const VERSE_DURATION_OPTIONS: VerseDurationOption[] = [30, 45, 60];

export const VERSE_ROUNDS_OPTIONS: number[] = [1, 2, 3, 4, 5];

export const VERSE_TRANSLATION_OPTIONS: Array<{
  id: VerseTranslationId;
  label: string;
}> = [
  { id: 'por_onbv', label: 'Nova Bíblia Viva (NBV)' },
  { id: 'por_blj', label: 'Bíblia Livre' },
];

export type VersiculoPhase =
  | 'setup'
  | 'handoff'
  | 'playing'
  | 'review'
  | 'finished';

export type VersiculoState = {
  reduceMotion: boolean;
  preGameStep: PreGameCountdownStep | null;
  loading: boolean;
  loadError: string | null;
  errorVisualKind: ErrorVisualKind | null;
  isLoadingVisible: boolean;
  isSlow: boolean;
  canRetry: boolean;
  error: string | null;
  inlineErrorVisualKind: ErrorVisualKind | null;
  offlineNotice: string | null;
  phase: VersiculoPhase;
  teams: Team[];
  selectedPacks: VersePack[];
  translationId: VerseTranslationId;
  durationSeconds: VerseDurationOption;
  passagesPerTeam: number;
  passages: VersePassage[];
  currentPassageIndex: number;
  currentPassage: VersePassage | null;
  currentTeam: Team | null;
  secondsRemaining: number;
  activeBlankIndex: number;
  answersByIndex: Record<number, string>;
  usedHint: boolean;
  hints: VerseHint[];
  results: VerseBlankResult[];
  turnPoints: number;
  sessionScoresByTeamId: Record<string, number>;
  exitConfirmVisible: boolean;
};

export type VersiculoActions = {
  setReduceMotion: (enabled: boolean) => void;
  reloadTeams: () => Promise<void>;
  dismissError: () => void;
  dismissOfflineNotice: () => void;
  togglePack: (pack: VersePack) => void;
  selectTranslation: (translationId: VerseTranslationId) => void;
  selectDuration: (seconds: VerseDurationOption) => void;
  selectPassagesPerTeam: (count: number) => void;
  startMatch: () => Promise<void>;
  startTurn: () => void;
  selectBlank: (blankIndex: number) => void;
  setAnswer: (blankIndex: number, text: string) => void;
  revealHint: () => void;
  submitAnswers: () => void;
  nextTurn: () => Promise<void>;
  restartMatch: () => void;
  requestExit: () => void;
  cancelExit: () => void;
  confirmExit: () => void;
  goToTeams: () => void;
  goToScoreboard: () => void;
  cancelRequest: () => void;
  retryRequest: () => Promise<void>;
};

function sumResultPoints(results: VerseBlankResult[]): number {
  return results.reduce((acc, item) => acc + item.pointsAwarded, 0);
}

export function useVersiculoViewModel(
  useCase: IVersiculoUseCases = defaultVersiculoUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases
): [VersiculoState, VersiculoActions] {
  const router = useRouter();

  const [loadingTeams, setLoadingTeams] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [requestState, requestActions] = useProgressiveRequestViewModel();
  const [error, setError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<VersiculoPhase>('setup');
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedPacks, setSelectedPacks] =
    useState<VersePack[]>(ALL_VERSE_PACKS);
  const [translationId, setTranslationId] =
    useState<VerseTranslationId>('por_onbv');
  const [durationSeconds, setDurationSeconds] =
    useState<VerseDurationOption>(45);
  const [passagesPerTeam, setPassagesPerTeam] = useState<number>(3);
  const [passages, setPassages] = useState<VersePassage[]>([]);
  const [currentPassageIndex, setCurrentPassageIndex] = useState<number>(0);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(45);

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

  const setReduceMotionValue = useCallback((enabled: boolean) => {
    setReduceMotionState(enabled);
  }, []);
  const [activeBlankIndex, setActiveBlankIndex] = useState<number>(1);
  const [answersByIndex, setAnswersByIndex] = useState<Record<number, string>>(
    {}
  );
  const [usedHint, setUsedHint] = useState<boolean>(false);
  const [hints, setHints] = useState<VerseHint[]>([]);
  const [results, setResults] = useState<VerseBlankResult[]>([]);
  const [sessionScoresByTeamId, setSessionScoresByTeamId] = useState<
    Record<string, number>
  >({});
  const [exitConfirmVisible, setExitConfirmVisible] = useState<boolean>(false);

  const reloadTeams = useCallback(async () => {
    setLoadingTeams(true);
    setLoadError(null);
    setErrorVisualKind(null);
    setError(null);
    setInlineErrorVisualKind(null);
    try {
      const loadedTeams = await useCase.listTeams();
      setTeams(loadedTeams);
    } catch (err) {
      if (err instanceof DomainError) {
        setLoadError(err.message);
        setErrorVisualKind(toErrorVisualKind(err));
      } else {
        setLoadError('Não foi possível carregar as equipes. Tente novamente.');
        setErrorVisualKind('generic');
      }
    } finally {
      setLoadingTeams(false);
    }
  }, [useCase]);

  useEffect(() => {
    void reloadTeams();
  }, [reloadTeams]);

  const currentPassage = passages[currentPassageIndex] ?? null;
  const currentTeam =
    teams.length > 0 ? teams[currentPassageIndex % teams.length] : null;
  const turnPoints = sumResultPoints(results);

  const evaluateCurrentTurn = useCallback(
    (passage: VersePassage, answers: Record<number, string>, hintUsed: boolean) => {
      const evaluated = useCase.evaluateAnswers(passage, answers, hintUsed);
      setResults(evaluated);
      setPhase('review');
      return evaluated;
    },
    [useCase]
  );

  const hasCurrentPassage = currentPassage !== null;
  const answersByIndexRef = useRef(answersByIndex);
  answersByIndexRef.current = answersByIndex;
  const usedHintRef = useRef(usedHint);
  usedHintRef.current = usedHint;

  useEffect(() => {
    if (phase !== 'playing' || exitConfirmVisible || !hasCurrentPassage) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [exitConfirmVisible, hasCurrentPassage, phase]);

  useEffect(() => {
    if (
      phase !== 'playing' ||
      exitConfirmVisible ||
      !currentPassage ||
      secondsRemaining > 0
    ) {
      return;
    }

    evaluateCurrentTurn(
      currentPassage,
      answersByIndexRef.current,
      usedHintRef.current
    );
  }, [
    currentPassage,
    evaluateCurrentTurn,
    exitConfirmVisible,
    phase,
    secondsRemaining,
  ]);

  const togglePack = useCallback((pack: VersePack) => {
    setError(null);
    setSelectedPacks((prev) =>
      prev.includes(pack)
        ? prev.filter((item) => item !== pack)
        : [...prev, pack]
    );
  }, []);

  const selectTranslation = useCallback((nextTranslationId: VerseTranslationId) => {
    setError(null);
    setTranslationId(nextTranslationId);
  }, []);

  const selectDuration = useCallback((seconds: VerseDurationOption) => {
    setError(null);
    setDurationSeconds(seconds);
    setSecondsRemaining(seconds);
  }, []);

  const selectPassagesPerTeam = useCallback((count: number) => {
    setError(null);
    setPassagesPerTeam(count);
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
  }, []);

  const dismissOfflineNotice = useCallback(() => {
    setOfflineNotice(null);
  }, []);

  const startMatch = useCallback(async () => {
    // A tela só mostra o carregamento após 300 ms; até lá o botão segue
    // visível, então ignora toques repetidos enquanto a preparação roda.
    if (requestState.isRunning) return;
    setError(null);
    setInlineErrorVisualKind(null);
    setOfflineNotice(null);
    await requestActions.run(
      () =>
        useCase.prepareMatch({
          packs: selectedPacks,
          durationSeconds,
          passagesPerTeam,
          translationId,
        }),
      {
        onSuccess: (prepared) => {
          const initialScores: Record<string, number> = {};
          prepared.teams.forEach((team) => {
            initialScores[team.id] = 0;
          });

          setTeams(prepared.teams);
          setPassages(prepared.passages);
          setOfflineNotice(prepared.offlineNotice ?? null);
          setCurrentPassageIndex(0);
          setSecondsRemaining(durationSeconds);
          setAnswersByIndex({});
          setUsedHint(false);
          setHints([]);
          setResults([]);
          setSessionScoresByTeamId(initialScores);
          setPhase('handoff');
        },
        onError: (err) => {
          if (err instanceof DomainError) {
            setError(err.message);
            setInlineErrorVisualKind(toErrorVisualKind(err));
          } else {
            setError('Não foi possível iniciar Complete o Versículo. Tente novamente.');
            setInlineErrorVisualKind('generic');
          }
        },
      }
    );
  }, [
    durationSeconds,
    passagesPerTeam,
    requestActions,
    requestState.isRunning,
    selectedPacks,
    translationId,
    useCase,
  ]);

  // Contagem pré-jogo "3, 2, 1, VAI!" (issue #99): a passagem só abre no fim.
  const [preGameStep, setPreGameStep] = useState<PreGameCountdownStep | null>(null);
  const cancelPreGameRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      cancelPreGameRef.current?.();
    },
    []
  );

  const beginTurn = useCallback(() => {
    setAnswersByIndex({});
    setActiveBlankIndex(currentPassage?.blanks[0]?.index ?? 1);
    setUsedHint(false);
    setHints([]);
    setResults([]);
    setSecondsRemaining(durationSeconds);
    setPhase('playing');
  }, [currentPassage, durationSeconds]);

  const startTurn = useCallback(() => {
    if (preGameStep !== null) {
      return;
    }
    setError(null);
    cancelPreGameRef.current = gameFeedback.startPreGameCountdown({
      reduceMotion,
      onStep: setPreGameStep,
      onDone: () => {
        cancelPreGameRef.current = null;
        setPreGameStep(null);
        beginTurn();
      },
    });
  }, [preGameStep, gameFeedback, reduceMotion, beginTurn]);

  const selectBlank = useCallback((blankIndex: number) => {
    setActiveBlankIndex(blankIndex);
  }, []);

  const setAnswer = useCallback(
    (blankIndex: number, text: string) => {
      setAnswersByIndex((prev) => {
        const updated = {
          ...prev,
          [blankIndex]: text,
        };

        if (currentPassage && currentPassage.blanks.length > 1) {
          const nextUnanswered = currentPassage.blanks.find(
            (b) => b.index !== blankIndex && !(updated[b.index] ?? '').trim()
          );
          if (nextUnanswered) {
            setActiveBlankIndex(nextUnanswered.index);
          }
        }

        return updated;
      });
    },
    [currentPassage]
  );

  const revealHint = useCallback(() => {
    if (!currentPassage || usedHint) {
      return;
    }
    const generated = useCase.buildHints(currentPassage);
    setHints(generated);
    setUsedHint(true);
  }, [currentPassage, useCase, usedHint]);

  const submitAnswers = useCallback(() => {
    if (!currentPassage || phase !== 'playing') {
      return;
    }
    const evaluated = evaluateCurrentTurn(currentPassage, answersByIndex, usedHint);
    // Só o envio da equipe vibra acerto/erro; o tempo esgotado já tem a vibração própria.
    const allCorrect = evaluated.every((result) => result.isCorrect);
    void gameFeedback.notifyAnswer(allCorrect ? 'correct' : 'wrong').catch(() => {});
  }, [answersByIndex, currentPassage, evaluateCurrentTurn, gameFeedback, phase, usedHint]);

  const nextTurn = useCallback(async () => {
    if (!currentTeam) {
      return;
    }

    setError(null);
    const pointsEarned = sumResultPoints(results);

    try {
      if (pointsEarned > 0) {
        await useCase.recordTeamScore(currentTeam.id, pointsEarned);
        setTeams((prev) =>
          prev.map((team) =>
            team.id === currentTeam.id
              ? { ...team, score: team.score + pointsEarned }
              : team
          )
        );
      }

      setSessionScoresByTeamId((prev) => ({
        ...prev,
        [currentTeam.id]: (prev[currentTeam.id] ?? 0) + pointsEarned,
      }));

      const nextIndex = currentPassageIndex + 1;
      if (nextIndex >= passages.length) {
        setPhase('finished');
        return;
      }

      setCurrentPassageIndex(nextIndex);
      setAnswersByIndex({});
      setUsedHint(false);
      setHints([]);
      setResults([]);
      setSecondsRemaining(durationSeconds);
      setPhase('handoff');
    } catch (err) {
      if (err instanceof DomainError) {
        setError(err.message);
        setInlineErrorVisualKind(toErrorVisualKind(err));
      } else {
        setError('Não foi possível salvar a pontuação da equipe. Tente novamente.');
        setInlineErrorVisualKind('generic');
      }
    }
  }, [
    currentPassageIndex,
    currentTeam,
    durationSeconds,
    passages.length,
    results,
    useCase,
  ]);

  const restartMatch = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
    setOfflineNotice(null);
    setPassages([]);
    setCurrentPassageIndex(0);
    setAnswersByIndex({});
    setUsedHint(false);
    setHints([]);
    setResults([]);
    setSecondsRemaining(durationSeconds);
    setPhase('setup');
  }, [durationSeconds]);

  const requestExit = useCallback(() => {
    setExitConfirmVisible(true);
  }, []);

  const cancelExit = useCallback(() => {
    setExitConfirmVisible(false);
  }, []);

  const confirmExit = useCallback(() => {
    requestActions.cancel();
    setExitConfirmVisible(false);
    router.replace('/hub');
  }, [requestActions, router]);

  const cancelRequest = useCallback(() => {
    requestActions.cancel();
    setError(null);
  }, [requestActions]);

  const retryRequest = useCallback(async () => {
    setError(null);
    await requestActions.retry();
  }, [requestActions]);

  const goToTeams = useCallback(() => {
    router.push('/teams');
  }, [router]);

  const goToScoreboard = useCallback(() => {
    router.replace('/scoreboard');
  }, [router]);

  return [
    {
      reduceMotion,
      preGameStep,
      loading: loadingTeams || requestState.isLoadingVisible,
      loadError,
      errorVisualKind,
      isLoadingVisible: loadingTeams || requestState.isLoadingVisible,
      isSlow: requestState.isSlow,
      canRetry: requestState.canRetry,
      error,
      inlineErrorVisualKind,
      offlineNotice,
      phase,
      teams,
      selectedPacks,
      translationId,
      durationSeconds,
      passagesPerTeam,
      passages,
      currentPassageIndex,
      currentPassage,
      currentTeam,
      secondsRemaining,
      activeBlankIndex,
      answersByIndex,
      usedHint,
      hints,
      results,
      turnPoints,
      sessionScoresByTeamId,
      exitConfirmVisible,
    },
    {
      setReduceMotion: setReduceMotionValue,
      reloadTeams,
      dismissError,
      dismissOfflineNotice,
      togglePack,
      selectTranslation,
      selectDuration,
      selectPassagesPerTeam,
      startMatch,
      startTurn,
      selectBlank,
      setAnswer,
      revealHint,
      submitAnswers,
      nextTurn,
      restartMatch,
      requestExit,
      cancelExit,
      confirmExit,
      goToTeams,
      goToScoreboard,
      cancelRequest,
      retryRequest,
    },
  ];
}
