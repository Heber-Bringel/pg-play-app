import {
  CONTENT_PACKS,
  type ContentPackCategoryByGame,
  type ContentPackGameId,
} from '@/model/entities/contentPack';
import { ValidationError } from '@/model/errors';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';

export const MIN_CONTENT_PACK_MESSAGE =
  'Mantenha pelo menos 1 pacote selecionado.';
const UNKNOWN_CONTENT_PACK_MESSAGE =
  'Pacote de conteúdo inválido para este jogo.';

export function listContentPackCategories<GameId extends ContentPackGameId>(
  gameId: GameId
): ContentPackCategoryByGame[GameId][] {
  return CONTENT_PACKS.filter((pack) => pack.gameId === gameId).map(
    (pack) => pack.category as ContentPackCategoryByGame[GameId]
  );
}

/** Regra comum a todos os jogos: ao menos 1 pacote, e só pacotes do jogo (RF28). */
export function assertContentPackSelection<GameId extends ContentPackGameId>(
  gameId: GameId,
  selected: readonly ContentPackCategoryByGame[GameId][]
): void {
  if (selected.length === 0) {
    throw new ValidationError(MIN_CONTENT_PACK_MESSAGE);
  }
  const known = new Set(listContentPackCategories(gameId));
  if (selected.some((category) => !known.has(category))) {
    throw new ValidationError(UNKNOWN_CONTENT_PACK_MESSAGE);
  }
}

export function toggleContentPack<GameId extends ContentPackGameId>(
  gameId: GameId,
  selected: readonly ContentPackCategoryByGame[GameId][],
  category: ContentPackCategoryByGame[GameId]
): ContentPackCategoryByGame[GameId][] {
  assertContentPackSelection(gameId, [category]);
  const next = new Set(selected);
  if (!next.delete(category)) {
    next.add(category);
  }
  const ordered = listContentPackCategories(gameId).filter((item) =>
    next.has(item)
  );
  assertContentPackSelection(gameId, ordered);
  return ordered;
}

export class ContentPackUseCases implements IContentPackUseCases {
  listCategories<GameId extends ContentPackGameId>(
    gameId: GameId
  ): ContentPackCategoryByGame[GameId][] {
    return listContentPackCategories(gameId);
  }

  toggleCategory<GameId extends ContentPackGameId>(
    gameId: GameId,
    selected: readonly ContentPackCategoryByGame[GameId][],
    category: ContentPackCategoryByGame[GameId]
  ): ContentPackCategoryByGame[GameId][] {
    return toggleContentPack(gameId, selected, category);
  }
}
