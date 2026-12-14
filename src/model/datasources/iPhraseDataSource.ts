import type {
  PhrasePack,
  PhraseChallenge,
  BibleTranslationId,
} from '@/model/entities/phraseChallenge';

export type PhraseOfflineFallbackInfo = {
  requestedTranslationId: BibleTranslationId;
  actualTranslationLabel: string;
};

export interface IPhraseDataSource {
  listPhrases(
    packs?: PhrasePack[],
    translationId?: BibleTranslationId,
    onFallbackToOffline?: (info: PhraseOfflineFallbackInfo) => void
  ): Promise<PhraseChallenge[]>;
}
