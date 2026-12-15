import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  fraseUseCases as defaultFraseUseCases,
  gameFeedbackUseCases,
} from '@/di/container';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import type {
  PhraseBlankResult,
  PhraseDurationOption,
  PhraseHint,
  PhrasePack,
  PhraseChallenge,
  BibleTranslationId,
} from '@/model/entities/phraseChallenge';
import { BIBLE_PHRASE_PACKS } from '@/model/entities/phraseChallenge';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IFraseUseCases } from '@/usecase/iFraseUseCases';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import { useProgressiveRequestViewModel } from '@/viewmodel/useProgressiveRequestViewModel';

export const PHRASE_DURATION_OPTIONS: PhraseDurationOption[] = [30, 45, 60];

export const PHRASE_ROUNDS_OPTIONS: number[] = [1, 2, 3, 4, 5];

export const BIBLE_TRANSLATION_OPTIONS: Array<{
  id: BibleTranslationId;
  label: string;
}> = [
  { id: 'por_onbv', label: 'Nova Bíblia Viva (NBV)' },
  { id: 'por_blj', label: 'Bíblia Livre' },
];

export type FrasePhase =
  | 'setup'
  | 'handoff'
  | 'playing'
  | 'review'
  | 'finished';

export type FraseState = {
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
  phase: FrasePhase;
  teams: Team[];
  availablePacks: PhrasePack[];
  selectedPacks: PhrasePack[];
  packWarning: string | null;
  hasBiblePack: boolean;
  translationId: BibleTranslationId;
  durationSeconds: PhraseDurationOption;
  phrasesPerTeam: number;
  phrases: PhraseChallenge[];
  currentPhraseIndex: number;
  currentPhrase: PhraseChallenge | null;
  currentTeam: Team | null;
  secondsRemaining: number;
  activeBlankIndex: number;
  answersByIndex: Record<number, string>;
  usedHint: boolean;
  hints: PhraseHint[];
  results: PhraseBlankResult[];
  turnPoints: number;
  sessionScoresByTeamId: Record<string, number>;
  exitConfirmVisible: boolean;
};

