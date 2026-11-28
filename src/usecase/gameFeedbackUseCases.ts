import type { ISoundPreferenceDataSource } from '@/model/datasources/iSoundPreferenceDataSource';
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
//   - letra errada (Forca): toque curto + som discreto de letra errada;
//   - passe/pular (Mímica e Quem Sou Eu): toque médio + som curto de passe.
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
      return true;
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
}
