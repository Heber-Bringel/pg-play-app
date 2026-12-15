import type { IPhraseDataSource } from '@/model/datasources/iPhraseDataSource';
import type {
  PhraseChallenge,
  PhrasePack,
} from '@/model/entities/phraseChallenge';

const SAYING_PACK: PhrasePack = 'Ditados Populares';

/**
 * `template` marca cada lacuna com colchetes na própria resposta, e `distractors`
 * traz 3 alternativas erradas por lacuna, na mesma ordem.
 */
type SayingEntry = {
  id: string;
  template: string;
  distractors: string[][];
};

// Só ditados de domínio público, com lacunas em palavras que não variam por região.
const SAYINGS: SayingEntry[] = [
  { id: 'agua-mole', template: 'Água mole em pedra dura, tanto [bate] até que [fura].', distractors: [['cai', 'corre', 'molha'], ['quebra', 'racha', 'seca']] },
  { id: 'grao-em-grao', template: 'De grão em grão, a galinha enche o [papo].', distractors: [['ninho', 'bico', 'pote']] },
  { id: 'caca-com-gato', template: 'Quem não tem cão caça com [gato].', distractors: [['rede', 'isca', 'arco']] },
  { id: 'passaro-na-mao', template: 'Mais vale um pássaro na mão do que dois [voando].', distractors: [['cantando', 'pousando', 'fugindo']] },
  { id: 'casa-de-ferreiro', template: 'Casa de [ferreiro], espeto de [pau].', distractors: [['padeiro', 'pedreiro', 'cozinheiro'], ['aço', 'barro', 'ouro']] },
  { id: 'terra-de-cego', template: 'Em terra de [cego], quem tem um olho é [rei].', distractors: [['surdo', 'sábio', 'gigante'], ['dono', 'guia', 'juiz']] },
  { id: 'pressa-inimiga', template: 'A pressa é inimiga da [perfeição].', distractors: [['paciência', 'diversão', 'amizade']] },
  { id: 'cavalo-dado', template: 'A cavalo dado não se olham os [dentes].', distractors: [['olhos', 'cascos', 'pelos']] },
  { id: 'seguro-morreu', template: 'O seguro morreu de [velho].', distractors: [['frio', 'susto', 'sono']] },
  { id: 'cara-coracao', template: 'Quem vê cara não vê [coração].', distractors: [['nome', 'futuro', 'dinheiro']] },
  { id: 'saco-vazio', template: 'Saco [vazio] não para em [pé].', distractors: [['furado', 'velho', 'cheio'], ['casa', 'fila', 'linha']] },
  { id: 'gato-escaldado', template: 'Gato [escaldado] tem medo de água [fria].', distractors: [['molhado', 'assustado', 'cansado'], ['limpa', 'parada', 'salgada']] },
  { id: 'cao-que-ladra', template: 'Cão que [ladra] não [morde].', distractors: [['corre', 'dorme', 'come'], ['foge', 'brinca', 'cansa']] },
  { id: 'andorinha-verao', template: 'Uma andorinha só não faz [verão].', distractors: [['ninho', 'inverno', 'barulho']] },
  { id: 'uniao-forca', template: 'A [união] faz a [força].', distractors: [['família', 'coragem', 'vontade'], ['festa', 'riqueza', 'paz']] },
  { id: 'devagar-longe', template: 'Devagar se vai ao [longe].', distractors: [['topo', 'fim', 'mercado']] },
  { id: 'fumaca-fogo', template: 'Onde há [fumaça], há [fogo].', distractors: [['poeira', 'barulho', 'vento'], ['perigo', 'festa', 'calor']] },
  { id: 'reluz-ouro', template: 'Nem tudo que reluz é [ouro].', distractors: [['prata', 'vidro', 'luz']] },
  { id: 'conta-um-conto', template: 'Quem conta um [conto] aumenta um [ponto].', distractors: [['caso', 'segredo', 'sonho'], ['verso', 'nome', 'dia']] },
  { id: 'macaco-galho', template: 'Cada macaco no seu [galho].', distractors: [['ninho', 'quintal', 'tronco']] },
  { id: 'boca-fechada', template: 'Em boca [fechada] não entra [mosca].', distractors: [['cheia', 'vazia', 'aberta'], ['comida', 'abelha', 'poeira']] },
  { id: 'aparencias', template: 'As [aparências] enganam.', distractors: [['palavras', 'promessas', 'novidades']] },
  { id: 'barato-caro', template: 'O barato sai [caro].', distractors: [['rápido', 'cedo', 'certo']] },
  { id: 'antes-tarde', template: 'Antes [tarde] do que [nunca].', distractors: [['cedo', 'hoje', 'ontem'], ['sempre', 'depois', 'amanhã']] },
  { id: 'antes-so', template: 'Antes só do que mal [acompanhado].', distractors: [['vestido', 'informado', 'acostumado']] },
  { id: 'bom-entendedor', template: 'Para bom [entendedor], meia [palavra] basta.', distractors: [['professor', 'jogador', 'cozinheiro'], ['hora', 'porção', 'resposta']] },
  { id: 'cabeca-sentenca', template: 'Cada [cabeça], uma [sentença].', distractors: [['pessoa', 'casa', 'história'], ['surpresa', 'dúvida', 'lembrança']] },
  { id: 'pimenta-refresco', template: 'Pimenta nos [olhos] dos outros é [refresco].', distractors: [['pratos', 'dedos', 'ouvidos'], ['tempero', 'remédio', 'perfume']] },
  { id: 'tudo-quer', template: 'Quem tudo quer tudo [perde].', distractors: [['ganha', 'vende', 'guarda']] },
  { id: 'arrisca-petisca', template: 'Quem não arrisca não [petisca].', distractors: [['conquista', 'aprende', 'descansa']] },
  { id: 'macaco-cumbuca', template: 'Macaco velho não mete a mão em [cumbuca].', distractors: [['panela', 'buraco', 'gaiola']] },
  { id: 'mentira-perna', template: 'A [mentira] tem perna [curta].', distractors: [['verdade', 'preguiça', 'fofoca'], ['fina', 'torta', 'longa']] },
  { id: 'prevenir', template: 'É melhor prevenir do que [remediar].', distractors: [['reclamar', 'esperar', 'esquecer']] },
  { id: 'olhos-nao-veem', template: 'O que os olhos não veem o [coração] não [sente].', distractors: [['ouvido', 'nariz', 'corpo'], ['esquece', 'entende', 'guarda']] },
  { id: 'avisa-amigo', template: 'Quem avisa [amigo] é.', distractors: [['vizinho', 'parceiro', 'esperto']] },
  { id: 'tempestade-bonanca', template: 'Depois da [tempestade] vem a [bonança].', distractors: [['viagem', 'festa', 'colheita'], ['preguiça', 'saudade', 'surpresa']] },
  { id: 'rede-peixe', template: 'Caiu na rede, é [peixe].', distractors: [['isca', 'bola', 'pescador']] },
  { id: 'pau-torto', template: 'Pau que nasce [torto] nunca se [endireita].', distractors: [['fino', 'verde', 'seco'], ['quebra', 'balança', 'esconde']] },
  { id: 'cala-consente', template: 'Quem cala [consente].', distractors: [['escuta', 'esquece', 'aprende']] },
  { id: 'gatos-pardos', template: 'À noite, todos os [gatos] são [pardos].', distractors: [['sapos', 'cães', 'carros'], ['mansos', 'pequenos', 'bravos']] },
];

function shuffleOptions(options: string[]): string[] {
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i];
    copy[i] = copy[j];
    copy[j] = current;
  }
  return copy;
}

function buildSaying({ id, template, distractors }: SayingEntry): PhraseChallenge {
  const blanks: PhraseChallenge['blanks'] = [];
  const textWithBlanks = template.replace(/\[(.+?)\]/g, (_match, answer: string) => {
    const index = blanks.length + 1;
    blanks.push({
      index,
      answer,
      options: shuffleOptions([answer, ...distractors[index - 1]]),
    });
    return `______ (${index})`;
  });

  return {
    id: `saying-${id}`,
    pack: SAYING_PACK,
    textWithBlanks,
    fullText: template.replace(/[[\]]/g, ''),
    blanks,
  };
}

/** Pacote neutro do Complete a Frase: ditados guardados no app, sem rede. */
export class MemorySayingPhraseDataSource implements IPhraseDataSource {
  async listPhrases(packs?: PhrasePack[]): Promise<PhraseChallenge[]> {
    if (packs && !packs.includes(SAYING_PACK)) {
      return [];
    }
    return SAYINGS.map(buildSaying);
  }
}
