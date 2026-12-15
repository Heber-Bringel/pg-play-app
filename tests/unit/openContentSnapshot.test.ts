import {
  MemoryOpenContentDataSource,
  OPEN_DESENHO_CARDS,
  OPEN_FORCA_PUZZLES,
  OPEN_MIMICA_CARDS,
  OPEN_QUEM_SOU_EU_CARDS,
  OPEN_QUIZ_QUESTIONS,
} from '@/infra/datasources/memoryOpenContentDataSource';
import { DataSourceError } from '@/model/errors';

// Spec 041 (RF28 / Issue #112): integridade do snapshot gerado por scripts/importar-pacotes-wikidata.mjs.

const MIN_POR_CATEGORIA = 45;
const FORCA_REGEX = /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ -]+$/;

// Espelha a BLOCKLIST da curadoria (scripts/curadoria/pacotes-wikidata.mjs).
const BLOCKLIST = [
  'ARMA', 'ARMAS', 'REVOLVER', 'FUZIL', 'PISTOLA', 'BOMBA', 'MATAR', 'SANGRENTO', 'DROGA', 'DROGAS',
  'CERVEJA', 'VINHO', 'CACHACA', 'CIGARRO', 'FUMAR', 'BEBADO', 'SEXO', 'NAZISTA', 'HITLER', 'DEMONIO',
  'CAPETA', 'MACONHA', 'COCAINA', 'ASSASSINO', 'SUICIDIO',
];

function key(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(text: string): string[] {
  return key(text).split(/[^A-Z0-9]+/).filter(Boolean);
}

function leaks(answer: string, hint: string): boolean {
  const hintTokens = new Set(tokens(hint));
  return tokens(answer)
    .filter((token) => token.length >= 3)
    .some((token) => hintTokens.has(token));
}

function countBy<T>(items: readonly T[], pick: (item: T) => string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(pick(item), (counts.get(pick(item)) ?? 0) + 1);
  }
  return counts;
}

function expectUnique(values: string[]): void {
  const normalized = values.map(key);
  const duplicates = normalized.filter((value, index) => normalized.indexOf(value) !== index);
  expect(duplicates).toEqual([]);
}

