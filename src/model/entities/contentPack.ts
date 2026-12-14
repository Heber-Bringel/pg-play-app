import type {
  ForcaCategory,
  MimicaCategory,
  QuizCategory,
} from '@/model/entities/arenaChallenge';
import type { DesenhoCategory } from '@/model/entities/drawingChallenge';
import type { AdedonhaPack } from '@/model/entities/multiplayerSession';
import type { PhrasePack } from '@/model/entities/phraseChallenge';
import type { QuemSouEuPack } from '@/model/entities/quemSouEuCard';

/** Liga cada jogo às categorias que os pacotes dele podem ter. */
export type ContentPackCategoryByGame = {
  mimica: MimicaCategory;
  quiz: QuizCategory;
  forca: ForcaCategory;
  desenho: DesenhoCategory;
  adedonha: AdedonhaPack;
  'quem-sou-eu': QuemSouEuPack;
  frase: PhrasePack;
};

export type ContentPackGameId = keyof ContentPackCategoryByGame;

export type ContentPackCategory = ContentPackCategoryByGame[ContentPackGameId];

export type ContentPack = {
  [GameId in ContentPackGameId]: {
    id: string;
    gameId: GameId;
    category: ContentPackCategoryByGame[GameId];
    label: string;
    description: string;
    icon: string;
  };
}[ContentPackGameId];

/**
 * Lista única dos pacotes de todos os jogos (RF28), na ordem em que os chips
 * aparecem. Os pacotes bíblicos ficam no fim de cada jogo.
 */
