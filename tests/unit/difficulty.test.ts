import AsyncStorage from '@react-native-async-storage/async-storage';
import { AsyncStorageMatchSettingsDataSource } from '@/infra/datasources/asyncStorageMatchSettingsDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { IBGE_FORCA_PUZZLES } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryIbgeForcaDataSource } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryMatchSettingsDataSource } from '@/infra/datasources/memoryMatchSettingsDataSource';
import {
  MemoryOpenContentDataSource,
  OPEN_FORCA_PUZZLES,
  OPEN_QUIZ_QUESTIONS,
} from '@/infra/datasources/memoryOpenContentDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import type { ForcaPuzzle, QuizQuestion } from '@/model/entities/arenaChallenge';
import type { ContentDifficulty, DifficultyFilter } from '@/model/entities/difficulty';
import { DEFAULT_MATCH_SETTINGS } from '@/model/entities/matchSettings';
import { ValidationError } from '@/model/errors';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Spec 042 (RF29 / Issue #121): nível de dificuldade na Forca e no Quiz.

const LEVELS: ContentDifficulty[] = ['facil', 'medio', 'dificil'];

const buildUseCases = () =>
  new PgPlayUseCases(
    new MemoryTeamDataSource(),
    MemoryGameCatalogDataSource.withExternalContent({
      ibge: new MemoryIbgeForcaDataSource(),
      openContent: new MemoryOpenContentDataSource(),
    }),
    new MemoryMatchSettingsDataSource()
  );

describe('PgPlayUseCases — filtro por nível de dificuldade', () => {
  it.each(LEVELS)('Forca: nível %s só devolve palavras desse nível', async (level) => {
    const puzzles = await buildUseCases().listForcaPuzzles(undefined, level);
    expect(puzzles.length).toBeGreaterThanOrEqual(15);
    expect(puzzles.every((p) => p.difficulty === level)).toBe(true);
  });

  it.each(LEVELS)('Quiz: nível %s só devolve perguntas desse nível', async (level) => {
    const questions = await buildUseCases().listQuizQuestions(undefined, level);
    expect(questions.length).toBeGreaterThanOrEqual(15);
    expect(questions.every((q) => q.difficulty === level)).toBe(true);
  });

  it('Misto (ou nível omitido) devolve todos os níveis', async () => {
    const useCases = buildUseCases();
    const all = await useCases.listForcaPuzzles(['Animais']);
    const misto = await useCases.listForcaPuzzles(['Animais'], 'misto');
    expect(misto).toHaveLength(all.length);
    expect(new Set(misto.map((p) => p.difficulty))).toEqual(new Set(LEVELS));
  });

  it('respeita pacotes e nível ao mesmo tempo', async () => {
    const puzzles = await buildUseCases().listForcaPuzzles(['Corpo Humano'], 'facil');
    expect(puzzles.length).toBeGreaterThan(0);
    expect(puzzles.every((p) => p.category === 'Corpo Humano' && p.difficulty === 'facil')).toBe(true);
  });

  it('rejeita nível inválido com ValidationError', async () => {
    const useCases = buildUseCases();
    await expect(
      useCases.listForcaPuzzles(undefined, 'impossivel' as DifficultyFilter)
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      useCases.listQuizQuestions(undefined, 'impossivel' as DifficultyFilter)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('avisa quando a combinação de pacotes e nível fica vazia', async () => {
    const puzzles: ForcaPuzzle[] = [
      { id: 'f1', word: 'GATO', hint: 'Mia', category: 'Animais', difficulty: 'facil' },
    ];
    const questions: QuizQuestion[] = [
      {
        id: 'q1',
        question: 'Pergunta?',
        options: [
          { key: 'A', text: 'A' },
          { key: 'B', text: 'B' },
          { key: 'C', text: 'C' },
          { key: 'D', text: 'D' },
        ],
        correctKey: 'A',
        category: 'Geografia',
        difficulty: 'facil',
      },
    ];
    const useCases = new PgPlayUseCases(
      new MemoryTeamDataSource(),
      new MemoryGameCatalogDataSource(undefined, puzzles, questions),
      new MemoryMatchSettingsDataSource()
    );
    await expect(useCases.listForcaPuzzles(['Animais'], 'dificil')).rejects.toThrow(
      'Nenhuma palavra neste nível de dificuldade para os pacotes escolhidos.'
    );
    await expect(useCases.listQuizQuestions(['Geografia'], 'dificil')).rejects.toThrow(
      'Nenhuma pergunta neste nível de dificuldade para os pacotes escolhidos.'
    );
  });
});

describe('PgPlayUseCases — nível nos parâmetros da partida', () => {
  it('padrão é Misto na Forca e no Quiz', async () => {
    const settings = await buildUseCases().getMatchSettings();
    expect(settings.forca.difficulty).toBe('misto');
    expect(settings.quiz.difficulty).toBe('misto');
  });

  it('salva o nível escolhido', async () => {
    const useCases = buildUseCases();
    await useCases.updateForcaSettings({ difficulty: 'facil' });
    const settings = await useCases.updateQuizSettings({ difficulty: 'dificil' });
    expect(settings.forca.difficulty).toBe('facil');
    expect(settings.quiz.difficulty).toBe('dificil');
  });

  it('rejeita nível inválido nos parâmetros', async () => {
    const useCases = buildUseCases();
    await expect(
      useCases.updateForcaSettings({ difficulty: 'x' as DifficultyFilter })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      useCases.updateQuizSettings({ difficulty: 'x' as DifficultyFilter })
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('Persistência do nível', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('configuração salva antes do nível existir assume Misto', async () => {
    await AsyncStorage.setItem(
      '@pgplay:match_settings:v1',
      JSON.stringify({ quiz: { durationSeconds: 30, questionCount: 5 }, forca: { maxAttempts: 8 } })
    );
    const settings = await new AsyncStorageMatchSettingsDataSource().getSettings();
    expect(settings.quiz.durationSeconds).toBe(30);
    expect(settings.forca.maxAttempts).toBe(8);
    expect(settings.forca.difficulty).toBe(DEFAULT_MATCH_SETTINGS.forca.difficulty);
    expect(settings.quiz.difficulty).toBe('misto');
  });
});

describe('Todo conteúdo de Forca e Quiz tem nível', () => {
  const valid = new Set<string>(LEVELS);

  it('itens manuais, IBGE e Wikidata', async () => {
    const catalog = new MemoryGameCatalogDataSource();
    const manual = [
      ...(await catalog.listForcaPuzzles()),
      ...(await catalog.listQuizQuestions()),
    ];
    const all = [...manual, ...IBGE_FORCA_PUZZLES, ...OPEN_FORCA_PUZZLES, ...OPEN_QUIZ_QUESTIONS];
    expect(all.filter((item) => !valid.has(item.difficulty)).map((item) => item.id)).toEqual([]);
  });
});
