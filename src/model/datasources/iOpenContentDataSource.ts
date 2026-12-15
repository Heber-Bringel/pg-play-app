import type {
  ForcaPuzzle,
  MimicaCard,
  QuizQuestion,
} from '@/model/entities/arenaChallenge';
import type { DesenhoCard } from '@/model/entities/drawingChallenge';
import type { QuemSouEuCard } from '@/model/entities/quemSouEuCard';

export interface IOpenContentDataSource {
  listForcaPuzzles(): Promise<ForcaPuzzle[]>;
  listMimicaCards(): Promise<MimicaCard[]>;
  listDesenhoCards(): Promise<DesenhoCard[]>;
  listQuizQuestions(): Promise<QuizQuestion[]>;
  listQuemSouEuCards(): Promise<QuemSouEuCard[]>;
}