export const CONTENT_PACKS: readonly ContentPack[] = [
  // Mímica Expressiva
  {
    id: 'mimica-filmes',
    gameId: 'mimica',
    category: 'Filmes e Séries',
    label: 'Filmes e Séries',
    description: 'Clássicos do cinema, animações e heróis conhecidos',
    icon: 'movie-open',
  },
  {
    id: 'mimica-animais',
    gameId: 'mimica',
    category: 'Animais',
    label: 'Animais',
    description: 'Bichos e comportamentos engraçados da natureza',
    icon: 'paw',
  },
  {
    id: 'mimica-profissoes',
    gameId: 'mimica',
    category: 'Profissões',
    label: 'Profissões',
    description: 'Ofícios e profissões em ação para encenar',
    icon: 'briefcase',
  },
  {
    id: 'mimica-esportes',
    gameId: 'mimica',
    category: 'Esportes',
    label: 'Esportes',
    description: 'Modalidades esportivas e lances famosos',
    icon: 'soccer',
  },
  {
    id: 'mimica-cotidiano',
    gameId: 'mimica',
    category: 'Ações do Dia a Dia',
    label: 'Ações do Dia a Dia',
    description: 'Situações cotidianas divertidas que todo mundo vive',
    icon: 'coffee',
  },
  {
    id: 'mimica-pop',
    gameId: 'mimica',
    category: 'Cultura Pop',
    label: 'Cultura Pop',
    description: 'Tendências, tecnologia e momentos em grupo',
    icon: 'camera',
  },
  {
    id: 'mimica-objetos',
    gameId: 'mimica',
    category: 'Objetos',
    label: 'Objetos',
    description: 'Objetos do dia a dia para mostrar como se usa',
    icon: 'hammer-screwdriver',
  },
  {
    id: 'mimica-comidas',
    gameId: 'mimica',
    category: 'Comidas',
    label: 'Comidas',
    description: 'Jeitos engraçados de comer e preparar comidas',
    icon: 'silverware-fork-knife',
  },
  {
    id: 'mimica-brincadeiras',
    gameId: 'mimica',
    category: 'Brincadeiras',
    label: 'Brincadeiras',
    description: 'Brincadeiras de infância para todo mundo lembrar',
    icon: 'kite',
  },
  {
    id: 'mimica-biblico',
    gameId: 'mimica',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Histórias, personagens e cenas marcantes da Bíblia',
    icon: 'book-cross',
  },
  // Quiz Relâmpago
  {
    id: 'quiz-gerais',
    gameId: 'quiz',
    category: 'Conhecimentos Gerais',
    label: 'Conhecimentos Gerais',
    description: 'Curiosidades variadas para testar o grupo',
    icon: 'lightbulb-on',
  },
  {
    id: 'quiz-geografia',
    gameId: 'quiz',
    category: 'Geografia',
    label: 'Geografia',
    description: 'Países, continentes e maravilhas do planeta',
    icon: 'earth',
  },
  {
    id: 'quiz-historia',
    gameId: 'quiz',
    category: 'História',
    label: 'História',
    description: 'Grandes marcos históricos do Brasil e do mundo',
    icon: 'pillar',
  },
  {
    id: 'quiz-ciencia',
    gameId: 'quiz',
    category: 'Ciência',
    label: 'Ciência',
    description: 'Astronomia, natureza, química e descobertas',
    icon: 'atom',
  },
  {
    id: 'quiz-musica-cinema',
    gameId: 'quiz',
    category: 'Música e Cinema',
    label: 'Música e Cinema',
    description: 'Instrumentos, trilhas sonoras e sétima arte',
    icon: 'music',
  },
  {
    id: 'quiz-esportes',
    gameId: 'quiz',
    category: 'Esportes',
    label: 'Esportes',
    description: 'Regras, recordes e curiosidades do mundo esportivo',
    icon: 'trophy',
  },
  {
    id: 'quiz-natureza-animais',
    gameId: 'quiz',
    category: 'Natureza e Animais',
    label: 'Natureza e Animais',
    description: 'Bichos, plantas e curiosidades da natureza',
    icon: 'leaf',
  },
  {
    id: 'quiz-biblico',
    gameId: 'quiz',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Perguntas sobre Antigo e Novo Testamento e personagens',
    icon: 'book-cross',
  },
  // Jogo da Forca
  {
    id: 'forca-animais',
    gameId: 'forca',
    category: 'Animais',
    label: 'Animais',
    description: 'Fauna terrestre, aquática e aves',
    icon: 'paw',
  },
  {
    id: 'forca-paises',
    gameId: 'forca',
    category: 'Países e Cidades',
    label: 'Países e Cidades',
    description: 'Nações, capitais e lugares famosos',
    icon: 'map-marker',
  },
  {
    id: 'forca-comidas',
    gameId: 'forca',
    category: 'Frutas e Comidas',
    label: 'Frutas e Comidas',
    description: 'Sabores, frutas tropicais e culinária',
    icon: 'food-apple',
  },
  {
    id: 'forca-filmes',
    gameId: 'forca',
    category: 'Filmes',
    label: 'Filmes',
    description: 'Sucessos do cinema para descobrir letra a letra',
    icon: 'filmstrip',
  },
  {
    id: 'forca-profissoes',
    gameId: 'forca',
    category: 'Profissões',
    label: 'Profissões',
    description: 'Carreiras e vocações com dicas temáticas',
    icon: 'briefcase',
  },
  {
    id: 'forca-esportes',
    gameId: 'forca',
    category: 'Esportes',
    label: 'Esportes',
    description: 'Esportes olímpicos e populares',
    icon: 'basketball',
  },
  {
    id: 'forca-objetos',
    gameId: 'forca',
    category: 'Objetos',
    label: 'Objetos',
    description: 'Coisas da casa, da escola e do dia a dia',
    icon: 'lamp',
  },
  {
    id: 'forca-instrumentos',
    gameId: 'forca',
    category: 'Instrumentos Musicais',
    label: 'Instrumentos Musicais',
    description: 'Cordas, sopros e percussão do Brasil e do mundo',
    icon: 'guitar-acoustic',
  },
  {
    id: 'forca-corpo-humano',
    gameId: 'forca',
    category: 'Corpo Humano',
    label: 'Corpo Humano',
    description: 'Órgãos, ossos e partes do corpo',
    icon: 'human',
  },
  {
    id: 'forca-natureza',
    gameId: 'forca',
    category: 'Natureza',
    label: 'Natureza',
    description: 'Paisagens, fenômenos e seres da natureza',
    icon: 'pine-tree',
  },
  {
    id: 'forca-biblico',
    gameId: 'forca',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Personagens, livros e termos bíblicos com dica',
    icon: 'book-cross',
  },
  // Desenho Relâmpago
  {
    id: 'desenho-animais',
    gameId: 'desenho',
    category: 'Animais',
    label: 'Animais',
    description: 'Animais marcantes para traçar rapidamente',
    icon: 'paw',
  },
  {
    id: 'desenho-objetos',
    gameId: 'desenho',
    category: 'Objetos',
    label: 'Objetos',
    description: 'Objetos concretos do dia a dia',
    icon: 'lightbulb-outline',
  },
  {
    id: 'desenho-comidas',
    gameId: 'desenho',
    category: 'Comidas',
    label: 'Comidas',
    description: 'Frutas, lanches e sobremesas desenháveis',
    icon: 'food-apple',
  },
  {
    id: 'desenho-lugares-natureza',
    gameId: 'desenho',
    category: 'Lugares e Natureza',
    label: 'Lugares e Natureza',
    description: 'Paisagens, construções e fenômenos naturais',
    icon: 'pine-tree',
  },
  {
    id: 'desenho-transportes',
    gameId: 'desenho',
    category: 'Transportes',
    label: 'Transportes',
    description: 'Veículos terrestres, aquáticos e aéreos',
    icon: 'car',
  },
  {
    id: 'desenho-profissoes',
    gameId: 'desenho',
    category: 'Profissões',
    label: 'Profissões',
    description: 'Ofícios e personagens marcantes para ilustrar',
    icon: 'briefcase',
  },
  {
    id: 'desenho-esportes',
    gameId: 'desenho',
    category: 'Esportes',
    label: 'Esportes',
    description: 'Modalidades esportivas e equipamentos de jogo',
    icon: 'soccer',
  },
  {
    id: 'desenho-acoes',
    gameId: 'desenho',
    category: 'Ações',
    label: 'Ações',
    description: 'Verbos e cenas dinâmicas fáceis de rabiscar',
    icon: 'run',
  },
  {
    id: 'desenho-instrumentos-musicais',
    gameId: 'desenho',
    category: 'Instrumentos Musicais',
    label: 'Instrumentos Musicais',
    description: 'Instrumentos clássicos e de louvor para desenhar',
    icon: 'music',
  },
  {
    id: 'desenho-biblico',
    gameId: 'desenho',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Cenas e símbolos bíblicos fáceis de desenhar',
    icon: 'book-open-variant',
  },
  // Adedonha
  {
    id: 'adedonha-classica',
    gameId: 'adedonha',
    category: 'Adedonha Clássica',
    label: 'Adedonha Clássica',
    description: 'Nome, lugar, animal e outras categorias tradicionais',
    icon: 'alphabetical-variant',
  },
  {
    id: 'adedonha-entretenimento',
    gameId: 'adedonha',
    category: 'Entretenimento & Cultura',
    label: 'Entretenimento & Cultura',
    description: 'Filmes, músicas, esportes e marcas famosas',
    icon: 'movie-open',
  },
  {
    id: 'adedonha-biblico',
    gameId: 'adedonha',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Personagens, livros e lugares da Bíblia',
    icon: 'book-cross',
  },
  // Quem Sou Eu?
  {
    id: 'quem-sou-eu-famosos',
    gameId: 'quem-sou-eu',
    category: 'Famosos',
    label: 'Famosos',
    description: 'Personalidades conhecidas do Brasil e do mundo',
    icon: 'star',
  },
  {
    id: 'quem-sou-eu-animais',
    gameId: 'quem-sou-eu',
    category: 'Animais',
    label: 'Animais',
    description: 'Bichos da terra, da água e do ar',
    icon: 'paw',
  },
  {
    id: 'quem-sou-eu-filmes',
    gameId: 'quem-sou-eu',
    category: 'Filmes e Séries',
    label: 'Filmes e Séries',
    description: 'Heróis, vilões e títulos do cinema e da TV',
    icon: 'movie-open',
  },
  {
    id: 'quem-sou-eu-desenhos',
    gameId: 'quem-sou-eu',
    category: 'Desenhos e Animações',
    label: 'Desenhos e Animações',
    description: 'Personagens marcantes das animações',
    icon: 'animation-play',
  },
  {
    id: 'quem-sou-eu-profissoes',
    gameId: 'quem-sou-eu',
    category: 'Profissões',
    label: 'Profissões',
    description: 'Ofícios e carreiras do dia a dia',
    icon: 'briefcase',
  },
  {
    id: 'quem-sou-eu-comidas',
    gameId: 'quem-sou-eu',
    category: 'Comidas',
    label: 'Comidas',
    description: 'Pratos, frutas e lanches',
    icon: 'silverware-fork-knife',
  },
  {
    id: 'quem-sou-eu-objetos',
    gameId: 'quem-sou-eu',
    category: 'Objetos do Dia a Dia',
    label: 'Objetos do Dia a Dia',
    description: 'Coisas da casa, da escola e do trabalho',
    icon: 'lamp',
  },
  {
    id: 'quem-sou-eu-lugares',
    gameId: 'quem-sou-eu',
    category: 'Lugares do Mundo',
    label: 'Lugares do Mundo',
    description: 'Países, cidades e monumentos',
    icon: 'earth',
  },
  {
    id: 'quem-sou-eu-historicos',
    gameId: 'quem-sou-eu',
    category: 'Personagens Históricos',
    label: 'Personagens Históricos',
    description: 'Pessoas que marcaram a história',
    icon: 'pillar',
  },
  // Complete a Frase
  {
    id: 'frase-ditados',
    gameId: 'frase',
    category: 'Ditados Populares',
    label: 'Ditados Populares',
    description: 'Ditados conhecidos do dia a dia',
    icon: 'format-quote-close',
  },
  {
    id: 'frase-salmos-proverbios',
    gameId: 'frase',
    category: 'Salmos e Provérbios',
    label: 'Salmos e Provérbios',
    description: 'Passagens de louvor e sabedoria',
    icon: 'book-cross',
  },
  {
    id: 'frase-evangelhos',
    gameId: 'frase',
    category: 'Evangelhos',
    label: 'Evangelhos',
    description: 'Passagens da vida e dos ensinos de Jesus',
    icon: 'book-cross',
  },
  {
    id: 'frase-cartas-paulo',
    gameId: 'frase',
    category: 'Cartas de Paulo',
    label: 'Cartas de Paulo',
    description: 'Passagens das cartas às igrejas',
    icon: 'book-cross',
  },
  {
    id: 'frase-antigo-testamento',
    gameId: 'frase',
    category: 'Antigo Testamento',
    label: 'Antigo Testamento',
    description: 'Passagens da Lei, da história e dos profetas',
    icon: 'book-cross',
  },
];