describe('Snapshot de conteúdo aberto (Wikidata CC0 + IBGE)', () => {
  it('possui ids únicos em todos os jogos', () => {
    const ids = [
      ...OPEN_FORCA_PUZZLES,
      ...OPEN_MIMICA_CARDS,
      ...OPEN_DESENHO_CARDS,
      ...OPEN_QUEM_SOU_EU_CARDS,
      ...OPEN_QUIZ_QUESTIONS,
    ].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('não repete palavras/nomes dentro de cada jogo', () => {
    expectUnique(OPEN_FORCA_PUZZLES.map((p) => p.word));
    expectUnique(OPEN_MIMICA_CARDS.map((c) => c.word));
    expectUnique(OPEN_DESENHO_CARDS.map((c) => c.word));
    expectUnique(OPEN_QUEM_SOU_EU_CARDS.map((c) => c.name));
    expectUnique(OPEN_QUIZ_QUESTIONS.map((q) => q.question));
  });

  it.each([
    ['Animais'], ['Frutas e Comidas'], ['Profissões'], ['Esportes'],
    ['Objetos'], ['Instrumentos Musicais'], ['Corpo Humano'], ['Natureza'],
  ])('Forca: categoria %s tem ao menos 45 palavras', (category) => {
    const counts = countBy(OPEN_FORCA_PUZZLES, (p) => p.category);
    expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(MIN_POR_CATEGORIA);
  });

  it('Forca: palavras válidas e dicas curtas sem vazar a resposta', () => {
    for (const puzzle of OPEN_FORCA_PUZZLES) {
      expect(puzzle.word).toMatch(FORCA_REGEX);
      expect(puzzle.word.length).toBeLessThanOrEqual(20);
      expect(puzzle.hint.length).toBeGreaterThan(0);
      expect(puzzle.hint.length).toBeLessThanOrEqual(60);
      expect({ word: puzzle.word, leaks: leaks(puzzle.word, puzzle.hint) }).toEqual({
        word: puzzle.word,
        leaks: false,
      });
    }
  });

  it.each([
    ['Animais'], ['Profissões'], ['Esportes'], ['Ações do Dia a Dia'], ['Objetos'], ['Comidas'],
    ['Brincadeiras'],
  ])('Mímica: categoria %s tem ao menos 45 cartas', (category) => {
    const counts = countBy(OPEN_MIMICA_CARDS, (c) => c.category);
    expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(MIN_POR_CATEGORIA);
  });

  it('Mímica: cartas encenáveis (até 4 palavras, sem dígitos)', () => {
    for (const card of OPEN_MIMICA_CARDS) {
      expect(card.word.split(' ').length).toBeLessThanOrEqual(4);
      expect(card.word).not.toMatch(/\d/);
    }
  });

  it.each([['Animais'], ['Objetos'], ['Comidas'], ['Lugares e Natureza'], ['Transportes']])(
    'Desenho: categoria %s tem ao menos 45 palavras',
    (category) => {
      const counts = countBy(OPEN_DESENHO_CARDS, (c) => c.category);
      expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(MIN_POR_CATEGORIA);
    }
  );

  it.each([
    ['Animais'], ['Profissões'], ['Comidas'], ['Objetos do Dia a Dia'],
    ['Lugares do Mundo'], ['Personagens Históricos'],
  ])('Quem Sou Eu?: pacote %s tem ao menos 45 cartas', (pack) => {
    const counts = countBy(OPEN_QUEM_SOU_EU_CARDS, (c) => c.pack);
    expect(counts.get(pack) ?? 0).toBeGreaterThanOrEqual(MIN_POR_CATEGORIA);
  });

  it('Quem Sou Eu?: dicas não revelam o nome', () => {
    for (const card of OPEN_QUEM_SOU_EU_CARDS) {
      if (card.hint) {
        expect({ name: card.name, leaks: leaks(card.name, card.hint) }).toEqual({
          name: card.name,
          leaks: false,
        });
      }
    }
  });

  it.each([['Geografia'], ['História'], ['Ciência'], ['Conhecimentos Gerais'], ['Natureza e Animais']])(
    'Quiz: categoria %s tem ao menos 45 perguntas',
    (category) => {
      const counts = countBy(OPEN_QUIZ_QUESTIONS, (q) => q.category);
      expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(MIN_POR_CATEGORIA);
    }
  );

  it('Quiz: 4 alternativas distintas (A–D), uma correta e explicação', () => {
    for (const question of OPEN_QUIZ_QUESTIONS) {
      expect(question.options.map((o) => o.key)).toEqual(['A', 'B', 'C', 'D']);
      expect(new Set(question.options.map((o) => key(o.text))).size).toBe(4);
      expect(question.options.some((o) => o.key === question.correctKey)).toBe(true);
      expect(question.explanation?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('Quiz: a alternativa correta não fica concentrada numa só letra', () => {
    const counts = countBy(OPEN_QUIZ_QUESTIONS, (q) => q.correctKey);
    for (const letter of ['A', 'B', 'C', 'D']) {
      expect(counts.get(letter) ?? 0).toBeGreaterThanOrEqual(OPEN_QUIZ_QUESTIONS.length * 0.1);
    }
  });

  it('nenhum texto contém termos bloqueados para o público familiar', () => {
    const texts = [
      ...OPEN_FORCA_PUZZLES.flatMap((p) => [p.word, p.hint]),
      ...OPEN_MIMICA_CARDS.map((c) => c.word),
      ...OPEN_DESENHO_CARDS.map((c) => c.word),
      ...OPEN_QUEM_SOU_EU_CARDS.flatMap((c) => [c.name, c.hint ?? '']),
      ...OPEN_QUIZ_QUESTIONS.flatMap((q) => [q.question, ...q.options.map((o) => o.text)]),
    ];
    const blocked = new Set(BLOCKLIST);
    const offending = texts.filter((text) => tokens(text).some((token) => blocked.has(token)));
    expect(offending).toEqual([]);
  });
});

describe('MemoryOpenContentDataSource', () => {
  it('devolve cópias defensivas', async () => {
    const dataSource = new MemoryOpenContentDataSource();
    const [first] = await dataSource.listForcaPuzzles();
    first.word = 'ALTERADO';
    const [question] = await dataSource.listQuizQuestions();
    question.options[0].text = 'ALTERADO';

    const [freshPuzzle] = await dataSource.listForcaPuzzles();
    const [freshQuestion] = await dataSource.listQuizQuestions();
    expect(freshPuzzle.word).toBe(OPEN_FORCA_PUZZLES[0].word);
    expect(freshQuestion.options[0].text).toBe(OPEN_QUIZ_QUESTIONS[0].options[0].text);
  });

  it('lista todos os jogos a partir do snapshot', async () => {
    const dataSource = new MemoryOpenContentDataSource();
    await expect(dataSource.listMimicaCards()).resolves.toHaveLength(OPEN_MIMICA_CARDS.length);
    await expect(dataSource.listDesenhoCards()).resolves.toHaveLength(OPEN_DESENHO_CARDS.length);
    await expect(dataSource.listQuemSouEuCards()).resolves.toHaveLength(
      OPEN_QUEM_SOU_EU_CARDS.length
    );
  });

  it('converte falhas de leitura em DataSourceError', async () => {
    const broken = new MemoryOpenContentDataSource({
      forcaPuzzles: OPEN_FORCA_PUZZLES,
      mimicaCards: null as unknown as typeof OPEN_MIMICA_CARDS,
      desenhoCards: OPEN_DESENHO_CARDS,
      quemSouEuCards: OPEN_QUEM_SOU_EU_CARDS,
      quizQuestions: OPEN_QUIZ_QUESTIONS,
    });
    await expect(broken.listMimicaCards()).rejects.toBeInstanceOf(DataSourceError);
  });
});
