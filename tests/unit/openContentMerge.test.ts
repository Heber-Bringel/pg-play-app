import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryIbgeForcaDataSource } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryOpenContentDataSource } from '@/infra/datasources/memoryOpenContentDataSource';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { MemoryQuemSouEuDataSource } from '@/infra/datasources/memoryQuemSouEuDataSource';
import type { IOpenContentDataSource } from '@/model/datasources/iOpenContentDataSource';
import type {
  ForcaPuzzle,
  MimicaCard,
  QuizQuestion,
} from '@/model/entities/arenaChallenge';
import type { DesenhoCard } from '@/model/entities/drawingChallenge';
import type { QuemSouEuCard } from '@/model/entities/quemSouEuCard';
import { DataSourceError } from '@/model/errors';
import { DesenhoUseCases } from '@/usecase/desenhoUseCases';
import { shuffleDeck as shuffleMimica } from '@/viewmodel/useMimicaViewModel';
import { shuffleDeck as shuffleQuiz } from '@/viewmodel/useQuizViewModel';

// Spec 041 (RF28 / Issue #112): mescla manual → IBGE → Wikidata e sorteio dos baralhos.

const QUESTION: QuizQuestion = {
  id: 'quiz-open-1',
  question: 'Qual é a capital do Chile?',
  options: [
    { key: 'A', text: 'Lima' },
    { key: 'B', text: 'Santiago' },
    { key: 'C', text: 'Quito' },
    { key: 'D', text: 'Bogotá' },
  ],
  correctKey: 'B',
  explanation: 'A capital do Chile é Santiago.',
  category: 'Geografia',
  difficulty: 'facil',
};

class StubOpenContentDataSource implements IOpenContentDataSource {
  constructor(private readonly failing = false) {}

  async listForcaPuzzles(): Promise<ForcaPuzzle[]> {
    this.check();
    return [
      { id: 'forca-wd-1', word: 'GIRAFA', hint: 'Dica do Wikidata', category: 'Animais', difficulty: 'facil' },
      { id: 'forca-wd-2', word: 'PORTUGAL', hint: 'Dica do Wikidata', category: 'Países e Cidades', difficulty: 'facil' },
      { id: 'forca-wd-3', word: 'CORAÇÃO', hint: 'Órgão que bombeia o sangue', category: 'Corpo Humano', difficulty: 'facil' },
      { id: 'forca-wd-4', word: 'VIOLINO', hint: 'Cordas tocadas com arco', category: 'Instrumentos Musicais', difficulty: 'facil' },
    ];
  }

  async listMimicaCards(): Promise<MimicaCard[]> {
    this.check();
    return [
      { id: 'mimica-pg-1', word: 'Escovando os Dentes', category: 'Ações do Dia a Dia', points: 20 },
      { id: 'mimica-pg-2', word: 'Tesoura', category: 'Objetos', points: 20 },
      { id: 'mimica-pg-3', word: 'Lambendo Sorvete', category: 'Comidas', points: 20 },
    ];
  }

  async listDesenhoCards(): Promise<DesenhoCard[]> {
    this.check();
    return [
      { id: 'desenho-wd-1', word: 'girafa', category: 'Animais', points: 20 },
      { id: 'desenho-wd-2', word: 'Leão', category: 'Animais', points: 20 },
    ];
  }

  async listQuizQuestions(): Promise<QuizQuestion[]> {
    this.check();
    return [QUESTION];
  }

  async listQuemSouEuCards(): Promise<QuemSouEuCard[]> {
    this.check();
    return [
      { id: 'qse-wd-1', name: 'leão', pack: 'Animais', hint: 'Duplicado.' },
      { id: 'qse-wd-2', name: 'Albert Einstein', pack: 'Personagens Históricos', hint: 'Duplicado.' },
      { id: 'qse-wd-3', name: 'Tiradentes', pack: 'Personagens Históricos', hint: 'Mártir da Inconfidência.' },
    ];
  }

