import type {
  IPhraseDataSource,
  PhraseOfflineFallbackInfo,
} from '@/model/datasources/iPhraseDataSource';
import type {
  BibleTranslationId,
  PhraseChallenge,
  PhrasePack,
} from '@/model/entities/phraseChallenge';

export type PhraseSource = {
  packs: readonly PhrasePack[];
  dataSource: IPhraseDataSource;
};

/**
 * Reúne fontes de frases e repassa a cada uma só os pacotes dela. Fonte sem
 * pacote pedido não é consultada: sem pacote bíblico, a API não é chamada.
 */
export class CompositePhraseDataSource implements IPhraseDataSource {
  constructor(private readonly sources: PhraseSource[]) {}

  async listPhrases(
    packs?: PhrasePack[],
    translationId?: BibleTranslationId,
    onFallbackToOffline?: (info: PhraseOfflineFallbackInfo) => void
  ): Promise<PhraseChallenge[]> {
    const lists = await Promise.all(
      this.sources.map(async ({ packs: sourcePacks, dataSource }) => {
        const requested = packs
          ? packs.filter((pack) => sourcePacks.includes(pack))
          : [...sourcePacks];
        return requested.length > 0
          ? dataSource.listPhrases(requested, translationId, onFallbackToOffline)
          : [];
      })
    );
    return lists.flat();
  }
}
