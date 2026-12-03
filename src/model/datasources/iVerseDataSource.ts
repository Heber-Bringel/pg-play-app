import type {
  VersePack,
  VersePassage,
  VerseTranslationId,
} from '@/model/entities/versePassage';

export interface IVerseDataSource {
  listPassages(
    packs?: VersePack[],
    translationId?: VerseTranslationId
  ): Promise<VersePassage[]>;
}
