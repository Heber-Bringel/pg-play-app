import { MemorySoundPreferenceDataSource } from '@/infra/datasources/memorySoundPreferenceDataSource';
import { MemoryHapticService } from '@/infra/services/memoryHapticService';
import { MemorySoundService } from '@/infra/services/memorySoundService';
import { GameFeedbackUseCases } from '@/usecase/gameFeedbackUseCases';
import {
  PRE_GAME_GO_MS,
  PRE_GAME_STEP_MS,
} from '@/model/entities/preGameCountdown';

// Feedback tátil e sonoro do cronômetro, acerto, erro e passe (issues #77 e #84, specs 026 e 027).

async function runCountdown(
  useCases: GameFeedbackUseCases,
  from: number,
  reduceMotion: boolean
): Promise<void> {
  for (let seconds = from; seconds > 0; seconds -= 1) {
    await useCases.notifyTimerTick(seconds, seconds - 1, { reduceMotion });
  }
}

describe('GameFeedbackUseCases — vibração do cronômetro (#77)', () => {
  it('pulsa a cada segundo de 10 a 1 e vibra forte ao zerar', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await runCountdown(useCases, 15, false);

    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 10, expired: 1 });
  });

  it('não vibra acima de 10 segundos', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await useCases.notifyTimerTick(12, 11, { reduceMotion: false });
    await useCases.notifyTimerTick(11, 10, { reduceMotion: false });

    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 1, expired: 0 });
  });

  it('com "Reduzir movimento" não pulsa, mas mantém a vibração de tempo esgotado', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await runCountdown(useCases, 15, true);

    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 0, expired: 1 });
  });

  it.each([
    ['o turno reinicia (0 → 60)', 0, 60],
    ['o valor se repete (5 → 5)', 5, 5],
    ['o cronômetro pula segundos (12 → 8)', 12, 8],
    ['o cronômetro pula direto para 0 (3 → 0)', 3, 0],
  ])('não vibra quando %s', async (_caso, previous, current) => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await useCases.notifyTimerTick(previous, current, { reduceMotion: false });

    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 0, expired: 0 });
  });

  it('não interfere nos contadores de acerto e passe do Quem Sou Eu', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await runCountdown(useCases, 3, false);

    expect(haptic.getCounts()).toEqual({ hits: 0, passes: 0 });
  });
});

describe('GameFeedbackUseCases — vibração de acerto e erro (#77)', () => {
  it('acerto vibra sucesso e erro vibra a notificação de erro', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await useCases.notifyAnswer('correct');
    await useCases.notifyAnswer('wrong');
    await useCases.notifyAnswer('wrong');

    expect(haptic.getFeedbackCounts()).toEqual({
      hits: 1,
      pulses: 0,
      expired: 0,
      answersWrong: 2,
      lettersWrong: 0,
    });
  });

  it('palpite "quase" do Desenho vibra só um toque curto, sem som de erro (#200)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyAnswer('close');

    expect(haptic.getFeedbackCounts()).toEqual({
      hits: 0,
      pulses: 0,
      expired: 0,
      answersWrong: 0,
      lettersWrong: 1,
    });
    expect(sound.getSoundCounts()).toMatchObject({
      correct: 0,
      wrong: 0,
      letterWrong: 0,
    });
  });

  it('letra errada vibra um toque curto e letra certa não vibra', async () => {
    const haptic = new MemoryHapticService();
    const useCases = new GameFeedbackUseCases(haptic);

    await useCases.notifyLetterGuess(true);
    await useCases.notifyLetterGuess(false);

    expect(haptic.getFeedbackCounts()).toEqual({
      hits: 0,
      pulses: 0,
      expired: 0,
      answersWrong: 0,
      lettersWrong: 1,
    });
  });
});

