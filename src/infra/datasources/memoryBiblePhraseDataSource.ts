import type { IPhraseDataSource } from '@/model/datasources/iPhraseDataSource';
import type {
  PhrasePack,
  PhraseChallenge,
  BibleTranslationId,
} from '@/model/entities/phraseChallenge';
import { DataSourceError } from '@/model/errors';

const DEFAULT_PASSAGES: PhraseChallenge[] = [
  // Evangelhos
  {
    id: 'verse-jhn-3-16',
    pack: 'Evangelhos',
    textWithBlanks:
      'Porque Deus amou ao mundo de tal maneira, que deu o seu Filho ______ (1); para que todo aquele que nele crê não ______ (2), mas tenha a vida eterna.',
    fullText:
      'Porque Deus amou ao mundo de tal maneira, que deu o seu Filho unigênito; para que todo aquele que nele crê não pereça, mas tenha a vida eterna.',
    blanks: [
      {
        index: 1,
        answer: 'unigênito',
        options: ['unigênito', 'primogênito', 'escolhido', 'amado'],
      },
      {
        index: 2,
        answer: 'pereça',
        options: ['tropece', 'pereça', 'duvide', 'desista'],
      },
    ],
    reference: 'João 3:16',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-jhn-14-6',
    pack: 'Evangelhos',
    textWithBlanks:
      'Disse-lhe Jesus: Eu sou o ______ (1), e a ______ (2), e a vida; ninguém vem ao Pai, senão por mim.',
    fullText:
      'Disse-lhe Jesus: Eu sou o caminho, e a verdade, e a vida; ninguém vem ao Pai, senão por mim.',
    blanks: [
      {
        index: 1,
        answer: 'caminho',
        options: ['abrigo', 'caminho', 'templo', 'farol'],
      },
      {
        index: 2,
        answer: 'verdade',
        options: ['justiça', 'esperança', 'verdade', 'promessa'],
      },
    ],
    reference: 'João 14:6',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-mat-11-28',
    pack: 'Evangelhos',
    textWithBlanks:
      'Vinde a mim, todos os que estais ______ (1) e oprimidos, e eu vos ______ (2).',
    fullText:
      'Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.',
    blanks: [
      {
        index: 1,
        answer: 'cansados',
        options: ['perdidos', 'cansados', 'aflitos', 'temerosos'],
      },
      {
        index: 2,
        answer: 'aliviarei',
        options: ['guiarei', 'guardarei', 'aliviarei', 'perdoarei'],
      },
    ],
    reference: 'Mateus 11:28',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-mat-6-33',
    pack: 'Evangelhos',
    textWithBlanks:
      'Mas buscai primeiro o ______ (1) de Deus, e a sua ______ (2), e todas estas coisas vos serão acrescentadas.',
    fullText:
      'Mas buscai primeiro o reino de Deus, e a sua justiça, e todas estas coisas vos serão acrescentadas.',
    blanks: [
      {
        index: 1,
        answer: 'reino',
        options: ['caminho', 'reino', 'altar', 'tempo'],
      },
      {
        index: 2,
        answer: 'justiça',
        options: ['força', 'justiça', 'sabedoria', 'glória'],
      },
    ],
    reference: 'Mateus 6:33',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-mat-5-14',
    pack: 'Evangelhos',
    textWithBlanks:
      'Vós sois a ______ (1) do mundo; não se pode esconder uma cidade edificada sobre um ______ (2).',
    fullText:
      'Vós sois a luz do mundo; não se pode esconder uma cidade edificada sobre um monte.',
    blanks: [
      {
        index: 1,
        answer: 'luz',
        options: ['luz', 'força', 'voz', 'esperança'],
      },
      {
        index: 2,
        answer: 'monte',
        options: ['vale', 'monte', 'rochedo', 'campo'],
      },
    ],
    reference: 'Mateus 5:14',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-jhn-8-32',
    pack: 'Evangelhos',
    textWithBlanks:
      'E conhecereis a ______ (1), e a verdade vos ______ (2).',
    fullText: 'E conhecereis a verdade, e a verdade vos libertará.',
    blanks: [
      {
        index: 1,
        answer: 'verdade',
        options: ['promessa', 'verdade', 'justiça', 'aliança'],
      },
      {
        index: 2,
        answer: 'libertará',
        options: ['guiará', 'fortalecerá', 'libertará', 'sustentará'],
      },
    ],
    reference: 'João 8:32',
    translation: 'Bíblia Livre',
  },
  // Salmos e Provérbios
  {
    id: 'verse-psa-23-1',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      'O SENHOR é o meu ______ (1), nada me ______ (2).',
    fullText: 'O SENHOR é o meu pastor, nada me faltará.',
    blanks: [
      {
        index: 1,
        answer: 'pastor',
        options: ['escudo', 'pastor', 'refúgio', 'mestre'],
      },
      {
        index: 2,
        answer: 'faltará',
        options: ['abalará', 'deterá', 'faltará', 'assustará'],
      },
    ],
    reference: 'Salmos 23:1',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-psa-119-105',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      '______ (1) para os meus pés é tua palavra, e ______ (2) para o meu caminho.',
    fullText:
      'Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.',
    blanks: [
      {
        index: 1,
        answer: 'Lâmpada',
        options: ['Lâmpada', 'Bússola', 'Rocha', 'Fonte'],
      },
      {
        index: 2,
        answer: 'luz',
        options: ['paz', 'luz', 'força', 'vida'],
      },
    ],
    reference: 'Salmos 119:105',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-pro-3-5',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      'Confia no SENHOR de todo o teu ______ (1), e não te estribes no teu próprio ______ (2).',
    fullText:
      'Confia no SENHOR de todo o teu coração, e não te estribes no teu próprio entendimento.',
    blanks: [
      {
        index: 1,
        answer: 'coração',
        options: ['espírito', 'coração', 'esforço', 'pensamento'],
      },
      {
        index: 2,
        answer: 'entendimento',
        options: ['conhecimento', 'julgamento', 'entendimento', 'planejamento'],
      },
    ],
    reference: 'Provérbios 3:5',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-psa-46-1',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      'Deus é o nosso ______ (1) e fortaleza, socorro bem ______ (2) na angústia.',
    fullText:
      'Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.',
    blanks: [
      {
        index: 1,
        answer: 'refúgio',
        options: ['abrigo', 'refúgio', 'escudo', 'castelo'],
      },
      {
        index: 2,
        answer: 'presente',
        options: ['constante', 'fiel', 'presente', 'seguro'],
      },
    ],
    reference: 'Salmos 46:1',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-psa-27-1',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      'O SENHOR é a minha ______ (1) e a minha ______ (2); a quem temerei?',
    fullText:
      'O SENHOR é a minha luz e a minha salvação; a quem temerei?',
    blanks: [
      {
        index: 1,
        answer: 'luz',
        options: ['força', 'luz', 'rocha', 'esperança'],
      },
      {
        index: 2,
        answer: 'salvação',
        options: ['salvação', 'alegria', 'sabedoria', 'defesa'],
      },
    ],
    reference: 'Salmos 27:1',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-psa-37-5',
    pack: 'Salmos e Provérbios',
    textWithBlanks:
      'Entrega o teu ______ (1) ao SENHOR; confia nele, e ele o ______ (2).',
    fullText: 'Entrega o teu caminho ao SENHOR; confia nele, e ele o fará.',
    blanks: [
      {
        index: 1,
        answer: 'caminho',
        options: ['coração', 'caminho', 'futuro', 'trabalho'],
      },
      {
        index: 2,
        answer: 'fará',
        options: ['guiará', 'fará', 'guardará', 'honrará'],
      },
    ],
    reference: 'Salmos 37:5',
    translation: 'Bíblia Livre',
  },
  // Cartas de Paulo
  {
    id: 'verse-php-4-13',
    pack: 'Cartas de Paulo',
    textWithBlanks: 'Tudo posso naquele que me ______ (1).',
    fullText: 'Tudo posso naquele que me fortalece.',
    blanks: [
      {
        index: 1,
        answer: 'fortalece',
        options: ['sustenta', 'fortalece', 'ilumina', 'acompanha'],
      },
    ],
    reference: 'Filipenses 4:13',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-rom-8-28',
    pack: 'Cartas de Paulo',
    textWithBlanks:
      'E sabemos que todas as coisas contribuem juntamente para o ______ (1) daqueles que ______ (2) a Deus.',
    fullText:
      'E sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus.',
    blanks: [
      {
        index: 1,
        answer: 'bem',
        options: ['louvor', 'bem', 'cuidado', 'propósito'],
      },
      {
        index: 2,
        answer: 'amam',
        options: ['buscam', 'servem', 'amam', 'temem'],
      },
    ],
    reference: 'Romanos 8:28',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-eph-2-8',
    pack: 'Cartas de Paulo',
    textWithBlanks:
      'Porque pela ______ (1) sois salvos, por meio da ______ (2); e isto não vem de vós, é dom de Deus.',
    fullText:
      'Porque pela graça sois salvos, por meio da fé; e isto não vem de vós, é dom de Deus.',
    blanks: [
      {
        index: 1,
        answer: 'graça',
        options: ['misericórdia', 'graça', 'promessa', 'aliança'],
      },
      {
        index: 2,
        answer: 'fé',
        options: ['esperança', 'oração', 'fé', 'caridade'],
      },
    ],
    reference: 'Efésios 2:8',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-php-4-6',
    pack: 'Cartas de Paulo',
    textWithBlanks:
      'Não estejais ______ (1) por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus pela ______ (2) e súplica.',
    fullText:
      'Não estejais inquietos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus pela oração e súplica.',
    blanks: [
      {
        index: 1,
        answer: 'inquietos',
        options: ['temerosos', 'inquietos', 'abatidos', 'cansados'],
      },
      {
        index: 2,
        answer: 'oração',
        options: ['fé', 'gratidão', 'oração', 'adoração'],
      },
    ],
    reference: 'Filipenses 4:6',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-rom-12-2',
    pack: 'Cartas de Paulo',
    textWithBlanks:
      'E não vos conformeis com este mundo, mas ______ (1) pela renovação da vossa ______ (2).',
    fullText:
      'E não vos conformeis com este mundo, mas transformai-vos pela renovação da vossa mente.',
    blanks: [
      {
        index: 1,
        answer: 'transformai-vos',
        options: ['fortalecei-vos', 'transformai-vos', 'alegrai-vos', 'firmai-vos'],
      },
      {
        index: 2,
        answer: 'mente',
        options: ['alma', 'vida', 'mente', 'força'],
      },
    ],
    reference: 'Romanos 12:2',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-gal-5-22',
    pack: 'Cartas de Paulo',
    textWithBlanks:
      'Mas o fruto do Espírito é: ______ (1), alegria, paz, longanimidade, benignidade, bondade, ______ (2), mansidão, temperança.',
    fullText:
      'Mas o fruto do Espírito é: amor, alegria, paz, longanimidade, benignidade, bondade, fé, mansidão, temperança.',
    blanks: [
      {
        index: 1,
        answer: 'amor',
        options: ['amor', 'justiça', 'esperança', 'piedade'],
      },
      {
        index: 2,
        answer: 'fé',
        options: ['verdade', 'humildade', 'fé', 'sabedoria'],
      },
    ],
    reference: 'Gálatas 5:22',
    translation: 'Bíblia Livre',
  },
  // Antigo Testamento
  {
    id: 'verse-jos-1-9',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Não to mandei eu? Esforça-te, e tem bom ______ (1); não temas, nem te ______ (2), porque o SENHOR teu Deus é contigo.',
    fullText:
      'Não to mandei eu? Esforça-te, e tem bom ânimo; não temas, nem te espantes, porque o SENHOR teu Deus é contigo.',
    blanks: [
      {
        index: 1,
        answer: 'ânimo',
        options: ['ânimo', 'conselho', 'coração', 'entendimento'],
      },
      {
        index: 2,
        answer: 'espantes',
        options: ['desanimes', 'espantes', 'afastes', 'entristeças'],
      },
    ],
    reference: 'Josué 1:9',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-isa-41-10',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus; eu te ______ (1), e te ______ (2).',
    fullText:
      'Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus; eu te fortaleço, e te ajudo.',
    blanks: [
      {
        index: 1,
        answer: 'fortaleço',
        options: ['fortaleço', 'guardo', 'ensino', 'conduzo'],
      },
      {
        index: 2,
        answer: 'ajudo',
        options: ['sustento', 'ajudo', 'protejo', 'renovo'],
      },
    ],
    reference: 'Isaías 41:10',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-jer-29-11',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Porque eu bem sei os pensamentos que tenho a vosso respeito, diz o SENHOR; pensamentos de ______ (1), e não de mal, para vos dar o ______ (2) que esperais.',
    fullText:
      'Porque eu bem sei os pensamentos que tenho a vosso respeito, diz o SENHOR; pensamentos de paz, e não de mal, para vos dar o fim que esperais.',
    blanks: [
      {
        index: 1,
        answer: 'paz',
        options: ['alegria', 'paz', 'vitória', 'esperança'],
      },
      {
        index: 2,
        answer: 'fim',
        options: ['fruto', 'fim', 'descanso', 'futuro'],
      },
    ],
    reference: 'Jeremias 29:11',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-isa-40-31',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Mas os que esperam no SENHOR renovarão as suas ______ (1); subirão com asas como ______ (2).',
    fullText:
      'Mas os que esperam no SENHOR renovarão as suas forças; subirão com asas como águias.',
    blanks: [
      {
        index: 1,
        answer: 'forças',
        options: ['promessas', 'forças', 'bênçãos', 'esperanças'],
      },
      {
        index: 2,
        answer: 'águias',
        options: ['pombas', 'águias', 'ventos', 'nuvens'],
      },
    ],
    reference: 'Isaías 40:31',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-mic-6-8',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Ele te declarou, ó homem, o que é bom; e que é o que o SENHOR pede de ti, senão que pratiques a ______ (1), e ames a ______ (2), e andes humildemente com o teu Deus?',
    fullText:
      'Ele te declarou, ó homem, o que é bom; e que é o que o SENHOR pede de ti, senão que pratiques a justiça, e ames a beneficência, e andes humildemente com o teu Deus?',
    blanks: [
      {
        index: 1,
        answer: 'justiça',
        options: ['justiça', 'verdade', 'oração', 'paciência'],
      },
      {
        index: 2,
        answer: 'beneficência',
        options: ['sabedoria', 'beneficência', 'aliança', 'obediência'],
      },
    ],
    reference: 'Miqueias 6:8',
    translation: 'Bíblia Livre',
  },
  {
    id: 'verse-isa-26-3',
    pack: 'Antigo Testamento',
    textWithBlanks:
      'Tu conservarás em ______ (1) aquele cuja mente está firme em ti; porque ele ______ (2) em ti.',
    fullText:
      'Tu conservarás em paz aquele cuja mente está firme em ti; porque ele confia em ti.',
    blanks: [
      {
        index: 1,
        answer: 'paz',
        options: ['alegria', 'paz', 'segurança', 'esperança'],
      },
      {
        index: 2,
        answer: 'confia',
        options: ['espera', 'confia', 'descansa', 'habita'],
      },
    ],
    reference: 'Isaías 26:3',
    translation: 'Bíblia Livre',
  },
];

