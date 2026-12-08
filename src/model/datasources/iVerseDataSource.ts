import type {
  VersePack,
  VersePassage,
  VerseTranslationId,
} from '@/model/entities/versePassage';

export type VerseOfflineFallbackInfo = {
  requestedTranslationId: VerseTranslationId;
  actualTranslationLabel: string;
};

export interface IVerseDataSource {
  listPassages(
    packs?: VersePack[],
    translationId?: VerseTranslationId,
    onFallbackToOffline?: (info: VerseOfflineFallbackInfo) => void
  ): Promise<VersePassage[]>;
}