describe('GameFeedbackUseCases — sons de jogo, contagem regressiva e preferência de som (#84, #92)', () => {
  it('toca tic-tac suave acima de 10s, som ritmado (playTimerTick) nos 10s finais (10s → 1s) e apito de tempo esgotado em 0s (#92, spec 034)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await runCountdown(useCases, 15, false);

    // 14, 13, 12 e 11 tocam o tic-tac suave, sem vibrar.
    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 10, expired: 1 });
    expect(sound.getSoundCounts()).toEqual({
      correct: 0,
      wrong: 0,
      letterWrong: 0,
      pass: 0,
      timerCalmTick: 4,
      timerTick: 10,
      timerCritical: 10,
      timerExpired: 1,
      countdownStep: 0,
      gameStart: 0,
      rouletteSpin: 0,
      rouletteLock: 0,
      letterReveal: 0,
    });
  });

  it('com "Reduzir movimento" e som ligado, não pulsa vibração mas mantém os 10 ticks sonoros nos últimos 10s (#92)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await runCountdown(useCases, 12, true);

    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 0, expired: 1 });
    expect(sound.getSoundCounts()).toMatchObject({
      timerCalmTick: 1,
      timerTick: 10,
      timerExpired: 1,
      countdownStep: 0,
      gameStart: 0,
      rouletteSpin: 0,
      rouletteLock: 0,
      letterReveal: 0,
    });
  });

  it('não repete o tic-tac suave quando o mesmo segundo é reavisado (spec 034)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyTimerTick(60, 60, { reduceMotion: false });
    await useCases.notifyTimerTick(60, 59, { reduceMotion: false });
    await useCases.notifyTimerTick(59, 59, { reduceMotion: true });

    expect(sound.getSoundCounts().timerCalmTick).toBe(1);
    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 0, expired: 0 });
  });

  it('toca os sons de acerto, erro, letra errada e passe quando o som está ligado', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyAnswer('correct');
    await useCases.notifyAnswer('wrong');
    await useCases.notifyLetterGuess(true);
    await useCases.notifyLetterGuess(false);
    await useCases.notifyPass();

    expect(sound.getSoundCounts()).toEqual({
      correct: 1,
      wrong: 1,
      letterWrong: 1,
      pass: 1,
      timerCalmTick: 0,
      timerTick: 0,
      timerCritical: 0,
      timerExpired: 0,
      countdownStep: 0,
      gameStart: 0,
      rouletteSpin: 0,
      rouletteLock: 0,
      letterReveal: 0,
    });
    expect(haptic.getCounts()).toEqual({ hits: 1, passes: 1 });
  });

  it('com o som desligado (enabled: false), continua vibrando mas não reproduz nenhum som', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: false });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyAnswer('correct');
    await useCases.notifyAnswer('wrong');
    await useCases.notifyLetterGuess(false);
    await useCases.notifyPass();
    await runCountdown(useCases, 12, false);

    expect(sound.getSoundCounts()).toEqual({
      correct: 0,
      wrong: 0,
      letterWrong: 0,
      pass: 0,
      timerCalmTick: 0,
      timerTick: 0,
      timerCritical: 0,
      timerExpired: 0,
      countdownStep: 0,
      gameStart: 0,
      rouletteSpin: 0,
      rouletteLock: 0,
      letterReveal: 0,
    });
    expect(haptic.getFeedbackCounts()).toEqual({
      hits: 1,
      pulses: 10,
      expired: 1,
      answersWrong: 1,
      lettersWrong: 1,
    });
    expect(haptic.getCounts()).toEqual({ hits: 1, passes: 1 });
  });
});

