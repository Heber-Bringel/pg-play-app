import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  contentPackUseCases,
  quemSouEuUseCases as defaultQuemSouEuUseCases,
  gameFeedbackUseCases,
} from '@/di/container';
import type {
  QuemSouEuCard,
  QuemSouEuCardResult,
  QuemSouEuDurationOption,
  QuemSouEuPack,
  QuemSouEuTurnOutcome,
} from '@/model/entities/quemSouEuCard';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import type { Team } from '@/model/entities/team';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IQuemSouEuUseCases } from '@/usecase/iQuemSouEuUseCases';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';

export const QUEM_SOU_EU_DURATION_OPTIONS: QuemSouEuDurationOption[] = [
  45, 60, 90,
];

export const QUEM_SOU_EU_ROUNDS_OPTIONS: number[] = [1, 2, 3, 4, 5];

const PREP_COUNTDOWN_SECONDS = 3;
const TILT_COOLDOWN_MS = 1000;
// Exportado para a View animar o selo no mesmo tempo (issue #90).
export const QUEM_SOU_EU_FEEDBACK_DURATION_MS = 1000;

export type QuemSouEuPhase =
  'setup' | 'handoff' | 'countdown' | 'playing' | 'summary' | 'finished';

export type QuemSouEuFeedback = {
  outcome: QuemSouEuTurnOutcome;
  seq: number;
};

export type QuemSouEuState = {
  reduceMotion: boolean;
  loading: boolean;
  loadError: string | null;
  errorVisualKind: ErrorVisualKind | null;
  error: string | null;
  inlineErrorVisualKind: ErrorVisualKind | null;
  sensorError: string | null;
  phase: QuemSouEuPhase;
  teams: Team[];
  availablePacks: QuemSouEuPack[];
  selectedPacks: QuemSouEuPack[];
  packWarning: string | null;
  durationSeconds: QuemSouEuDurationOption;
  roundsPerTeam: number;
  tiltEnabled: boolean;
  tiltAvailable: boolean;
  cards: QuemSouEuCard[];
  currentCardIndex: number;
  currentCard: QuemSouEuCard | null;
  turnIndex: number;
  totalTurns: number;
  currentRound: number;
  currentTeam: Team | null;
  countdownSeconds: number;
  preGameStep: PreGameCountdownStep | null;
  secondsRemaining: number;
  turnResults: QuemSouEuCardResult[];
  turnPoints: number;
  lastFeedback: QuemSouEuFeedback | null;
  deckExhausted: boolean;
  sessionScoresByTeamId: Record<string, number>;
  exitConfirmVisible: boolean;
};

export type QuemSouEuActions = {
  setReduceMotion: (enabled: boolean) => void;
  reloadTeams: () => Promise<void>;
  togglePack: (pack: QuemSouEuPack) => void;
  dismissPackWarning: () => void;
  selectDuration: (seconds: QuemSouEuDurationOption) => void;
  selectRoundsPerTeam: (count: number) => void;
  toggleTiltEnabled: () => void;
  setTiltEnabled: (enabled: boolean) => void;
  switchToButtonsMode: () => void;
  dismissError: () => void;
  dismissSensorError: () => void;
  startMatch: () => Promise<void>;
  startTurn: () => void;
  registerHit: () => void;
  registerPass: () => void;
  nextTurn: () => Promise<void>;
  restartMatch: () => void;
  requestExit: () => void;
  cancelExit: () => void;
  confirmExit: () => void;
  goToTeams: () => void;
  goToScoreboard: () => void;
};

function sumTurnPoints(results: QuemSouEuCardResult[]): number {
  return results.reduce((acc, item) => acc + item.pointsAwarded, 0);
}

