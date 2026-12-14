import type { ITeamDataSource } from '@/model/datasources/iTeamDataSource';
import type {
  IPhraseDataSource,
  PhraseOfflineFallbackInfo,
} from '@/model/datasources/iPhraseDataSource';
import type { Team } from '@/model/entities/team';
import type {
  PhraseBlankResult,
  PhraseDurationOption,
  PhraseHint,
  PhraseMatchConfig,
  PhrasePack,
  PhraseChallenge,
  BibleTranslationId,
} from '@/model/entities/phraseChallenge';
import { ValidationError } from '@/model/errors';
import type {
  IFraseUseCases,
  PreparedPhraseMatch,
} from '@/usecase/iFraseUseCases';

const VALID_DURATIONS: PhraseDurationOption[] = [30, 45, 60];
const VALID_TRANSLATIONS: BibleTranslationId[] = ['por_onbv', 'por_blj'];

function normalizeAnswer(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function shufflePhrases(phrases: PhraseChallenge[]): PhraseChallenge[] {
  const copy = [...phrases];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i];
    copy[i] = copy[j];
    copy[j] = current;
  }
  return copy;
}

/**
 * Embaralha alternando os pacotes, para um banco maior não dominar o sorteio.
 */
function shuffleBalancedByPack(phrases: PhraseChallenge[]): PhraseChallenge[] {
  const queues = new Map<PhrasePack, PhraseChallenge[]>();
  shufflePhrases(phrases).forEach((phrase) => {
    queues.set(phrase.pack, [...(queues.get(phrase.pack) ?? []), phrase]);
  });

  const packQueues = [...queues.values()];
  const longest = Math.max(0, ...packQueues.map((queue) => queue.length));
  const balanced: PhraseChallenge[] = [];
  for (let position = 0; position < longest; position += 1) {
    packQueues.forEach((queue) => {
      if (position < queue.length) {
        balanced.push(queue[position]);
      }
    });
  }
  return balanced;
}

export class FraseUseCases implements IFraseUseCases {
  private readonly usedPhraseIds = new Set<string>();

  constructor(
    private readonly phraseDataSource: IPhraseDataSource,
    private readonly teamDataSource: ITeamDataSource
  ) {}

  async listTeams(): Promise<Team[]> {
    return this.teamDataSource.listTeams();
  }

  async prepareMatch(config: PhraseMatchConfig): Promise<PreparedPhraseMatch> {
    const teams = await this.teamDataSource.listTeams();
    if (teams.length < 2) {
      throw new ValidationError(
        'Cadastre pelo menos 2 equipes antes de iniciar Complete a Frase.'
      );
    }

    if (!config.packs || config.packs.length === 0) {
      throw new ValidationError(
        'Selecione pelo menos 1 pacote de frases.'
      );
    }

    if (!VALID_DURATIONS.includes(config.durationSeconds)) {
      throw new ValidationError(
        'Escolha um tempo válido por frase (30s, 45s ou 60s).'
      );
    }

    if (
      !Number.isInteger(config.phrasesPerTeam) ||
      config.phrasesPerTeam < 1 ||
      config.phrasesPerTeam > 5
    ) {
      throw new ValidationError(
        'A quantidade de frases por equipe deve estar entre 1 e 5.'
      );
    }

    const translationId: BibleTranslationId = config.translationId ?? 'por_onbv';
    if (!VALID_TRANSLATIONS.includes(translationId)) {
      throw new ValidationError(
        'Escolha uma versão bíblica válida (Nova Bíblia Viva ou Bíblia Livre).'
      );
    }

    let offlineFallback: PhraseOfflineFallbackInfo | null = null;
    const availablePhrases = await this.phraseDataSource.listPhrases(
      config.packs,
      translationId,
      (info) => {
        offlineFallback = info;
      }
    );
    if (availablePhrases.length === 0) {
      throw new ValidationError(
        'Nenhuma frase encontrada para os pacotes selecionados.'
      );
    }

    const totalDesired = teams.length * config.phrasesPerTeam;
    const unseenPhrases = shuffleBalancedByPack(
      availablePhrases.filter((phrase) => !this.usedPhraseIds.has(phrase.id))
    );

    let selectedPhrases: PhraseChallenge[];
    if (unseenPhrases.length >= totalDesired) {
      selectedPhrases = unseenPhrases.slice(0, totalDesired);
    } else {
      const unseenIds = new Set(unseenPhrases.map((p) => p.id));
      const recycledPool = shuffleBalancedByPack(
        availablePhrases.filter((p) => !unseenIds.has(p.id))
      );
      this.usedPhraseIds.clear();
      selectedPhrases = [...unseenPhrases, ...recycledPool].slice(
        0,
        Math.min(availablePhrases.length, totalDesired)
      );
    }

    selectedPhrases.forEach((phrase) => this.usedPhraseIds.add(phrase.id));

    const offlineNotice =
      offlineFallback !== null
        ? `Modo offline ativo: carregamos passagens locais na tradução ${(offlineFallback as PhraseOfflineFallbackInfo).actualTranslationLabel}.`
        : null;

    return {
      teams,
      // A alternância entre pacotes daria sempre o mesmo pacote à mesma equipe.
      phrases: shufflePhrases(selectedPhrases),
      config: {
        ...config,
        translationId,
        packs: [...config.packs],
      },
      offlineNotice,
    };
  }

  buildHints(phrase: PhraseChallenge): PhraseHint[] {
    return phrase.blanks.map((blank) => {
      const trimmed = blank.answer.trim();
      const firstChar = trimmed.charAt(0).toUpperCase();
      const remainingCount = Math.max(0, trimmed.length - 1);
      const underscores = Array.from({ length: remainingCount }, () => '_').join(
        ' '
      );
      const maskedWord = underscores ? `${firstChar} ${underscores}` : firstChar;

      const wrongOptions = blank.options.filter(
        (opt) => normalizeAnswer(opt) !== normalizeAnswer(blank.answer)
      );
      const eliminatedOptions = wrongOptions.slice(0, 2);

      return {
        index: blank.index,
        maskedWord,
        eliminatedOptions,
      };
    });
  }

  evaluateAnswers(
    phrase: PhraseChallenge,
    answersByIndex: Record<number, string>,
    usedHint: boolean
  ): PhraseBlankResult[] {
    const pointsPerCorrect = usedHint ? 5 : 10;

    return phrase.blanks.map((blank) => {
      const userAnswer = (answersByIndex[blank.index] ?? '').trim();
      const isCorrect =
        userAnswer.length > 0 &&
        normalizeAnswer(userAnswer) === normalizeAnswer(blank.answer);

      return {
        index: blank.index,
        userAnswer,
        expectedAnswer: blank.answer,
        isCorrect,
        pointsAwarded: isCorrect ? pointsPerCorrect : 0,
      };
    });
  }

  async recordTeamScore(teamId: string, points: number): Promise<void> {
    const cleanTeamId = teamId.trim();
    if (!cleanTeamId) {
      throw new ValidationError('Equipe inválida para registrar pontuação.');
    }
    if (points < 0) {
      throw new ValidationError('A pontuação não pode ser negativa.');
    }
    await this.teamDataSource.addScore(cleanTeamId, points);
  }
}
