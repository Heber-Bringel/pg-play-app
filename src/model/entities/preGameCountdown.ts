// Contagem pré-jogo (issue #99, spec 035): "3", "2", "1" e 0 = "VAI!".
export type PreGameCountdownStep = 3 | 2 | 1 | 0;

export const PRE_GAME_FIRST_STEP: PreGameCountdownStep = 3;
// Cada número fica 1 segundo na tela.
export const PRE_GAME_STEP_MS = 1000;
// "VAI!" fica 600 ms antes de a rodada começar.
export const PRE_GAME_GO_MS = 600;

export type PreGameCountdownCallbacks = {
  reduceMotion: boolean;
  onStep: (step: PreGameCountdownStep) => void;
  onDone: () => void;
};
