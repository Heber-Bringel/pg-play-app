import type { ISoundPreferenceDataSource } from '@/model/datasources/iSoundPreferenceDataSource';
import {
  PRE_GAME_FIRST_STEP,
  PRE_GAME_GO_MS,
  PRE_GAME_STEP_MS,
  type PreGameCountdownCallbacks,
  type PreGameCountdownStep,
} from '@/model/entities/preGameCountdown';
import type { IHapticService } from '@/model/services/iHapticService';
import type { ISoundService } from '@/model/services/iSoundService';
import type {
  AnswerOutcome,
  IGameFeedbackUseCases,
  TimerFeedbackOptions,
} from '@/usecase/iGameFeedbackUseCases';

// Faixa crítica do ExpressiveTimer (design-system/04-componentes/cronometro-expressivo.md).
export const TIMER_CRITICAL_SECONDS = 10;

// Feedback tátil e sonoro dos jogos de 1 celular (issues #77 e #84, specs 026 e 027).
// Cronômetro:
//   - tátil: um pulso leve por segundo nos 10 finais (salvo com "Reduzir movimento") e uma vibração forte ao zerar.
//   - sonoro (se som ligado): tic-tac suave a cada segundo acima de 10s (spec 034, sem vibrar),
//     um bipe a cada segundo nos 10 finais (10s -> 1s) e um som de tempo esgotado ao zerar (1 -> 0).
// Resposta e letra:
//   - acerto: vibração de sucesso + som de acerto;
//   - erro: vibração de erro + som de erro;
//   - quase (palpite do Desenho, #200): só um toque curto, sem som;
//   - letra errada (Forca): toque curto + som discreto de letra errada;
//   - passe/pular (Mímica e Quem Sou Eu): toque médio + som curto de passe.
// Contagem pré-jogo (issue #99, spec 035):
//   - "3", "2", "1": pulso leve (salvo com "Reduzir movimento") + bipe curto;
//   - "VAI!": vibração de sucesso + som de largada.
export class GameFeedbackUseCases implements IGameFeedbackUseCases {
  constructor(
    private readonly hapticService: IHapticService,
    private readonly soundService?: ISoundService,
    private readonly soundPreferenceDataSource?: ISoundPreferenceDataSource
  ) {}

  private async isSoundEnabled(): Promise<boolean> {
    if (!this.soundService) {
      return false;
    }
    if (!this.soundPreferenceDataSource) {
      return true;
    }
    try {
      const preference =
        await this.soundPreferenceDataSource.getSoundPreference();
      return Boolean(preference?.enabled);
    } catch {
      return false;
    }
  }

  async notifyTimerTick(
    previousSeconds: number,
    currentSeconds: number,
    options: TimerFeedbackOptions
  ): Promise<void> {
    if (currentSeconds !== previousSeconds - 1) {
      return;
    }

    if (currentSeconds === 0) {
      // Aviso único de fim de turno: mantido mesmo com "Reduzir movimento".
      const [, soundEnabled] = await Promise.all([
        this.hapticService.triggerTimerExpired(),
        this.isSoundEnabled(),
      ]);
      if (this.soundService && soundEnabled) {
        await this.soundService.playTimerExpired();
      }
      return;
    }

    if (currentSeconds > TIMER_CRITICAL_SECONDS) {
      // Tempo correndo: só o tic-tac suave, sem vibrar, para não cansar o grupo.
      if (this.soundService && (await this.isSoundEnabled())) {
        await this.soundService.playTimerCalmTick();
      }
      return;
    }

    if (currentSeconds > 0 && currentSeconds <= TIMER_CRITICAL_SECONDS) {
      // Dispara pulso tátil e verificação de som em paralelo para zero atraso nos ticks de 1s.
      const [, soundEnabled] = await Promise.all([
        !options.reduceMotion
          ? this.hapticService.triggerTimerPulse()
          : Promise.resolve(),
        this.isSoundEnabled(),
      ]);
      if (this.soundService && soundEnabled) {
        await this.soundService.playTimerTick();
      }
    }
  }

  async notifyAnswer(outcome: AnswerOutcome): Promise<void> {
    if (outcome === 'correct') {
      await this.hapticService.triggerHit();
      if (this.soundService && (await this.isSoundEnabled())) {
        await this.soundService.playCorrect();
      }
      return;
    }
    if (outcome === 'close') {
      // "Quase" do Desenho (#200): só um toque curto, sem som de erro.
      await this.hapticService.triggerLetterWrong();
      return;
    }
    await this.hapticService.triggerAnswerWrong();
    if (this.soundService && (await this.isSoundEnabled())) {
      await this.soundService.playWrong();
    }
  }

