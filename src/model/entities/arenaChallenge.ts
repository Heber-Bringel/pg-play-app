import type { ContentDifficulty } from '@/model/entities/difficulty';

export type MimicaCategory =
  | 'Bíblico'
  | 'Filmes e Séries'
  | 'Animais'
  | 'Profissões'
  | 'Esportes'
  | 'Ações do Dia a Dia'
  | 'Cultura Pop'
  | 'Objetos'
  | 'Comidas'
  | 'Brincadeiras';

export type MimicaCard = {
  id: string;
  word: string;
  category: MimicaCategory;
  points: number;
};

export type ForcaCategory =
  | 'Bíblico'
  | 'Animais'
  | 'Países e Cidades'
  | 'Frutas e Comidas'
  | 'Filmes'
  | 'Profissões'
  | 'Esportes'
  | 'Objetos'
  | 'Instrumentos Musicais'
  | 'Corpo Humano'
  | 'Natureza';

export type ForcaPuzzle = {
  id: string;
  word: string;
  hint: string;
  category: ForcaCategory;
  difficulty: ContentDifficulty;
};

export type QuizCategory =
  | 'Bíblico'
  | 'Conhecimentos Gerais'
  | 'Geografia'
  | 'História'
  | 'Ciência'
  | 'Música e Cinema'
  | 'Esportes'
  | 'Natureza e Animais';

export type QuizOptionKey = 'A' | 'B' | 'C' | 'D';

export type QuizOptionItem = {
  key: QuizOptionKey;
  text: string;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: QuizOptionItem[];
  correctKey: QuizOptionKey;
  explanation?: string;
  category: QuizCategory;
  difficulty: ContentDifficulty;
};