  private check(): void {
    if (this.failing) {
      throw new Error('falha técnica simulada');
    }
  }
}

const buildCatalog = (failing = false) =>
  MemoryGameCatalogDataSource.withExternalContent({
    ibge: new MemoryIbgeForcaDataSource(),
    openContent: new StubOpenContentDataSource(failing),
  });

describe('MemoryGameCatalogDataSource com conteúdo aberto', () => {
  it('Forca: mantém o item manual quando o conteúdo aberto repete a palavra', async () => {
    const puzzles = await buildCatalog().listForcaPuzzles(['Animais']);
    const girafas = puzzles.filter((p) => p.word === 'GIRAFA');
    expect(girafas).toHaveLength(1);
    expect(girafas[0].id).not.toBe('forca-wd-1');
  });

  it('Forca: IBGE e manual têm prioridade sobre o Wikidata em "Países e Cidades"', async () => {
    const puzzles = await buildCatalog().listForcaPuzzles(['Países e Cidades']);
    expect(puzzles.filter((p) => p.word === 'PORTUGAL')).toHaveLength(1);
    expect(puzzles.some((p) => p.id === 'forca-wd-2')).toBe(false);
    expect(puzzles.length).toBeGreaterThan(100);
  });

  it('Forca: filtra as novas categorias', async () => {
    const puzzles = await buildCatalog().listForcaPuzzles(['Corpo Humano']);
    expect(puzzles.map((p) => p.word)).toEqual(['CORAÇÃO']);
  });

  it('Mímica: deduplica por palavra e entrega as novas categorias', async () => {
    const cards = await buildCatalog().listMimicaCards(['Ações do Dia a Dia', 'Objetos', 'Comidas']);
    expect(cards.filter((c) => c.word === 'Escovando os Dentes')).toHaveLength(1);
    expect(cards.map((c) => c.category)).toEqual(
      expect.arrayContaining(['Objetos', 'Comidas'])
    );
  });

  it('Desenho: deduplica ignorando caixa e acento', async () => {
    const cards = await buildCatalog().listDesenhoCards(['Animais']);
    expect(cards.filter((c) => c.word.toLowerCase() === 'girafa')).toHaveLength(1);
    expect(cards.some((c) => c.word === 'Leão')).toBe(true);
  });

  it('Quiz: acrescenta perguntas abertas com cópia das alternativas', async () => {
    const catalog = buildCatalog();
    const [question] = (await catalog.listQuizQuestions(['Geografia'])).filter(
      (q) => q.id === 'quiz-open-1'
    );
    question.options[0].text = 'ALTERADO';
    const [fresh] = (await catalog.listQuizQuestions(['Geografia'])).filter(
      (q) => q.id === 'quiz-open-1'
    );
    expect(fresh.options[0].text).toBe('Lima');
  });

  it('expõe os chips das novas categorias (RF28)', async () => {
    const catalog = buildCatalog();
    const forca = (await catalog.listContentPacks('forca')).map((p) => p.category);
    const mimica = (await catalog.listContentPacks('mimica')).map((p) => p.category);
    expect(forca).toEqual(
      expect.arrayContaining(['Objetos', 'Instrumentos Musicais', 'Corpo Humano'])
    );
    expect(mimica).toEqual(expect.arrayContaining(['Objetos', 'Comidas']));
  });

  it('converte falhas do conteúdo aberto em DataSourceError', async () => {
    const catalog = buildCatalog(true);
    await expect(catalog.listForcaPuzzles()).rejects.toBeInstanceOf(DataSourceError);
    await expect(catalog.listMimicaCards()).rejects.toBeInstanceOf(DataSourceError);
    await expect(catalog.listDesenhoCards()).rejects.toBeInstanceOf(DataSourceError);
    await expect(catalog.listQuizQuestions()).rejects.toBeInstanceOf(DataSourceError);
  });

  it('com o snapshot real, as categorias novas chegam a 45 itens após a mescla', async () => {
    const catalog = MemoryGameCatalogDataSource.withExternalContent({
      ibge: new MemoryIbgeForcaDataSource(),
      openContent: new MemoryOpenContentDataSource(),
    });
    for (const category of ['Objetos', 'Instrumentos Musicais', 'Corpo Humano', 'Natureza'] as const) {
      expect((await catalog.listForcaPuzzles([category])).length).toBeGreaterThanOrEqual(45);
    }
    for (const category of ['Objetos', 'Comidas', 'Brincadeiras'] as const) {
      expect((await catalog.listMimicaCards([category])).length).toBeGreaterThanOrEqual(45);
    }
    expect((await catalog.listDesenhoCards(['Transportes'])).length).toBeGreaterThanOrEqual(45);
    expect((await catalog.listQuizQuestions(['Natureza e Animais'])).length).toBeGreaterThanOrEqual(45);
  });
});