export function useQuemSouEuViewModel(
  useCase: IQuemSouEuUseCases = defaultQuemSouEuUseCases,
  gameFeedback: IGameFeedbackUseCases = gameFeedbackUseCases,
  contentPacks: IContentPackUseCases = contentPackUseCases
): [QuemSouEuState, QuemSouEuActions] {
  const router = useRouter();

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] = useState<ErrorVisualKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inlineErrorVisualKind, setInlineErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [sensorError, setSensorError] = useState<string | null>(null);
  const [phase, setPhase] = useState<QuemSouEuPhase>('setup');
  const [teams, setTeams] = useState<Team[]>([]);
  const [availablePacks] = useState<QuemSouEuPack[]>(() =>
    contentPacks.listCategories('quem-sou-eu')
  );
  const [selectedPacks, setSelectedPacks] = useState<QuemSouEuPack[]>(availablePacks);
  // Dois toques antes do próximo render não podem partir da mesma seleção.
  const selectedPacksRef = useRef<QuemSouEuPack[]>(selectedPacks);
  const [packWarning, setPackWarning] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] =
    useState<QuemSouEuDurationOption>(60);
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(2);
  const [tiltEnabled, setTiltEnabled] = useState<boolean>(true);
  const [tiltAvailable, setTiltAvailable] = useState<boolean>(true);
  const [cards, setCards] = useState<QuemSouEuCard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(
    PREP_COUNTDOWN_SECONDS
  );
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60);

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
  const [turnResults, setTurnResults] = useState<QuemSouEuCardResult[]>([]);
  const [lastFeedback, setLastFeedback] = useState<QuemSouEuFeedback | null>(
    null
  );
  const [deckExhausted, setDeckExhausted] = useState<boolean>(false);
  const [sessionScoresByTeamId, setSessionScoresByTeamId] = useState<
    Record<string, number>
  >({});
  const [exitConfirmVisible, setExitConfirmVisible] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<boolean>(false);

  const isMountedRef = useRef<boolean>(true);
  const isOrientationLockedRef = useRef<boolean>(false);
  const isNavigatingAwayRef = useRef<boolean>(false);
  const feedbackSeqRef = useRef<number>(0);
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cardIndexRef = useRef<number>(0);

  const updateCardIndex = useCallback((index: number) => {
    cardIndexRef.current = index;
    setCurrentCardIndex(index);
  }, []);

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimeoutRef.current !== null) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearFeedbackTimer();
      if (isOrientationLockedRef.current) {
        isOrientationLockedRef.current = false;
        void useCase.unlockOrientation().catch(() => {});
      }
    };
  }, [clearFeedbackTimer, useCase]);

  const isLandscapePhase =
    phase === 'handoff' || phase === 'countdown' || phase === 'playing';

  // Trava em modo paisagem apenas nas fases na testa (handoff, countdown e playing)
  // e restaura a orientação vertical nas fases de leitura na mão (setup, summary e finished).
  useEffect(() => {
    if (isExiting) {
      return;
    }
    if (isLandscapePhase) {
      isOrientationLockedRef.current = true;
      void useCase.lockLandscape().catch(() => {});
    } else {
      isOrientationLockedRef.current = false;
      void useCase.unlockOrientation().catch(() => {});
    }
  }, [isExiting, isLandscapePhase, useCase]);

  const reloadTeams = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setErrorVisualKind(null);
    setError(null);
    setInlineErrorVisualKind(null);
    setSensorError(null);
    try {
      const [loadedTeams, sensorAvailable] = await Promise.all([
        useCase.listTeams(),
        useCase.isTiltSensorAvailable(),
      ]);
      setTeams(loadedTeams);
      setTiltAvailable(sensorAvailable);
      // Sem sensor, o único modo possível é Botões
      if (!sensorAvailable) {
        setTiltEnabled(false);
      }
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setLoadError(err.message);
        setErrorVisualKind(toErrorVisualKind(err));
      } else {
        setLoadError('Não foi possível carregar as equipes. Tente novamente.');
        setErrorVisualKind('generic');
      }
    } finally {
      setLoading(false);
    }
  }, [useCase]);

  useEffect(() => {
    void reloadTeams();
  }, [reloadTeams]);

  const currentCard = cards[currentCardIndex] ?? null;
  const currentTeam = teams.length > 0 ? teams[turnIndex % teams.length] : null;
  const totalTurns = teams.length * roundsPerTeam;
  const currentRound =
    teams.length > 0 ? Math.floor(turnIndex / teams.length) + 1 : 1;
  const turnPoints = sumTurnPoints(turnResults);

  const registerOutcome = useCallback(
    (outcome: QuemSouEuTurnOutcome) => {
      if (phase !== 'playing' || exitConfirmVisible || isExiting) {
        return;
      }

      // Enquanto o feedback da carta anterior está na tela, novos gestos e
      // toques são ignorados: a carta respondida continua visível até o fim.
      if (feedbackTimeoutRef.current !== null) {
        return;
      }

      const cardIdx = cardIndexRef.current;
      const card = cards[cardIdx];
      if (!card) {
        return;
      }

      const result = useCase.recordCardOutcome(card, outcome);
      setTurnResults((prev) => [...prev, result]);
      if (outcome === 'hit') {
        void gameFeedback.notifyAnswer('correct');
      } else {
        void gameFeedback.notifyPass();
      }

      feedbackSeqRef.current += 1;
      setLastFeedback({ outcome, seq: feedbackSeqRef.current });

      // Só troca para a próxima carta depois de exibir o feedback sobre a
      // carta que acabou de ser acertada/passada.
      const totalCards = cards.length;
      feedbackTimeoutRef.current = setTimeout(() => {
        feedbackTimeoutRef.current = null;
        if (!isMountedRef.current || isNavigatingAwayRef.current) {
          return;
        }
        setLastFeedback(null);
        const nextCardIdx = cardIdx + 1;
        updateCardIndex(nextCardIdx);
        if (nextCardIdx >= totalCards) {
          setDeckExhausted(true);
          setPhase('summary');
        }
      }, QUEM_SOU_EU_FEEDBACK_DURATION_MS);
    },
    [
      cards,
      exitConfirmVisible,
      gameFeedback,
      isExiting,
      phase,
      updateCardIndex,
      useCase,
    ]
  );

  // Mantém sempre a versão mais recente de registerOutcome acessível ao
  // listener do sensor, sem precisar recriar a inscrição a cada carta.
  const registerOutcomeRef = useRef(registerOutcome);
  useEffect(() => {
    registerOutcomeRef.current = registerOutcome;
  }, [registerOutcome]);

  // Contagem regressiva de 3 segundos antes do turno começar (RF32)
  useEffect(() => {
    if (phase !== 'countdown' || exitConfirmVisible || isExiting) {
      return;
    }

    if (countdownSeconds <= 0) {
      // Largada (issue #99): som de "VAI!" e vibração ao começar o turno.
      void gameFeedback.notifyGameStart();
      setSecondsRemaining(durationSeconds);
      setPhase('playing');
      return;
    }

    const timer = setInterval(() => {
      setCountdownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [
    countdownSeconds,
    durationSeconds,
    exitConfirmVisible,
    gameFeedback,
    isExiting,
    phase,
  ]);

  // Bipe e pulso em "3", "2" e "1" (issue #99). Só depende do número, para
  // abrir/fechar a confirmação de saída não repetir o aviso.
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  useEffect(() => {
    if (phase === 'countdown' && countdownSeconds > 0 && !isExiting) {
      void gameFeedback.notifyCountdownStep({
        reduceMotion: reduceMotionRef.current,
      });
    }
  }, [phase, countdownSeconds, gameFeedback, isExiting]);

  const preGameStep: PreGameCountdownStep | null =
    phase === 'countdown'
      ? countdownSeconds >= 3
        ? 3
        : countdownSeconds === 2
          ? 2
          : 1
      : null;

  // Cronômetro principal do turno (RF10). O intervalo não depende da carta
  // atual, para que responder cartas não reinicie a contagem do segundo.
  useEffect(() => {
    if (phase !== 'playing' || exitConfirmVisible || isExiting) {
      return;
    }

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [exitConfirmVisible, isExiting, phase]);

  // Fim do tempo: a carta atual é descartada sem pontuar (RF34). Se o tempo
  // acabar durante o feedback, a carta já respondida é apenas finalizada.
  useEffect(() => {
    if (
      phase !== 'playing' ||
      exitConfirmVisible ||
      isExiting ||
      secondsRemaining > 0
    ) {
      return;
    }

    clearFeedbackTimer();
    setLastFeedback(null);
    const cardIdx = cardIndexRef.current;
    if (cardIdx < cards.length) {
      const nextCardIdx = cardIdx + 1;
      updateCardIndex(nextCardIdx);
      if (nextCardIdx >= cards.length) {
        setDeckExhausted(true);
      }
    }
    setPhase('summary');
  }, [
    cards.length,
    clearFeedbackTimer,
    exitConfirmVisible,
    isExiting,
    phase,
    secondsRemaining,
    updateCardIndex,
  ]);

  // Assinatura do sensor de inclinação: uma única inscrição por turno ativo
  // (RF33). Recriar a inscrição a cada carta zerava o cooldown e a exigência
  // de voltar à posição neutra, fazendo um único gesto pular várias cartas.
  useEffect(() => {
    if (
      phase !== 'playing' ||
      !tiltEnabled ||
      exitConfirmVisible ||
      isExiting
    ) {
      return;
    }

    const unsubscribe = useCase.subscribeTiltSensor(
      (gesture) => {
        registerOutcomeRef.current(gesture);
      },
      TILT_COOLDOWN_MS,
      (sensorErr) => {
        setSensorError(
          sensorErr.message ||
            'Não foi possível usar o sensor de inclinação. Alterne para o Modo Botões.'
        );
      }
    );

    return () => {
      unsubscribe();
    };
  }, [exitConfirmVisible, isExiting, phase, tiltEnabled, useCase]);

  const togglePack = useCallback((pack: QuemSouEuPack) => {
    setError(null);
    setInlineErrorVisualKind(null);
    setPackWarning(null);
    try {
      const nextPacks = contentPacks.toggleCategory(
        'quem-sou-eu',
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

  const selectDuration = useCallback((seconds: QuemSouEuDurationOption) => {
    setError(null);
    setInlineErrorVisualKind(null);
    setDurationSeconds(seconds);
  }, []);

  const selectRoundsPerTeam = useCallback((count: number) => {
    setError(null);
    setInlineErrorVisualKind(null);
    setRoundsPerTeam(count);
  }, []);

  const toggleTiltEnabled = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
    setSensorError(null);
    setTiltEnabled((prev) => !prev);
  }, []);

  const setTiltEnabledValue = useCallback((enabled: boolean) => {
    setError(null);
    setInlineErrorVisualKind(null);
    setSensorError(null);
    setTiltEnabled(enabled);
  }, []);

  const switchToButtonsMode = useCallback(() => {
    setTiltEnabled(false);
    setSensorError(null);
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
    setInlineErrorVisualKind(null);
  }, []);

  const dismissSensorError = useCallback(() => {
    setSensorError(null);
  }, []);

  const startMatch = useCallback(async () => {
    setPackWarning(null);
    setLoading(true);
    setError(null);
    setInlineErrorVisualKind(null);
    setSensorError(null);
    try {
      const prepared = await useCase.prepareMatch({
        packs: selectedPacks,
        durationSeconds,
        roundsPerTeam,
        tiltEnabled,
      });

      const initialScores: Record<string, number> = {};
      for (const team of prepared.teams) {
        initialScores[team.id] = 0;
      }

      clearFeedbackTimer();
      setTeams(prepared.teams);
      setCards(prepared.cards);
      updateCardIndex(0);
      setTurnIndex(0);
      setTurnResults([]);
      setLastFeedback(null);
      setDeckExhausted(false);
      setSessionScoresByTeamId(initialScores);
      setCountdownSeconds(PREP_COUNTDOWN_SECONDS);
      setSecondsRemaining(prepared.config.durationSeconds);
      setPhase('handoff');
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
        setInlineErrorVisualKind(toErrorVisualKind(err));
      } else {
        setError('Não foi possível iniciar a partida de Quem Sou Eu?. Tente novamente.');
        setInlineErrorVisualKind('generic');
      }
    } finally {
      setLoading(false);
    }
  }, [
    clearFeedbackTimer,
    durationSeconds,
    roundsPerTeam,
    selectedPacks,
    tiltEnabled,
    updateCardIndex,
    useCase,
  ]);

  const startTurn = useCallback(() => {
    if (phase !== 'handoff') {
      return;
    }
    setError(null);
    setTurnResults([]);
    setLastFeedback(null);
    setCountdownSeconds(PREP_COUNTDOWN_SECONDS);
    setPhase('countdown');
  }, [phase]);

  const registerHit = useCallback(() => {
    registerOutcome('hit');
  }, [registerOutcome]);

  const registerPass = useCallback(() => {
    registerOutcome('pass');
  }, [registerOutcome]);

  const nextTurn = useCallback(async () => {
    if (phase !== 'summary') {
      return;
    }

    setError(null);
    const pointsToRecord = sumTurnPoints(turnResults);

    try {
      if (currentTeam && pointsToRecord > 0) {
        await useCase.recordTeamScore(currentTeam.id, pointsToRecord);
        setSessionScoresByTeamId((prev) => ({
          ...prev,
          [currentTeam.id]: (prev[currentTeam.id] ?? 0) + pointsToRecord,
        }));
      }

      clearFeedbackTimer();
      setLastFeedback(null);

      const nextTurnIdx = turnIndex + 1;
      const noMoreCards = deckExhausted || currentCardIndex >= cards.length;
      const allTurnsCompleted = nextTurnIdx >= totalTurns;

      if (noMoreCards || allTurnsCompleted) {
        if (noMoreCards) {
          setDeckExhausted(true);
        }
        setPhase('finished');
        return;
      }

      setTurnIndex(nextTurnIdx);
      setTurnResults([]);
      setCountdownSeconds(PREP_COUNTDOWN_SECONDS);
      setSecondsRemaining(durationSeconds);
      setPhase('handoff');
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        setError(err.message);
        setInlineErrorVisualKind(toErrorVisualKind(err));
      } else {
        setError('Não foi possível registrar os pontos no placar. Tente novamente.');
        setInlineErrorVisualKind('generic');
      }
    }
  }, [
    cards.length,
    clearFeedbackTimer,
    currentCardIndex,
    currentTeam,
    deckExhausted,
    durationSeconds,
    phase,
    totalTurns,
    turnIndex,
    turnResults,
    useCase,
  ]);

  const restartMatch = useCallback(() => {
    clearFeedbackTimer();
    setError(null);
    setTurnResults([]);
    setLastFeedback(null);
    setDeckExhausted(false);
    setTurnIndex(0);
    updateCardIndex(0);
    setPhase('setup');
  }, [clearFeedbackTimer, updateCardIndex]);

  const exitWithReplace = useCallback(
    async (targetRoute: '/hub' | '/scoreboard') => {
      if (isNavigatingAwayRef.current) {
        return;
      }
      isNavigatingAwayRef.current = true;
      clearFeedbackTimer();
      setIsExiting(true);
      setExitConfirmVisible(false);
      try {
        await useCase.unlockOrientation();
        isOrientationLockedRef.current = false;
      } catch {
        // Falha de orientação nativa nunca deve impedir o retorno ao Hub/Placar.
      } finally {
        isNavigatingAwayRef.current = false;
      }
      if (isMountedRef.current) {
        router.replace(targetRoute);
      }
    },
    [clearFeedbackTimer, router, useCase]
  );

  const requestExit = useCallback(() => {
    if (phase === 'setup' || phase === 'finished') {
      void exitWithReplace('/hub');
      return;
    }
    setExitConfirmVisible(true);
  }, [exitWithReplace, phase]);

  const cancelExit = useCallback(() => {
    setExitConfirmVisible(false);
  }, []);

  const confirmExit = useCallback(() => {
    void exitWithReplace('/hub');
  }, [exitWithReplace]);

  const goToTeams = useCallback(() => {
    void useCase
      .unlockOrientation()
      .catch(() => {})
      .finally(() => {
        isOrientationLockedRef.current = false;
        if (isMountedRef.current) {
          router.push('/teams');
        }
      });
  }, [router, useCase]);

  const goToScoreboard = useCallback(() => {
    void exitWithReplace('/scoreboard');
  }, [exitWithReplace]);

  return [
    {
      reduceMotion,
      loading,
      loadError,
      errorVisualKind,
      error,
      inlineErrorVisualKind,
      sensorError,
      phase,
      teams,
      availablePacks,
      selectedPacks,
      packWarning,
      durationSeconds,
      roundsPerTeam,
      tiltEnabled,
      tiltAvailable,
      cards,
      currentCardIndex,
      currentCard,
      turnIndex,
      totalTurns,
      currentRound,
      currentTeam,
      countdownSeconds,
      preGameStep,
      secondsRemaining,
      turnResults,
      turnPoints,
      lastFeedback,
      deckExhausted,
      sessionScoresByTeamId,
      exitConfirmVisible,
    },
    {
      setReduceMotion: setReduceMotionValue,
      reloadTeams,
      togglePack,
      dismissPackWarning,
      selectDuration,
      selectRoundsPerTeam,
      toggleTiltEnabled,
      setTiltEnabled: setTiltEnabledValue,
      switchToButtonsMode,
      dismissError,
      dismissSensorError,
      startMatch,
      startTurn,
      registerHit,
      registerPass,
      nextTurn,
      restartMatch,
      requestExit,
      cancelExit,
      confirmExit,
      goToTeams,
      goToScoreboard,
    },
  ];
}
