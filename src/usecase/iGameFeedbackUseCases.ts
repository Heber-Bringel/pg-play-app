import type { PreGameCountdownCallbacks } from '@/model/entities/preGameCountdown';

export type TimerFeedbackOptions = {
  reduceMotion: boolean;
};

// `close`: palpite quase certo do Desenho (#200).
export type AnswerOutcome = 'correct' | 'close' | 'wrong';

export interface IGameFeedbackUseCases {
  notifyTimerTick(
    previousSeconds: number,
    currentSeconds: number,
    options: TimerFeedbackOptions
  ): Promise<void>;
  notifyAnswer(outcome: AnswerOutcome): Promise<void>;
  notifyLetterGuess(isInWord: boolean): Promise<void>;
  notifyPass(): Promise<void>;
  // Contagem pré-jogo (issue #99): passos "3", "2" e "1".
  notifyCountdownStep(options: TimerFeedbackOptions): Promise<void>;
  // Contagem pré-jogo (issue #99): "VAI!", a rodada começa.
  notifyGameStart(): Promise<void>;
  // Roleta da Adedonha (issue #209): o rolo arrancou; toca o som de giro (só som).
  notifyRouletteSpin(): Promise<void>;
  // Roleta da Adedonha (issue #209): o rolo travou na letra (som + pulso leve).
  notifyRouletteLock(options: TimerFeedbackOptions): Promise<void>;
  // Roleta da Adedonha (issue #209): a letra salta e explode em partículas (som + vibração de acerto).
  notifyLetterReveal(): Promise<void>;
  // Desenho Relâmpago (issue #190): alerta inicial ao desenhista da vez (respeitando reduceMotion e soundEnabled).
  notifyDrawerTurnStart(options: TimerFeedbackOptions): Promise<void>;
  // Desenho Relâmpago (issue #190): lembrete / cutucada quando o desenhista está inativo.
  notifyDrawerNudge(options: TimerFeedbackOptions): Promise<void>;
  // Adedonha Bíblica (issue #223): grito ADEDONHA!, tique final (3s->1s) e vitória no pódio.
  notifyAdedonhaStop(options: TimerFeedbackOptions): Promise<void>;
  notifyAdedonhaStopTick(
    secondsRemaining: number,
    options: TimerFeedbackOptions
  ): Promise<void>;
  notifyAdedonhaVictory(options: TimerFeedbackOptions): Promise<void>;
  // Conduz 3 -> 2 -> 1 -> VAI! (1 s por número, VAI! por 600 ms), avisando
  // som e vibração a cada passo. Devolve uma função que cancela a contagem.
  startPreGameCountdown(callbacks: PreGameCountdownCallbacks): () => void;
}
