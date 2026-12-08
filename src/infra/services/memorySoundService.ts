import type { ISoundService } from '@/model/services/iSoundService';

export type SoundFeedbackCounts = {
  correct: number;
  wrong: number;
  letterWrong: number;
  pass: number;
  timerCalmTick: number;
  timerTick: number;
  timerCritical: number;
  timerExpired: number;
  countdownStep: number;
  gameStart: number;
  rouletteTick: number;
  rouletteLock: number;
  letterReveal: number;
};

export class MemorySoundService implements ISoundService {
  private correct = 0;
  private wrong = 0;
  private letterWrong = 0;
  private pass = 0;
  private timerCalmTick = 0;
  private timerTick = 0;
  private timerCritical = 0;
  private timerExpired = 0;
  private countdownStep = 0;
  private gameStart = 0;
  private rouletteTick = 0;
  private rouletteLock = 0;
  private letterReveal = 0;

  async playCorrect(): Promise<void> {
    this.correct += 1;
  }

  async playWrong(): Promise<void> {
    this.wrong += 1;
  }

  async playLetterWrong(): Promise<void> {
    this.letterWrong += 1;
  }

  async playPass(): Promise<void> {
    this.pass += 1;
  }

  async playTimerCalmTick(): Promise<void> {
    this.timerCalmTick += 1;
  }

  async playTimerTick(): Promise<void> {
    this.timerTick += 1;
    this.timerCritical += 1;
  }

  async playTimerCritical(): Promise<void> {
    this.timerCritical += 1;
    this.timerTick += 1;
  }

  async playTimerExpired(): Promise<void> {
    this.timerExpired += 1;
  }

  async playCountdownStep(): Promise<void> {
    this.countdownStep += 1;
  }

  async playGameStart(): Promise<void> {
    this.gameStart += 1;
  }

  async playRouletteTick(): Promise<void> {
    this.rouletteTick += 1;
  }

  async playRouletteLock(): Promise<void> {
    this.rouletteLock += 1;
  }

  async playLetterReveal(): Promise<void> {
    this.letterReveal += 1;
  }

  getSoundCounts(): SoundFeedbackCounts {
    return {
      correct: this.correct,
      wrong: this.wrong,
      letterWrong: this.letterWrong,
      pass: this.pass,
      timerCalmTick: this.timerCalmTick,
      timerTick: this.timerTick,
      timerCritical: this.timerCritical,
      timerExpired: this.timerExpired,
      countdownStep: this.countdownStep,
      gameStart: this.gameStart,
      rouletteTick: this.rouletteTick,
      rouletteLock: this.rouletteLock,
      letterReveal: this.letterReveal,
    };
  }
}
