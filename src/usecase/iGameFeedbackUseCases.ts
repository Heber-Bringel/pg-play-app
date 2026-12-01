import type { PreGameCountdownCallbacks } from '@/model/entities/preGameCountdown';

export type TimerFeedbackOptions = {
  reduceMotion: boolean;
};

export type AnswerOutcome = 'correct' | 'wrong';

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
  // Conduz 3 -> 2 -> 1 -> VAI! (1 s por número, VAI! por 600 ms), avisando
  // som e vibração a cada passo. Devolve uma função que cancela a contagem.
  startPreGameCountdown(callbacks: PreGameCountdownCallbacks): () => void;
}
