import { HelloAoBiblePhraseDataSource } from '@/infra/datasources/helloAoBiblePhraseDataSource';
import { MemoryTeamDataSource } from '@/infra/datasources/memoryTeamDataSource';
import { MemoryBiblePhraseDataSource } from '@/infra/datasources/memoryBiblePhraseDataSource';
import { MemorySayingPhraseDataSource } from '@/infra/datasources/memorySayingPhraseDataSource';
import { CompositePhraseDataSource } from '@/infra/datasources/compositePhraseDataSource';
import { BIBLE_PHRASE_PACKS } from '@/model/entities/phraseChallenge';
import { ValidationError } from '@/model/errors';
import { FraseUseCases } from '@/usecase/fraseUseCases';

describe('FraseUseCases', () => {
  const buildSut = (initialTeamNames = ['Equipe Alfa', 'Equipe Beta']) => {
    const teamDataSource = new MemoryTeamDataSource(
      initialTeamNames.map((name, index) => ({
        id: `team-${index + 1}`,
        name,
        score: 0,
      }))
    );
    const phraseDataSource = new MemoryBiblePhraseDataSource();
    const useCases = new FraseUseCases(phraseDataSource, teamDataSource);
    return { useCases, teamDataSource, phraseDataSource };
  };

  it('prepara partida com passagens sem repetição dos pacotes selecionados', async () => {
    const { useCases } = buildSut();

    const prepared = await useCases.prepareMatch({
      packs: ['Evangelhos'],
      durationSeconds: 45,
      phrasesPerTeam: 2,
    });

    expect(prepared.teams).toHaveLength(2);
    expect(prepared.phrases).toHaveLength(4);
    const ids = prepared.phrases.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(prepared.phrases.every((p) => p.pack === 'Evangelhos')).toBe(true);
  });

  it('lança ValidationError quando há menos de 2 equipes cadastradas', async () => {
    const { useCases } = buildSut(['Só Uma Equipe']);

    await expect(
      useCases.prepareMatch({
        packs: ['Evangelhos'],
        durationSeconds: 45,
        phrasesPerTeam: 3,
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('lança ValidationError quando nenhum pacote é selecionado', async () => {
    const { useCases } = buildSut();

    await expect(
      useCases.prepareMatch({
        packs: [],
        durationSeconds: 45,
        phrasesPerTeam: 3,
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('lança ValidationError para duração ou quantidade de passagens fora da faixa', async () => {
    const { useCases } = buildSut();

    await expect(
      useCases.prepareMatch({
        packs: ['Evangelhos'],
        durationSeconds: 90 as 45,
        phrasesPerTeam: 3,
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      useCases.prepareMatch({
        packs: ['Evangelhos'],
        durationSeconds: 45,
        phrasesPerTeam: 6,
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('valida respostas ignorando acentos e maiúsculas e pontua +10 sem dica', async () => {
    const { useCases, phraseDataSource } = buildSut();
    const [joao316] = await phraseDataSource.listPhrases(['Evangelhos']);

    const results = useCases.evaluateAnswers(
      joao316,
      { 1: 'UNIGENITO', 2: 'Pereca' },
      false
    );

    expect(results).toHaveLength(2);
    expect(results[0].isCorrect).toBe(true);
    expect(results[0].pointsAwarded).toBe(10);
    expect(results[1].isCorrect).toBe(true);
    expect(results[1].pointsAwarded).toBe(10);
  });

  it('pontua +5 por lacuna correta quando a dica foi usada e 0 para errada ou vazia', async () => {
    const { useCases, phraseDataSource } = buildSut();
    const [joao316] = await phraseDataSource.listPhrases(['Evangelhos']);

    const hints = useCases.buildHints(joao316);
    expect(hints[0].maskedWord.startsWith('U ')).toBe(true);
    expect(hints[0].eliminatedOptions).toHaveLength(2);
    expect(hints[0].eliminatedOptions).not.toContain('unigênito');

    const results = useCases.evaluateAnswers(
      joao316,
      { 1: 'unigenito', 2: '' },
      true
    );

    expect(results[0].isCorrect).toBe(true);
    expect(results[0].pointsAwarded).toBe(5);
    expect(results[1].isCorrect).toBe(false);
    expect(results[1].pointsAwarded).toBe(0);
  });

  it('registra a pontuação da equipe no placar', async () => {
    const { useCases, teamDataSource } = buildSut();

    await useCases.recordTeamScore('team-1', 15);
    const stored = await teamDataSource.listTeams();
    expect(stored[0].score).toBe(15);
  });

  it('evita repetir passagens entre partidas consecutivas até esgotar o banco', async () => {
    const { useCases } = buildSut();

    const firstMatch = await useCases.prepareMatch({
      packs: ['Evangelhos'],
      durationSeconds: 45,
      phrasesPerTeam: 1,
    });
    const secondMatch = await useCases.prepareMatch({
      packs: ['Evangelhos'],
      durationSeconds: 45,
      phrasesPerTeam: 1,
    });

    const firstIds = new Set(firstMatch.phrases.map((p) => p.id));
    const unseenInSecond = secondMatch.phrases.filter(
      (p) => !firstIds.has(p.id)
    );
    expect(firstMatch.phrases).toHaveLength(2);
    expect(secondMatch.phrases).toHaveLength(2);
    expect(unseenInSecond).toHaveLength(2);
  });

  it('lança ValidationError para versão bíblica inválida e repassa translationId válido', async () => {
    const { useCases, phraseDataSource } = buildSut();
    const listSpy = jest.spyOn(phraseDataSource, 'listPhrases');

    await expect(
      useCases.prepareMatch({
        packs: ['Evangelhos'],
        durationSeconds: 45,
        phrasesPerTeam: 1,
        translationId: 'invalida' as 'por_onbv',
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await useCases.prepareMatch({
      packs: ['Evangelhos'],
      durationSeconds: 45,
      phrasesPerTeam: 1,
      translationId: 'por_blj',
    });
    expect(listSpy).toHaveBeenCalledWith(
      ['Evangelhos'],
      'por_blj',
      expect.any(Function)
    );
  });

  it('informa offlineNotice quando HelloAoBiblePhraseDataSource recorre ao fallback local e valida teamId vazio (#187)', async () => {
    const offlineUseCases = new FraseUseCases(
      new HelloAoBiblePhraseDataSource(new MemoryBiblePhraseDataSource()),
      new MemoryTeamDataSource()
    );
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    try {
      const match = await offlineUseCases.prepareMatch({
        packs: ['Evangelhos'],
        durationSeconds: 45,
        phrasesPerTeam: 1,
        translationId: 'por_onbv',
      });
      expect(match.offlineNotice).toContain('Bíblia Livre');
    } finally {
      globalThis.fetch = originalFetch;
    }

    await expect(offlineUseCases.recordTeamScore('   ', 10)).rejects.toThrow(
      ValidationError
    );
  });
});

describe('Pacote neutro e mistura de pacotes (#235)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const buildMixed = (teamCount = 2) =>
    new FraseUseCases(
      new CompositePhraseDataSource([
        {
          packs: ['Ditados Populares'],
          dataSource: new MemorySayingPhraseDataSource(),
        },
        {
          packs: BIBLE_PHRASE_PACKS,
          dataSource: new HelloAoBiblePhraseDataSource(
            new MemoryBiblePhraseDataSource()
          ),
        },
      ]),
      new MemoryTeamDataSource(
        Array.from({ length: teamCount }, (_item, index) => ({
          id: `team-${index + 1}`,
          name: `Equipe ${index + 1}`,
          score: 0,
        }))
      )
    );

  const mockOfflineFetch = () => {
    const fetchMock = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    globalThis.fetch = fetchMock;
    return fetchMock;
  };

  it('não chama a API e cobre a partida máxima sem repetir só com Ditados Populares', async () => {
    const fetchMock = mockOfflineFetch();

    const match = await buildMixed(6).prepareMatch({
      packs: ['Ditados Populares'],
      durationSeconds: 45,
      phrasesPerTeam: 5,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(match.offlineNotice).toBeNull();
    expect(new Set(match.phrases.map((phrase) => phrase.id)).size).toBe(30);
    expect(
      match.phrases.every(
        (phrase) => phrase.pack === 'Ditados Populares' && !phrase.reference
      )
    ).toBe(true);
  });

  it('não traz ditados quando só há pacote bíblico', async () => {
    mockOfflineFetch();

    const match = await buildMixed().prepareMatch({
      packs: [...BIBLE_PHRASE_PACKS],
      durationSeconds: 45,
      phrasesPerTeam: 5,
    });

    expect(match.phrases).toHaveLength(10);
    expect(match.phrases.every((phrase) => Boolean(phrase.reference))).toBe(true);
  });

  it('equilibra os pacotes e mantém os ditados quando a API falha', async () => {
    const fetchMock = mockOfflineFetch();

    const match = await buildMixed().prepareMatch({
      packs: ['Ditados Populares', ...BIBLE_PHRASE_PACKS],
      durationSeconds: 45,
      phrasesPerTeam: 5,
    });

    const countByPack = new Map<string, number>();
    match.phrases.forEach(({ pack }) =>
      countByPack.set(pack, (countByPack.get(pack) ?? 0) + 1)
    );
    expect(fetchMock).toHaveBeenCalled();
    expect(match.offlineNotice).toContain('Bíblia Livre');
    expect([...countByPack.values()]).toEqual([2, 2, 2, 2, 2]);
  });

  it('mantém o banco de ditados íntegro', async () => {
    const sayings = await new MemorySayingPhraseDataSource().listPhrases();

    expect(sayings).toHaveLength(40);
    expect(new Set(sayings.map((saying) => saying.id)).size).toBe(40);
    sayings.forEach((saying) => {
      expect([1, 2]).toContain(saying.blanks.length);
      const completed = saying.blanks.reduce((text, blank) => {
        expect(text).toContain(`______ (${blank.index})`);
        expect(blank.options).toContain(blank.answer);
        expect(blank.options).toHaveLength(4);
        expect(new Set(blank.options).size).toBe(4);
        return text.replace(`______ (${blank.index})`, blank.answer);
      }, saying.textWithBlanks);
      expect(completed).toBe(saying.fullText);
      expect(completed).not.toMatch(/[[\]_]/);
    });
  });
});

describe('HelloAoBiblePhraseDataSource', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('busca apenas passagens curadas na API HelloAO na tradução selecionada e cria lacunas sem stopwords', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        translation: { name: 'Biblica Open Nova Bíblia Viva 2007' },
        book: { name: 'Filipenses' },
        chapter: {
          content: [
            {
              type: 'verse',
              number: 1,
              text: 'Versículo aleatório não curado que não deve ser escolhido pelo filtro.',
            },
            {
              type: 'verse',
              number: 13,
              text: 'Tudo posso naquele que me fortalece e sustenta continuamente.',
            },
          ],
        },
      }),
    } as unknown as Response);
    globalThis.fetch = fetchMock;

    const dataSource = new HelloAoBiblePhraseDataSource(new MemoryBiblePhraseDataSource());
    const phrases = await dataSource.listPhrases(['Cartas de Paulo'], 'por_onbv');

    expect(fetchMock).toHaveBeenCalled();
    expect(String(fetchMock.mock.calls[0][0])).toContain('/por_onbv/');
    expect(phrases.length).toBeGreaterThan(0);
    expect(
      phrases.every((p) => !p.fullText.includes('não deve ser escolhido'))
    ).toBe(true);
    const phil = phrases.find((p) => p.reference?.endsWith(':13'));
    expect(phil).toBeDefined();
    expect(phil?.textWithBlanks).toContain('______ (1)');
    expect(phil?.blanks[0].options).toHaveLength(4);
    expect(phil?.blanks[0].options).toContain(phil?.blanks[0].answer);
  });

  it('faz fallback automático para MemoryBiblePhraseDataSource quando a rede falha e dispara callback offline', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Network offline'));

    const onFallback = jest.fn();
    const dataSource = new HelloAoBiblePhraseDataSource(new MemoryBiblePhraseDataSource());
    const phrases = await dataSource.listPhrases(['Evangelhos'], 'por_onbv', onFallback);

    expect(phrases.length).toBeGreaterThanOrEqual(3);
    expect(phrases[0].reference).toContain('João');
    expect(onFallback).toHaveBeenCalledWith({
      requestedTranslationId: 'por_onbv',
      actualTranslationLabel: 'Bíblia Livre',
    });
  });

  it('converte TypeError de rede em DataSourceError com code CONNECTION e cause', async () => {
    const networkErr = new TypeError('Network request failed');
    globalThis.fetch = jest.fn().mockRejectedValue(networkErr);

    const dataSource = new HelloAoBiblePhraseDataSource();
    await expect(
      (
        dataSource as unknown as {
          fetchChapter: (t: 'por_onbv', b: string, c: number) => Promise<unknown>;
        }
      ).fetchChapter('por_onbv', 'PSA', 23)
    ).rejects.toMatchObject({
      code: 'CONNECTION',
      cause: networkErr,
    });
  });
});
