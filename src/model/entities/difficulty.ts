export type ContentDifficulty = 'facil' | 'medio' | 'dificil';

export type DifficultyFilter = ContentDifficulty | 'misto';

export const DIFFICULTY_FILTER_OPTIONS: readonly DifficultyFilter[] = [
  'facil',
  'medio',
  'dificil',
  'misto',
];

export const DEFAULT_DIFFICULTY_FILTER: DifficultyFilter = 'misto';

export const DIFFICULTY_LABELS: Readonly<Record<DifficultyFilter, string>> = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
  misto: 'Misto',
};
