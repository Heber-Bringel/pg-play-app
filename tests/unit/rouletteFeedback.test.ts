import { MemorySoundPreferenceDataSource } from '@/infra/datasources/memorySoundPreferenceDataSource';
import { MemoryHapticService } from '@/infra/services/memoryHapticService';
import { MemorySoundService } from '@/infra/services/memorySoundService';
import { GameFeedbackUseCases } from '@/usecase/gameFeedbackUseCases';

function build(enabled: boolean) {
  const haptic = new MemoryHapticService();
  const sound = new MemorySoundService();
  const useCases = new GameFeedbackUseCases(
    haptic,
    sound,
    new MemorySoundPreferenceDataSource({ enabled })
  );
  return { haptic, sound, useCases };
}

describe('GameFeedbackUseCases — sons da Roleta da Adedonha (Issue #209)', () => {
  it('tique a cada letra: só som, sem vibração', async () => {
    const { haptic, sound, useCases } = build(true);
    await useCases.notifyRouletteTick();
    await useCases.notifyRouletteTick();

    expect(sound.getSoundCounts().rouletteTick).toBe(2);
    expect(haptic.getFeedbackCounts()).toMatchObject({ hits: 0, pulses: 0 });
  });

  it('trava: som + pulso leve, sem o pulso com "Reduzir movimento"', async () => {
    const { haptic, sound, useCases } = build(true);
    await useCases.notifyRouletteLock({ reduceMotion: false });
    await useCases.notifyRouletteLock({ reduceMotion: true });

    expect(sound.getSoundCounts().rouletteLock).toBe(2);
    expect(haptic.getFeedbackCounts().pulses).toBe(1);
  });

  it('letra revelada: som + vibração de acerto', async () => {
    const { haptic, sound, useCases } = build(true);
    await useCases.notifyLetterReveal();

    expect(sound.getSoundCounts().letterReveal).toBe(1);
    expect(haptic.getFeedbackCounts().hits).toBe(1);
  });

  it('com o som desligado, não toca nada mas a trava e a revelação ainda vibram', async () => {
    const { haptic, sound, useCases } = build(false);
    await useCases.notifyRouletteTick();
    await useCases.notifyRouletteLock({ reduceMotion: false });
    await useCases.notifyLetterReveal();

    expect(sound.getSoundCounts()).toMatchObject({ rouletteTick: 0, rouletteLock: 0, letterReveal: 0 });
    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 1, hits: 1 });
  });
});