export class MemoryBiblePhraseDataSource implements IPhraseDataSource {
  private readonly passages: PhraseChallenge[];

  constructor(initialPassages: PhraseChallenge[] = DEFAULT_PASSAGES) {
    this.passages = initialPassages.map((passage) => ({
      ...passage,
      blanks: passage.blanks.map((blank) => ({
        ...blank,
        options: [...blank.options],
      })),
    }));
  }

  async listPhrases(
    packs?: PhrasePack[],
    _translationId?: BibleTranslationId
  ): Promise<PhraseChallenge[]> {
    try {
      if (!packs) {
        return this.passages.map((passage) => ({
          ...passage,
          blanks: passage.blanks.map((blank) => ({
            ...blank,
            options: [...blank.options],
          })),
        }));
      }

      if (packs.length === 0) {
        return [];
      }

      const packSet = new Set<PhrasePack>(packs);
      return this.passages
        .filter((passage) => packSet.has(passage.pack))
        .map((passage) => ({
          ...passage,
          blanks: passage.blanks.map((blank) => ({
            ...blank,
            options: [...blank.options],
          })),
        }));
    } catch (err: unknown) {
      throw new DataSourceError(
        'Não foi possível carregar as passagens bíblicas locais. Tente novamente.',
        { code: 'STORAGE', cause: err }
      );
    }
  }
}