export type FraseActions = {
  setReduceMotion: (enabled: boolean) => void;
  reloadTeams: () => Promise<void>;
  dismissError: () => void;
  dismissOfflineNotice: () => void;
  togglePack: (pack: PhrasePack) => void;
  dismissPackWarning: () => void;
  selectTranslation: (translationId: BibleTranslationId) => void;
  selectDuration: (seconds: PhraseDurationOption) => void;
  selectPhrasesPerTeam: (count: number) => void;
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

function sumResultPoints(results: PhraseBlankResult[]): number {
  return results.reduce((acc, item) => acc + item.pointsAwarded, 0);
}

export function useFraseViewModel(
  useCase: IFraseUseCases = defaultFraseUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [FraseState, FraseActions] {
  const router = useRouter();

  const [loadingTeams, setLoadingTeams] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [requestState, requestActions] = useProgressiveRequestViewModel();
  const [error, setError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<FrasePhase>('setup');
  const [teams, setTeams] = useState<Team[]>([]);
  const [availablePacks] = useState<PhrasePack[]>(() =>
    contentPacks.listCategories('frase')
  );
  const [selectedPacks, setSelectedPacks] = useState<PhrasePack[]>(availablePacks);
  // Dois toques antes do próximo render não podem partir da mesma seleção.
  const selectedPacksRef = useRef<PhrasePack[]>(selectedPacks);
  const [packWarning, setPackWarning] = useState<string | null>(null);
  const [translationId, setTranslationId] =
    useState<BibleTranslationId>('por_onbv');
  const [durationSeconds, setDurationSeconds] =
    useState<PhraseDurationOption>(45);
  const [phrasesPerTeam, setPhrasesPerTeam] = useState<number>(3);
  const [phrases, setPhrases] = useState<PhraseChallenge[]>([]);
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState<number>(0);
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
  const [hints, setHints] = useState<PhraseHint[]>([]);
  const [results, setResults] = useState<PhraseBlankResult[]>([]);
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

  const currentPhrase = phrases[currentPhraseIndex] ?? null;
  const currentTeam =
    teams.length > 0 ? teams[currentPhraseIndex % teams.length] : null;
  const turnPoints = sumResultPoints(results);

  const evaluateCurrentTurn = useCallback(
    (phrase: PhraseChallenge, answers: Record<number, string>, hintUsed: boolean) => {
      const evaluated = useCase.evaluateAnswers(phrase, answers, hintUsed);
      setResults(evaluated);
      setPhase('review');
      return evaluated;
    },
    [useCase]
  );

  const hasCurrentPhrase = currentPhrase !== null;
  const answersByIndexRef = useRef(answersByIndex);
  answersByIndexRef.current = answersByIndex;
  const usedHintRef = useRef(usedHint);
  usedHintRef.current = usedHint;

  useEffect(() => {
    if (phase !== 'playing' || exitConfirmVisible || !hasCurrentPhrase) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [exitConfirmVisible, hasCurrentPhrase, phase]);

  useEffect(() => {
    if (
      phase !== 'playing' ||
      exitConfirmVisible ||
      !currentPhrase ||
      secondsRemaining > 0
    ) {
      return;
    }

    evaluateCurrentTurn(
      currentPhrase,
      answersByIndexRef.current,
      usedHintRef.current
    );
  }, [
    currentPhrase,
    evaluateCurrentTurn,
    exitConfirmVisible,
    phase,
    secondsRemaining,
  ]);

  const togglePack = useCallback((pack: PhrasePack) => {
    setError(null);
    setPackWarning(null);
    try {
      const nextPacks = contentPacks.toggleCategory(
        'frase',
        selectedPacksRef.current,
        pack
      );
      selectedPacksRef.current = nextPacks;
      setSelectedPacks(nextPacks);
    } catch (err: unknown) {
      setPackWarning(
        err instanceof DomainError
          ? err.message
          : 'Não foi possível atualizar os pacotes. Tente novamente.'
      );
    }
  }, [contentPacks]);

  const dismissPackWarning = useCallback(() => {
    setPackWarning(null);
  }, []);

  const selectTranslation = useCallback((nextTranslationId: BibleTranslationId) => {
    setError(null);
    setTranslationId(nextTranslationId);
  }, []);

  const selectDuration = useCallback((seconds: PhraseDurationOption) => {
    setError(null);
    setDurationSeconds(seconds);
    setSecondsRemaining(seconds);
  }, []);

  const selectPhrasesPerTeam = useCallback((count: number) => {
    setError(null);
    setPhrasesPerTeam(count);
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
  }, []);

  const dismissOfflineNotice = useCallback(() => {
    setOfflineNotice(null);
  }, []);

  const startMatch = useCallback(async () => {
    setPackWarning(null);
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
          phrasesPerTeam,
          translationId,
        }),
      {
        onSuccess: (prepared) => {
          const initialScores: Record<string, number> = {};
          prepared.teams.forEach((team) => {
            initialScores[team.id] = 0;
          });

          setTeams(prepared.teams);
          setPhrases(prepared.phrases);
          setOfflineNotice(prepared.offlineNotice ?? null);
          setCurrentPhraseIndex(0);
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
            setError('Não foi possível iniciar Complete a Frase. Tente novamente.');
            setInlineErrorVisualKind('generic');
          }
        },
      }
    );
  }, [
    durationSeconds,
    phrasesPerTeam,
    requestActions,
    requestState.isRunning,
    selectedPacks,
    translationId,
    useCase,
  ]);

  // Contagem pré-jogo "3, 2, 1, VAI!" (issue #99): a frase só abre no fim.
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
    setActiveBlankIndex(currentPhrase?.blanks[0]?.index ?? 1);
    setUsedHint(false);
    setHints([]);
    setResults([]);
    setSecondsRemaining(durationSeconds);
    setPhase('playing');
  }, [currentPhrase, durationSeconds]);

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

        if (currentPhrase && currentPhrase.blanks.length > 1) {
          const nextUnanswered = currentPhrase.blanks.find(
            (b) => b.index !== blankIndex && !(updated[b.index] ?? '').trim()
          );
          if (nextUnanswered) {
            setActiveBlankIndex(nextUnanswered.index);
          }
        }

        return updated;
      });
    },
    [currentPhrase]
  );

  const revealHint = useCallback(() => {
    if (!currentPhrase || usedHint) {
      return;
    }
    const generated = useCase.buildHints(currentPhrase);
    setHints(generated);
    setUsedHint(true);
  }, [currentPhrase, useCase, usedHint]);

  const submitAnswers = useCallback(() => {
    if (!currentPhrase || phase !== 'playing') {
      return;
    }
    const evaluated = evaluateCurrentTurn(currentPhrase, answersByIndex, usedHint);
    // Só o envio da equipe vibra acerto/erro; o tempo esgotado já tem a vibração própria.
    const allCorrect = evaluated.every((result) => result.isCorrect);
    void gameFeedback.notifyAnswer(allCorrect ? 'correct' : 'wrong').catch(() => {});
  }, [answersByIndex, currentPhrase, evaluateCurrentTurn, gameFeedback, phase, usedHint]);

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

      const nextIndex = currentPhraseIndex + 1;
      if (nextIndex >= phrases.length) {
        setPhase('finished');
        return;
      }

      setCurrentPhraseIndex(nextIndex);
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
    currentPhraseIndex,
    currentTeam,
    durationSeconds,
    phrases.length,
    results,
    useCase,
  ]);

  const restartMatch = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
    setOfflineNotice(null);
    setPhrases([]);
    setCurrentPhraseIndex(0);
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
      availablePacks,
      selectedPacks,
      packWarning,
      hasBiblePack: selectedPacks.some((pack) =>
        BIBLE_PHRASE_PACKS.includes(pack)
      ),
      translationId,
      durationSeconds,
      phrasesPerTeam,
      phrases,
      currentPhraseIndex,
      currentPhrase,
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
      dismissPackWarning,
      selectTranslation,
      selectDuration,
      selectPhrasesPerTeam,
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