describe('MemoryQuemSouEuDataSource com conteúdo aberto', () => {
  it('mescla sem duplicar nomes e entrega "Personagens Históricos"', async () => {
    const dataSource = new MemoryQuemSouEuDataSource(undefined, new StubOpenContentDataSource());
    const animais = await dataSource.listCards(['Animais']);
    expect(animais.filter((c) => c.name.toLowerCase() === 'leão')).toHaveLength(1);

    const historicos = await dataSource.listCards(['Personagens Históricos']);
    expect(historicos.map((c) => c.name)).toEqual(['Tiradentes']);

    const famosos = await dataSource.listCards(['Famosos']);
    expect(famosos.some((c) => c.name === 'Albert Einstein')).toBe(true);
  });

  it('converte falhas em DataSourceError', async () => {
    const dataSource = new MemoryQuemSouEuDataSource(undefined, new StubOpenContentDataSource(true));
    await expect(dataSource.listCards()).rejects.toBeInstanceOf(DataSourceError);
  });
});

describe('Sorteio dos baralhos', () => {
  it('shuffleDeck (Mímica e Quiz) não muta a entrada e é determinístico com randomFn', () => {
    const deck = ['a', 'b', 'c', 'd'];
    expect(shuffleMimica(deck, () => 0.999999)).toEqual(['a', 'b', 'c', 'd']);
    expect(shuffleMimica(deck, () => 0)).toEqual(['b', 'c', 'd', 'a']);
    expect(shuffleQuiz(deck, () => 0)).toEqual(['b', 'c', 'd', 'a']);
    expect(deck).toEqual(['a', 'b', 'c', 'd']);
  });

  it('Desenho: sorteia a carta inicial com o randomFn injetado', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const catalog = new MemoryGameCatalogDataSource();
    const animais = await catalog.listDesenhoCards(['Animais']);

    const useCases = new DesenhoUseCases(roomService, catalog, () => 0.999999);
    const room = await useCases.createRoom('Roger');
    await useCases.joinRoom(room.code, 'Ana');
    await useCases.updateConfig(room.id, { categories: ['Animais'], totalRounds: 1 });
    await useCases.startMatch(room.id);

    const drawerView = await useCases.getRoom(room.id, room.hostId);
    expect(drawerView.currentSecretWord).toBe(animais[animais.length - 1].word);
  });

  it('Desenho: a próxima carta é sorteada só entre as não usadas', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const catalog = new MemoryGameCatalogDataSource();
    const useCases = new DesenhoUseCases(roomService, catalog, () => 0);
    const room = await useCases.createRoom('Roger');
    await useCases.joinRoom(room.code, 'Ana');
    await useCases.updateConfig(room.id, { categories: ['Animais'], totalRounds: 1 });
    await useCases.startMatch(room.id);
    const first = (await useCases.getRoom(room.id, room.hostId)).currentSecretWord;

    await useCases.finishTurn(room.id, 'timeout');
    const turn2 = await useCases.advanceTurn(room.id);
    const second = (await useCases.getRoom(room.id, turn2.currentDrawerId!)).currentSecretWord;
    expect(second).not.toBe(first);
  });
});
