import type {
  ContentPackCategoryByGame,
  ContentPackGameId,
} from '@/model/entities/contentPack';

export interface IContentPackUseCases {
  /** Pacotes do jogo, na ordem em que os chips aparecem. */
  listCategories<GameId extends ContentPackGameId>(
    gameId: GameId
  ): ContentPackCategoryByGame[GameId][];
  /** Marca ou desmarca um pacote; recusa desmarcar o último. */
  toggleCategory<GameId extends ContentPackGameId>(
    gameId: GameId,
    selected: readonly ContentPackCategoryByGame[GameId][],
    category: ContentPackCategoryByGame[GameId]
  ): ContentPackCategoryByGame[GameId][];
}
