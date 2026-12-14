import { MemoryBiblePhraseDataSource } from '@/infra/datasources/memoryBiblePhraseDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryIbgeForcaDataSource } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryOpenContentDataSource } from '@/infra/datasources/memoryOpenContentDataSource';
import { MemoryQuemSouEuDataSource } from '@/infra/datasources/memoryQuemSouEuDataSource';
import { MemorySayingPhraseDataSource } from '@/infra/datasources/memorySayingPhraseDataSource';
import {
  CONTENT_PACKS,
  type ContentPackGameId,
} from '@/model/entities/contentPack';
import { BIBLE_PHRASE_PACKS } from '@/model/entities/phraseChallenge';
import { ValidationError } from '@/model/errors';
import { ADEDONHA_COLUMNS_BY_PACK } from '@/usecase/adedonhaUseCases';
import {
  assertContentPackSelection,
  ContentPackUseCases,
  MIN_CONTENT_PACK_MESSAGE,
} from '@/usecase/contentPackUseCases';

const GAMES: ContentPackGameId[] = [
  'mimica',
  'quiz',
  'forca',
  'desenho',
  'adedonha',
  'quem-sou-eu',
  'frase',
];

const RELIGIOUS_PACKS: ReadonlySet<string> = new Set([
  'Bíblico',
  ...BIBLE_PHRASE_PACKS,
]);

const useCases = new ContentPackUseCases();
const openContent = new MemoryOpenContentDataSource();
const catalog = MemoryGameCatalogDataSource.withExternalContent({
  ibge: new MemoryIbgeForcaDataSource(),
  openContent,
});
const quemSouEu = new MemoryQuemSouEuDataSource(undefined, openContent);

describe('ContentPackUseCases (RF28, #236)', () => {
  it('cobre todos os jogos com pacotes, sem id repetido', () => {
    expect(new Set(CONTENT_PACKS.map((pack) => pack.gameId))).toEqual(
      new Set(GAMES)
    );
    const ids = CONTENT_PACKS.map((pack) => pack.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe.each(GAMES)('%s', (gameId) => {
    const all = useCases.listCategories(gameId);

    it('desmarca e remarca um pacote mantendo a ordem da lista', () => {
      const without = useCases.toggleCategory(gameId, all, all[0]);
      expect(without).toEqual(all.slice(1));
      expect(useCases.toggleCategory(gameId, without, all[0])).toEqual(all);
    });

    it('impede desmarcar o último pacote', () => {
      const attempt = () => useCases.toggleCategory(gameId, [all[0]], all[0]);
      expect(attempt).toThrow(ValidationError);
      expect(attempt).toThrow(MIN_CONTENT_PACK_MESSAGE);
    });

    it('recusa seleção vazia e pacote desconhecido', () => {
      expect(() => assertContentPackSelection(gameId, [])).toThrow(
        MIN_CONTENT_PACK_MESSAGE
      );
      expect(() =>
        useCases.toggleCategory(gameId, all, 'Inexistente' as never)
      ).toThrow('Pacote de conteúdo inválido');
    });

    it('deixa os pacotes religiosos no fim da lista', () => {
      const flags = all.map((pack) => RELIGIOUS_PACKS.has(pack));
      expect(flags).toEqual([...flags].sort((a, b) => Number(a) - Number(b)));
      expect(flags[0]).toBe(false);
    });
  });
});

describe('Conteúdo limitado aos pacotes marcados (RF28, #236)', () => {
  const neutral = <GameId extends ContentPackGameId>(gameId: GameId) =>
    useCases
      .listCategories(gameId)
      .filter((category) => !RELIGIOUS_PACKS.has(category));

  it('nunca entrega item bíblico com o pacote Bíblico desmarcado', async () => {
    const items = [
      ...(await catalog.listMimicaCards(neutral('mimica'))),
      ...(await catalog.listQuizQuestions(neutral('quiz'))),
      ...(await catalog.listForcaPuzzles(neutral('forca'))),
      ...(await catalog.listDesenhoCards(neutral('desenho'))),
    ];
    expect(items.length).toBeGreaterThan(0);
    expect(items.filter((item) => RELIGIOUS_PACKS.has(item.category))).toEqual([]);

    expect(
      await new MemoryBiblePhraseDataSource().listPhrases(neutral('frase'))
    ).toEqual([]);

    const columns = neutral('adedonha').flatMap(
      (pack) => ADEDONHA_COLUMNS_BY_PACK[pack]
    );
    expect(
      columns.filter((column) => ADEDONHA_COLUMNS_BY_PACK.Bíblico.includes(column))
    ).toEqual([]);
  });

  it('lista vazia de pacotes não devolve o banco inteiro', async () => {
    expect(await catalog.listMimicaCards([])).toEqual([]);
    expect(await catalog.listQuizQuestions([])).toEqual([]);
    expect(await catalog.listForcaPuzzles([])).toEqual([]);
    expect(await catalog.listDesenhoCards([])).toEqual([]);
    expect(await quemSouEu.listCards([])).toEqual([]);
  });

  it('todo item dos bancos pertence a um pacote, e todo pacote tem itens', async () => {
    const packsInBank: [ContentPackGameId, string[]][] = [
      ['mimica', (await catalog.listMimicaCards()).map((i) => i.category)],
      ['quiz', (await catalog.listQuizQuestions()).map((i) => i.category)],
      ['forca', (await catalog.listForcaPuzzles()).map((i) => i.category)],
      ['desenho', (await catalog.listDesenhoCards()).map((i) => i.category)],
      ['quem-sou-eu', (await quemSouEu.listCards()).map((i) => i.pack)],
      ['adedonha', Object.keys(ADEDONHA_COLUMNS_BY_PACK)],
      [
        'frase',
        [
          ...(await new MemorySayingPhraseDataSource().listPhrases()),
          ...(await new MemoryBiblePhraseDataSource().listPhrases()),
        ].map((i) => i.pack),
      ],
    ];
    packsInBank.forEach(([gameId, packs]) => {
      expect(new Set<string>(packs)).toEqual(
        new Set<string>(useCases.listCategories(gameId))
      );
    });
  });
});
