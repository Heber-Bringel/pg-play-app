export type BiblePhrasePack =
  | 'Salmos e Provérbios'
  | 'Evangelhos'
  | 'Cartas de Paulo'
  | 'Antigo Testamento';

export type PhrasePack = 'Ditados Populares' | BiblePhrasePack;

/** Pacotes cujas frases têm referência e versão bíblica (tradução). */
export const BIBLE_PHRASE_PACKS: readonly PhrasePack[] = [
  'Salmos e Provérbios',
  'Evangelhos',
  'Cartas de Paulo',
  'Antigo Testamento',
];

export type BibleTranslationId = 'por_onbv' | 'por_blj';

export type PhraseBlank = {
  index: number;
  answer: string;
  options: string[];
};

export type PhraseChallenge = {
  id: string;
  pack: PhrasePack;
  textWithBlanks: string;
  fullText: string;
  blanks: PhraseBlank[];
  /** Só em conteúdo com fonte citável, como passagens bíblicas. */
  reference?: string;
  translation?: string;
};

export type PhraseBlankResult = {
  index: number;
  userAnswer: string;
  expectedAnswer: string;
  isCorrect: boolean;
  pointsAwarded: number;
};

export type PhraseDurationOption = 30 | 45 | 60;

export type PhraseMatchConfig = {
  packs: PhrasePack[];
  durationSeconds: PhraseDurationOption;
  phrasesPerTeam: number;
  translationId?: BibleTranslationId;
};

export type PhraseHint = {
  index: number;
  maskedWord: string;
  eliminatedOptions: string[];
};
