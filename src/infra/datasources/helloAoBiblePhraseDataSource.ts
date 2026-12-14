import type {
  IPhraseDataSource,
  PhraseOfflineFallbackInfo,
} from '@/model/datasources/iPhraseDataSource';
import type {
  PhraseBlank,
  PhrasePack,
  PhraseChallenge,
  BibleTranslationId,
} from '@/model/entities/phraseChallenge';
import { DataSourceError, DomainError, TimeoutError } from '@/model/errors';

type CuratedVerseRef = {
  pack: PhrasePack;
  bookId: string;
  chapter: number;
  verse: number;
  preferredKeywords?: string[];
};

type HelloAoChapterContent = {
  type: string;
  number?: number;
  text?: string;
};

type HelloAoChapterResponse = {
  translation?: { name?: string };
  book?: { name?: string };
  chapter?: { content?: HelloAoChapterContent[] };
};

const HELLOAO_ROOT_URL = 'https://bible.helloao.org/api';

const TRANSLATION_LABELS: Record<BibleTranslationId, string> = {
  por_onbv: 'Nova Bíblia Viva (NBV)',
  por_blj: 'Bíblia Livre',
};

// Catálogo curado de passagens bíblicas conhecidas e memoráveis por pacote,
// evitando sorteio cego de versículos aleatórios sem contexto.
const CURATED_VERSE_REFS: CuratedVerseRef[] = [
  // Evangelhos
  { pack: 'Evangelhos', bookId: 'JHN', chapter: 3, verse: 16, preferredKeywords: ['mundo', 'unigênito', 'único', 'pereça', 'eterna'] },
  { pack: 'Evangelhos', bookId: 'JHN', chapter: 14, verse: 6, preferredKeywords: ['caminho', 'verdade', 'ninguém'] },
  { pack: 'Evangelhos', bookId: 'JHN', chapter: 8, verse: 32, preferredKeywords: ['conhecereis', 'conhecerão', 'verdade', 'libertará'] },
  { pack: 'Evangelhos', bookId: 'JHN', chapter: 10, verse: 11, preferredKeywords: ['bom', 'pastor', 'ovelhas'] },
  { pack: 'Evangelhos', bookId: 'JHN', chapter: 15, verse: 5, preferredKeywords: ['videira', 'ramos', 'fruto', 'nada'] },
  { pack: 'Evangelhos', bookId: 'MAT', chapter: 5, verse: 14, preferredKeywords: ['mundo', 'cidade', 'monte', 'esconder'] },
  { pack: 'Evangelhos', bookId: 'MAT', chapter: 6, verse: 33, preferredKeywords: ['primeiro', 'reino', 'justiça', 'acrescentadas'] },
  { pack: 'Evangelhos', bookId: 'MAT', chapter: 7, verse: 7, preferredKeywords: ['pedi', 'peçam', 'buscai', 'procurem', 'batei', 'abrirá'] },
  { pack: 'Evangelhos', bookId: 'MAT', chapter: 11, verse: 28, preferredKeywords: ['cansados', 'oprimidos', 'sobrecarregados', 'aliviarei', 'descanso'] },
  { pack: 'Evangelhos', bookId: 'LUK', chapter: 1, verse: 37, preferredKeywords: ['impossível', 'palavra', 'nenhuma'] },
  // Salmos e Provérbios
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 23, verse: 1, preferredKeywords: ['pastor', 'faltará'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 27, verse: 1, preferredKeywords: ['salvação', 'fortaleza', 'temerei', 'medo'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 37, verse: 5, preferredKeywords: ['entrega', 'entregue', 'caminho', 'confia', 'confie'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 46, verse: 1, preferredKeywords: ['refúgio', 'fortaleza', 'socorro', 'angústia', 'presente'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 91, verse: 1, preferredKeywords: ['abrigo', 'esconderijo', 'altíssimo', 'sombra', 'descansará'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 100, verse: 5, preferredKeywords: ['misericórdia', 'eterna', 'fidelidade', 'gerações'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 119, verse: 105, preferredKeywords: ['lâmpada', 'palavra', 'caminho'] },
  { pack: 'Salmos e Provérbios', bookId: 'PSA', chapter: 121, verse: 2, preferredKeywords: ['socorro', 'criou', 'céus', 'terra'] },
  { pack: 'Salmos e Provérbios', bookId: 'PRO', chapter: 3, verse: 5, preferredKeywords: ['confia', 'confie', 'coração', 'entendimento', 'próprio'] },
  { pack: 'Salmos e Provérbios', bookId: 'PRO', chapter: 16, verse: 3, preferredKeywords: ['obras', 'planos', 'confirmados', 'estabelecidos'] },
  // Cartas de Paulo
  { pack: 'Cartas de Paulo', bookId: 'PHP', chapter: 4, verse: 13, preferredKeywords: ['fortalece', 'sustenta', 'forças'] },
  { pack: 'Cartas de Paulo', bookId: 'PHP', chapter: 4, verse: 6, preferredKeywords: ['inquietos', 'ansiosos', 'oração', 'súplica', 'ações'] },
  { pack: 'Cartas de Paulo', bookId: 'PHP', chapter: 4, verse: 7, preferredKeywords: ['entendimento', 'guardará', 'corações', 'mentes'] },
  { pack: 'Cartas de Paulo', bookId: 'ROM', chapter: 8, verse: 28, preferredKeywords: ['coisas', 'contribuem', 'juntamente', 'amam', 'propósito'] },
  { pack: 'Cartas de Paulo', bookId: 'ROM', chapter: 12, verse: 2, preferredKeywords: ['conformeis', 'amoldem', 'transformai', 'transformem', 'renovação', 'mente'] },
  { pack: 'Cartas de Paulo', bookId: 'EPH', chapter: 2, verse: 8, preferredKeywords: ['graça', 'salvos', 'presente'] },
  { pack: 'Cartas de Paulo', bookId: 'EPH', chapter: 6, verse: 11, preferredKeywords: ['armadura', 'firmes', 'ciladas', 'astúcias'] },
  { pack: 'Cartas de Paulo', bookId: 'GAL', chapter: 5, verse: 22, preferredKeywords: ['fruto', 'espírito', 'alegria', 'paciência', 'bondade'] },
  { pack: 'Cartas de Paulo', bookId: '1CO', chapter: 13, verse: 4, preferredKeywords: ['paciente', 'benigno', 'bondoso', 'inveja', 'orgulha'] },
  // Antigo Testamento
  { pack: 'Antigo Testamento', bookId: 'JOS', chapter: 1, verse: 9, preferredKeywords: ['esforça', 'forte', 'coragem', 'ânimo', 'temas', 'espantes'] },
  { pack: 'Antigo Testamento', bookId: 'ISA', chapter: 40, verse: 31, preferredKeywords: ['esperam', 'confiam', 'renovarão', 'forças', 'águias'] },
  { pack: 'Antigo Testamento', bookId: 'ISA', chapter: 41, verse: 10, preferredKeywords: ['temas', 'assombres', 'fortaleço', 'ajudo', 'sustento'] },
  { pack: 'Antigo Testamento', bookId: 'JER', chapter: 29, verse: 11, preferredKeywords: ['pensamentos', 'planos', 'esperança', 'futuro'] },
  { pack: 'Antigo Testamento', bookId: 'MIC', chapter: 6, verse: 8, preferredKeywords: ['justiça', 'misericórdia', 'beneficência', 'humildemente'] },
  { pack: 'Antigo Testamento', bookId: 'DEU', chapter: 31, verse: 6, preferredKeywords: ['fortes', 'coragem', 'desamparará', 'abandonará'] },
];

const STOPWORDS = new Set([
  'porque',
  'porquanto',
  'portanto',
  'quando',
  'quanto',
  'quais',
  'aquele',
  'aquela',
  'aqueles',
  'aquelas',
  'aquilo',
  'assim',
  'ainda',
  'tambem',
  'entao',
  'entre',
  'sobre',
  'desde',
  'diante',
  'contra',
  'todos',
  'todas',
  'toda',
  'todo',
  'muito',
  'muita',
  'muitos',
  'muitas',
  'pouco',
  'mesmo',
  'mesma',
  'outro',
  'outra',
  'outros',
  'outras',
  'nenhum',
  'nenhuma',
  'algum',
  'alguma',
  'vossos',
  'vossas',
  'vosso',
  'vossa',
  'nossos',
  'nossas',
  'nosso',
  'nossa',
  'meus',
  'minhas',
  'minha',
  'teus',
  'tuas',
  'seus',
  'suas',
  'disse',
  'falou',
  'estao',
  'estava',
  'foram',
  'serao',
  'senhor',
  'deus',
  'jesus',
  'cristo',
]);

function normalizeWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const FALLBACK_DISTRACTORS = [
  'misericórdia',
  'esperança',
  'salvação',
  'sabedoria',
  'justiça',
  'alegria',
  'fidelidade',
  'adoração',
  'obediência',
  'verdade',
  'caminho',
  'glória',
  'coração',
  'fortaleza',
  'promessa',
  'aliança',
  'santidade',
  'paciência',
];

function buildOptionsForBlank(
  answer: string,
  chapterWords: string[]
): string[] {
  const normalizedAnswer = normalizeWord(answer);
  const used = new Set<string>([normalizedAnswer]);
  const distractors: string[] = [];

  const pool = shuffleArray([...FALLBACK_DISTRACTORS, ...chapterWords]);
  for (const candidate of pool) {
    const norm = normalizeWord(candidate);
    if (used.has(norm) || candidate.length < 5) {
      continue;
    }
    used.add(norm);
    const formatted =
      answer.charAt(0) === answer.charAt(0).toUpperCase()
        ? candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase()
        : candidate.toLowerCase();
    distractors.push(formatted);
    if (distractors.length === 3) {
      break;
    }
  }

  return shuffleArray([answer, ...distractors]);
}

function buildCuratedPhrase(
  entry: CuratedVerseRef,
  rawText: string,
  bookName: string,
  translationName: string,
  chapterWords: string[]
): PhraseChallenge | null {
  const cleanText = rawText.replace(/\s+/g, ' ').trim();
  if (cleanText.length < 25 || cleanText.length > 260) {
    return null;
  }

  const wordMatches = cleanText.match(/\p{L}{4,}/gu) ?? [];
  const uniqueCandidates: string[] = [];
  const seenNormalized = new Set<string>();

  for (const word of wordMatches) {
    const norm = normalizeWord(word);
    if (STOPWORDS.has(norm) || seenNormalized.has(norm)) {
      continue;
    }
    seenNormalized.add(norm);
    uniqueCandidates.push(word);
  }

  if (uniqueCandidates.length === 0) {
    return null;
  }

  const preferredSet = new Set(
    (entry.preferredKeywords ?? []).map((kw) => normalizeWord(kw))
  );
  const preferredMatches = uniqueCandidates.filter((word) =>
    preferredSet.has(normalizeWord(word))
  );
  const fallbackLongMatches = uniqueCandidates.filter((word) => word.length >= 5);
  const selectionPool =
    preferredMatches.length > 0
      ? [...preferredMatches, ...fallbackLongMatches]
      : fallbackLongMatches.length > 0
        ? fallbackLongMatches
        : uniqueCandidates;

  const deduplicatedPool: string[] = [];
  const seenPool = new Set<string>();
  for (const candidate of selectionPool) {
    const norm = normalizeWord(candidate);
    if (!seenPool.has(norm)) {
      seenPool.add(norm);
      deduplicatedPool.push(candidate);
    }
  }

  const desiredBlanks = deduplicatedPool.length >= 2 && cleanText.length >= 55 ? 2 : 1;
  const chosenWords = deduplicatedPool.slice(0, desiredBlanks);

  chosenWords.sort((a, b) => cleanText.indexOf(a) - cleanText.indexOf(b));

  let textWithBlanks = cleanText;
  const blanks: PhraseBlank[] = [];

  for (let i = 0; i < chosenWords.length; i += 1) {
    const word = chosenWords[i];
    const index = i + 1;
    const regex = new RegExp(`(?<!\\p{L})${escapeRegExp(word)}(?!\\p{L})`, 'u');
    if (!regex.test(textWithBlanks)) {
      return null;
    }
    textWithBlanks = textWithBlanks.replace(regex, `______ (${index})`);
    blanks.push({
      index,
      answer: word,
      options: buildOptionsForBlank(word, chapterWords),
    });
  }

  return {
    id: `helloao-${entry.bookId.toLowerCase()}-${entry.chapter}-${entry.verse}`,
    pack: entry.pack,
    textWithBlanks,
    fullText: cleanText,
    blanks,
    reference: `${bookName} ${entry.chapter}:${entry.verse}`,
    translation: translationName,
  };
}

export class HelloAoBiblePhraseDataSource implements IPhraseDataSource {
  private readonly chapterCache = new Map<string, HelloAoChapterResponse>();
  private readonly fallbackDataSource?: IPhraseDataSource;

  constructor(fallbackDataSource?: IPhraseDataSource) {
    this.fallbackDataSource = fallbackDataSource;
  }

  private async fetchChapter(
    translationId: BibleTranslationId,
    bookId: string,
    chapter: number
  ): Promise<HelloAoChapterResponse> {
    const key = `${translationId}:${bookId}:${chapter}`;
    const cached = this.chapterCache.get(key);
    if (cached) {
      return cached;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(
        `${HELLOAO_ROOT_URL}/${translationId}/${bookId}/${chapter}.simple.json`,
        { signal: controller.signal }
      );
      if (!response.ok) {
        throw new DataSourceError(
          'Não foi possível carregar as passagens bíblicas agora. Verifique sua conexão e tente novamente.',
          { code: 'CONNECTION' }
        );
      }
      const data = (await response.json()) as HelloAoChapterResponse;
      this.chapterCache.set(key, data);
      return data;
    } catch (err: unknown) {
      if (err instanceof DomainError) {
        throw err;
      }
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort/i.test(err.message));
      if (isAbort) {
        throw new TimeoutError(
          'O servidor demorou para responder ao buscar passagens bíblicas. Verifique sua internet e tente novamente.',
          { cause: err }
        );
      }
      const isNetworkError = err instanceof TypeError;
      throw new DataSourceError(
        isNetworkError
          ? 'Sem conexão com a internet para buscar passagens bíblicas online.'
          : 'Não foi possível carregar as passagens bíblicas agora. Verifique sua conexão e tente novamente.',
        {
          code: isNetworkError ? 'CONNECTION' : 'UNKNOWN',
          cause: err,
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async listPhrases(
    packs?: PhrasePack[],
    translationId: BibleTranslationId = 'por_onbv',
    onFallbackToOffline?: (info: PhraseOfflineFallbackInfo) => void
  ): Promise<PhraseChallenge[]> {
    if (packs && packs.length === 0) {
      return [];
    }

    const packSet = packs ? new Set<PhrasePack>(packs) : null;
    const matchingRefs = packSet
      ? CURATED_VERSE_REFS.filter((entry) => packSet.has(entry.pack))
      : CURATED_VERSE_REFS;

    const refsByPack = new Map<PhrasePack, CuratedVerseRef[]>();
    for (const entry of matchingRefs) {
      const list = refsByPack.get(entry.pack) ?? [];
      list.push(entry);
      refsByPack.set(entry.pack, list);
    }

    const selectedRefs: CuratedVerseRef[] = [];
    refsByPack.forEach((entries) => {
      selectedRefs.push(...shuffleArray(entries).slice(0, 4));
    });

    const dynamicPassages: PhraseChallenge[] = [];
    let hadTimeout = false;

    await Promise.all(
      selectedRefs.map(async (entry) => {
        try {
          const chapterData = await this.fetchChapter(
            translationId,
            entry.bookId,
            entry.chapter
          );
          const bookName = chapterData.book?.name ?? entry.bookId;
          const translationName =
            chapterData.translation?.name ?? TRANSLATION_LABELS[translationId];
          const verses = (chapterData.chapter?.content ?? []).filter(
            (item): item is HelloAoChapterContent & { number: number; text: string } =>
              item.type === 'verse' &&
              typeof item.number === 'number' &&
              typeof item.text === 'string'
          );

          const targetVerse = verses.find((v) => v.number === entry.verse);
          if (!targetVerse) {
            return;
          }

          const chapterWords = verses.flatMap((v) =>
            (v.text.match(/\p{L}{5,}/gu) ?? []).filter(
              (w) => !STOPWORDS.has(normalizeWord(w))
            )
          );

          const built = buildCuratedPhrase(
            entry,
            targetVerse.text,
            bookName,
            translationName,
            chapterWords
          );
          if (built) {
            dynamicPassages.push(built);
          }
        } catch (err: unknown) {
          if (err instanceof TimeoutError) {
            hadTimeout = true;
          }
          // Falha de rede em capítulo individual cai para o fallback offline abaixo.
        }
      })
    );

    if (dynamicPassages.length > 0) {
      return shuffleArray(dynamicPassages);
    }

    if (this.fallbackDataSource) {
      const offlinePassages = await this.fallbackDataSource.listPhrases(
        packs,
        translationId
      );
      if (offlinePassages.length > 0) {
        onFallbackToOffline?.({
          requestedTranslationId: translationId,
          actualTranslationLabel: TRANSLATION_LABELS.por_blj,
        });
      }
      return offlinePassages;
    }

    if (hadTimeout) {
      throw new TimeoutError(
        'O servidor demorou para responder ao buscar passagens bíblicas. Verifique sua internet e tente novamente.'
      );
    }

    return [];
  }
}