describe('GameFeedbackUseCases — contagem pré-jogo "3, 2, 1, VAI!" (#99)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const flush = async () => {
    // Deixa as promessas de som/vibração de cada passo terminarem.
    for (let i = 0; i < 5; i += 1) {
      await Promise.resolve();
    }
  };

  it('passa por 3, 2, 1 e VAI! (1 s por número, 600 ms no VAI!) com bipes, pulsos e largada', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);
    const steps: number[] = [];
    const onDone = jest.fn();

    useCases.startPreGameCountdown({
      reduceMotion: false,
      onStep: (step) => steps.push(step),
      onDone,
    });
    expect(steps).toEqual([3]);

    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3);
    expect(steps).toEqual([3, 2, 1, 0]);
    expect(onDone).not.toHaveBeenCalled();

    jest.advanceTimersByTime(PRE_GAME_GO_MS);
    expect(onDone).toHaveBeenCalledTimes(1);
    await flush();

    expect(sound.getSoundCounts()).toMatchObject({ countdownStep: 3, gameStart: 1 });
    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 3, hits: 1 });
  });

  it('com o som desligado, mantém só a vibração; com "Reduzir movimento", tira os pulsos dos números', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: false });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    useCases.startPreGameCountdown({
      reduceMotion: true,
      onStep: () => {},
      onDone: () => {},
    });
    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
    await flush();

    expect(sound.getSoundCounts()).toMatchObject({ countdownStep: 0, gameStart: 0 });
    expect(haptic.getFeedbackCounts()).toMatchObject({ pulses: 0, hits: 1 });
  });

  it('cancelar interrompe a contagem e não chama onDone', () => {
    const useCases = new GameFeedbackUseCases(new MemoryHapticService());
    const steps: number[] = [];
    const onDone = jest.fn();

    const cancel = useCases.startPreGameCountdown({
      reduceMotion: false,
      onStep: (step) => steps.push(step),
      onDone,
    });
    jest.advanceTimersByTime(PRE_GAME_STEP_MS);
    cancel();
    jest.advanceTimersByTime(PRE_GAME_STEP_MS * 5);

    expect(steps).toEqual([3, 2]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('não assume som ligado quando falha a leitura de soundPreferenceDataSource (#187)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const failingPref = {
      getSoundPreference: async () => {
        throw new Error('storage read fail');
      },
      setSoundPreference: async () => {},
    };
    const useCases = new GameFeedbackUseCases(haptic, sound, failingPref);

    await useCases.notifyAnswer('correct');

    expect(haptic.getCounts().hits).toBe(1);
    expect(sound.getSoundCounts().correct).toBe(0);
  });

  it('deve disparar notifyDrawerTurnStart e notifyDrawerNudge respeitando som e Reduzir movimento (Issue #190 / Spec 071)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyDrawerTurnStart({ reduceMotion: false });
    await useCases.notifyDrawerNudge({ reduceMotion: false });
    expect(haptic.getFeedbackCounts()).toMatchObject({ hits: 1, pulses: 1 });
    expect(sound.getSoundCounts()).toMatchObject({ gameStart: 1, timerTick: 1 });

    // Com Reduzir movimento ativo: suprime vibração mas mantém som
    await useCases.notifyDrawerTurnStart({ reduceMotion: true });
    await useCases.notifyDrawerNudge({ reduceMotion: true });
    expect(haptic.getFeedbackCounts()).toMatchObject({ hits: 1, pulses: 1 });
    expect(sound.getSoundCounts()).toMatchObject({ gameStart: 2, timerTick: 2 });

    // Com som desligado: não reproduz áudio
    await pref.setSoundPreference({ enabled: false });
    await useCases.notifyDrawerTurnStart({ reduceMotion: false });
    await useCases.notifyDrawerNudge({ reduceMotion: false });
    expect(haptic.getFeedbackCounts()).toMatchObject({ hits: 2, pulses: 2 });
    expect(sound.getSoundCounts()).toMatchObject({ gameStart: 2, timerTick: 2 });
  });

  it('deve disparar notifyAdedonhaStop, notifyAdedonhaStopTick (3..1) e notifyAdedonhaVictory (#223)', async () => {
    const haptic = new MemoryHapticService();
    const sound = new MemorySoundService();
    const pref = new MemorySoundPreferenceDataSource({ enabled: true });
    const useCases = new GameFeedbackUseCases(haptic, sound, pref);

    await useCases.notifyAdedonhaStop({ reduceMotion: false });
    await useCases.notifyAdedonhaStopTick(5, { reduceMotion: false });
    await useCases.notifyAdedonhaStopTick(4, { reduceMotion: false });
    await useCases.notifyAdedonhaStopTick(3, { reduceMotion: false });
    await useCases.notifyAdedonhaStopTick(1, { reduceMotion: false });
    await useCases.notifyAdedonhaStopTick(0, { reduceMotion: false });
    await useCases.notifyAdedonhaVictory({ reduceMotion: false });

    expect(haptic.getFeedbackCounts()).toMatchObject({
      expired: 1,
      pulses: 2,
      hits: 1,
    });
    expect(sound.getSoundCounts()).toMatchObject({
      timerExpired: 1,
      timerTick: 2,
      gameStart: 1,
    });

    // Com Reduzir movimento ativo: suprime vibração mas mantém áudio
    await useCases.notifyAdedonhaStop({ reduceMotion: true });
    await useCases.notifyAdedonhaStopTick(2, { reduceMotion: true });
    await useCases.notifyAdedonhaVictory({ reduceMotion: true });

    expect(haptic.getFeedbackCounts()).toMatchObject({
      expired: 1,
      pulses: 2,
      hits: 1,
    });
    expect(sound.getSoundCounts()).toMatchObject({
      timerExpired: 2,
      timerTick: 3,
      gameStart: 2,
    });
  });
});