  async notifyLetterGuess(isInWord: boolean): Promise<void> {
    // Letra certa não vibra nem toca som, para o teclado não tremer/bipar a cada acerto.
    if (isInWord) {
      return;
    }
    await this.hapticService.triggerLetterWrong();
    if (this.soundService && (await this.isSoundEnabled())) {
      await this.soundService.playLetterWrong();
    }
  }

  async notifyPass(): Promise<void> {
    await this.hapticService.triggerPass();
    if (this.soundService && (await this.isSoundEnabled())) {
      await this.soundService.playPass();
    }
  }

  async notifyCountdownStep(options: TimerFeedbackOptions): Promise<void> {
    // Como no cronômetro: o pulso leve sai com "Reduzir movimento", o bipe fica.
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerTimerPulse()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playCountdownStep();
    }
  }

  async notifyGameStart(): Promise<void> {
    // A largada sempre vibra (critério 5 da #99: sem som, fica só a vibração).
    const [, soundEnabled] = await Promise.all([
      this.hapticService.triggerHit(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playGameStart();
    }
  }

  async notifyRouletteSpin(): Promise<void> {
    // Giro do rolo: só som (a vibração fica para a trava e a revelação).
    if (this.soundService && (await this.isSoundEnabled())) {
      await this.soundService.playRouletteSpin();
    }
  }

  async notifyRouletteLock(options: TimerFeedbackOptions): Promise<void> {
    // Como na contagem pré-jogo: o pulso leve sai com "Reduzir movimento", o som fica.
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerTimerPulse()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playRouletteLock();
    }
  }

  async notifyLetterReveal(): Promise<void> {
    // Marca o início da rodada: vibra sempre (como a largada) e toca o som se ativo.
    const [, soundEnabled] = await Promise.all([
      this.hapticService.triggerHit(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playLetterReveal();
    }
  }

  async notifyDrawerTurnStart(options: TimerFeedbackOptions): Promise<void> {
    // Alerta inicial do desenhista (issue #190): respeita Reduzir movimento e som.
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerHit()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playGameStart();
    }
  }

  async notifyDrawerNudge(options: TimerFeedbackOptions): Promise<void> {
    // Cutucada / lembrete de inatividade do desenhista (issue #190).
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerTimerPulse()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playTimerTick();
    }
  }

  async notifyAdedonhaStop(options: TimerFeedbackOptions): Promise<void> {
    // Grito ADEDONHA! (issue #223): som de buzina/apito + vibração de impacto.
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerTimerExpired()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playTimerExpired();
    }
  }

  async notifyAdedonhaStopTick(
    secondsRemaining: number,
    options: TimerFeedbackOptions
  ): Promise<void> {
    if (secondsRemaining < 1 || secondsRemaining > 3) {
      return;
    }
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerTimerPulse()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playTimerTick();
    }
  }

  async notifyAdedonhaVictory(options: TimerFeedbackOptions): Promise<void> {
    // Celebração do pódio final da Adedonha (issue #223).
    const [, soundEnabled] = await Promise.all([
      !options.reduceMotion
        ? this.hapticService.triggerHit()
        : Promise.resolve(),
      this.isSoundEnabled(),
    ]);
    if (this.soundService && soundEnabled) {
      await this.soundService.playGameStart();
    }
  }

  startPreGameCountdown({
    reduceMotion,
    onStep,
    onDone,
  }: PreGameCountdownCallbacks): () => void {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const runStep = (step: PreGameCountdownStep) => {
      if (cancelled) {
        return;
      }
      onStep(step);
      if (step > 0) {
        void this.notifyCountdownStep({ reduceMotion }).catch(() => {});
        const next = (step - 1) as PreGameCountdownStep;
        timer = setTimeout(() => runStep(next), PRE_GAME_STEP_MS);
        return;
      }
      void this.notifyGameStart().catch(() => {});
      timer = setTimeout(() => {
        timer = null;
        if (!cancelled) {
          onDone();
        }
      }, PRE_GAME_GO_MS);
    };

    runStep(PRE_GAME_FIRST_STEP);

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
  }
}
