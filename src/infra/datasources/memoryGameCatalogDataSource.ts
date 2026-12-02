import type { IGameCatalogDataSource } from '@/model/datasources/iGameCatalogDataSource';
import type { IIbgeForcaDataSource } from '@/model/datasources/iIbgeForcaDataSource';
import type {
  ForcaCategory,
  ForcaPuzzle,
  MimicaCard,
  MimicaCategory,
  QuizCategory,
  QuizQuestion,
} from '@/model/entities/arenaChallenge';
import type { ContentPack, ContentPackGameId } from '@/model/entities/contentPack';
import type { DesenhoCard, DesenhoCategory } from '@/model/entities/drawingChallenge';
import type { Minigame } from '@/model/entities/minigame';
import { DataSourceError } from '@/model/errors';

function normalizeWordKey(word: string): string {
  return word
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const DEFAULT_MINIGAMES: Minigame[] = [
  {
    id: 'mimica',
    title: 'Mímica Expressiva',
    description:
      'Faça gestos sem falar para sua equipe adivinhar a palavra secreta antes do tempo acabar.',
    modality: '1 Celular',
    playersTag: '1 Celular · 2+ equipes',
    route: '/mimica',
    icon: 'drama-masks',
    themes: ['gestos', 'equipes', 'biblico', 'filmes', 'esportes', 'passa-celular'],
    available: true,
  },
  {
    id: 'quiz',
    title: 'Quiz Relâmpago',
    description:
      'Responda perguntas bíblicas e temáticas em 4 alternativas com explicação imediata.',
    modality: '1 Celular',
    playersTag: '1 Celular · 2+ equipes',
    route: '/quiz',
    icon: 'lightning-bolt',
    themes: ['perguntas', 'biblico', 'conhecimentos gerais', 'equipes', 'passa-celular'],
    available: true,
  },
  {
    id: 'forca',
    title: 'Jogo da Forca',
    description:
      'Descubra a palavra secreta usando a dica temática e escolhendo letras de A a Z.',
    modality: '1 Celular',
    playersTag: '1 Celular · 2+ equipes',
    route: '/forca',
    icon: 'alphabetical-variant',
    themes: ['letras', 'palavras', 'biblico', 'dica', 'equipes', 'passa-celular'],
    available: true,
  },
  {
    id: 'adedonha',
    title: 'Adedonha Bíblica',
    description:
      'Gire a roleta de letras, preencha as categorias bíblicas e grite ADEDONHA na sala!',
    modality: 'Multi-Celular',
    playersTag: 'Multi-Celular · 2–12 jogadores',
    route: '/adedonha',
    icon: 'format-list-checks',
    themes: ['stop', 'roleta', 'biblico', 'multiplayer', 'categorias', 'sala'],
    available: true,
  },
  {
    id: 'cidade-dorme',
    title: 'Cidade Dorme',
    description:
      'Dedução social com papéis secretos e narrador por áudio conduzindo Noite e Dia.',
    modality: 'Multi-Celular',
    playersTag: 'Multi-Celular · 5–16 jogadores',
    route: '/cidade-dorme',
    icon: 'weather-night',
    themes: ['misterio', 'blefe', 'narrador', 'multiplayer', 'papeis', 'sala'],
    available: true,
  },
  {
    id: 'versiculo',
    title: 'Complete o Versículo',
    description:
      'Leia a passagem bíblica com lacunas e complete as palavras-chave antes do tempo acabar.',
    modality: '1 Celular',
    playersTag: '1 Celular · 2+ equipes',
    route: '/versiculo',
    icon: 'book-open-variant',
    themes: ['biblico', 'versiculo', 'memoria', 'equipes', 'passa-celular'],
    available: true,
  },
  {
    id: 'quem-sou-eu',
    title: 'Quem Sou Eu?',
    description:
      'Coloque o celular na testa e adivinhe cartas temáticas genéricas inclinando para acertar ou passar.',
    modality: '1 Celular',
    playersTag: '1 Celular · 2+ equipes',
    route: '/quem-sou-eu',
    icon: 'account-question-outline',
    themes: ['adivinhacao', 'testa', 'inclinacao', 'temas', 'equipes', 'passa-celular'],
    available: true,
  },
  {
    id: 'termometro',
    title: 'Termômetro de Pedidos',
    description:
      'Momento de pedidos de oração que fecha o encontro com tempo de fala acolhedor por pessoa.',
    modality: '1 Celular',
    playersTag: '1 Celular · Encerramento',
    route: '/termometro',
    icon: 'thermometer-lines',
    themes: ['oracao', 'pedidos', 'encerramento', 'termometro', 'comunhao'],
    available: true,
  },
  {
    id: 'desenho',
    title: 'Desenho Relâmpago',
    description:
      'Desenhe em tempo real com pincel e formas geométricas enquanto a sala tenta adivinhar no próprio celular.',
    modality: 'Multi-Celular',
    playersTag: 'Multi-Celular · 2–16 jogadores',
    route: '/desenho',
    icon: 'palette',
    themes: ['desenho', 'criatividade', 'biblico', 'animais', 'multiplayer', 'sala'],
    available: true,
  },
];

const DEFAULT_MIMICA_CARDS: MimicaCard[] = [
  { id: 'mimica-1', word: 'Davi e Golias', category: 'Bíblico', points: 20 },
  { id: 'mimica-2', word: 'Arca de Noé', category: 'Bíblico', points: 20 },
  { id: 'mimica-3', word: 'Jonas e a Baleia', category: 'Bíblico', points: 20 },
  { id: 'mimica-4', word: 'Travessia do Mar Vermelho', category: 'Bíblico', points: 20 },
  { id: 'mimica-5', word: 'Rei Leão', category: 'Filmes e Séries', points: 20 },
  { id: 'mimica-6', word: 'Homem-Aranha', category: 'Filmes e Séries', points: 20 },
  { id: 'mimica-7', word: 'Canguru Saltando', category: 'Animais', points: 20 },
  { id: 'mimica-8', word: 'Pinguim no Gelo', category: 'Animais', points: 20 },
  { id: 'mimica-9', word: 'Bombeiro Apagando Incêndio', category: 'Profissões', points: 20 },
  { id: 'mimica-10', word: 'Maestro de Orquestra', category: 'Profissões', points: 20 },
  { id: 'mimica-11', word: 'Cobrança de Pênalti', category: 'Esportes', points: 20 },
  { id: 'mimica-12', word: 'Surfando Onda Gigante', category: 'Esportes', points: 20 },
  { id: 'mimica-13', word: 'Escovando os Dentes com Pressa', category: 'Ações do Dia a Dia', points: 20 },
  { id: 'mimica-14', word: 'Procurando Chave Perdida', category: 'Ações do Dia a Dia', points: 20 },
  { id: 'mimica-15', word: 'Tirando Selfie em Grupo', category: 'Cultura Pop', points: 20 },
];

const DEFAULT_FORCA_PUZZLES: ForcaPuzzle[] = [
  {
    id: 'forca-1',
    word: 'COMUNHÃO',
    hint: 'Propósito essencial de um Pequeno Grupo (PG)',
    category: 'Bíblico',
  },
  {
    id: 'forca-2',
    word: 'ESTER',
    hint: 'Rainha corajosa que intercedeu pelo povo',
    category: 'Bíblico',
  },
  {
    id: 'forca-3',
    word: 'SALMOS',
    hint: 'Livro poético repleto de orações e louvores',
    category: 'Bíblico',
  },
  {
    id: 'forca-4',
    word: 'PENTECOSTES',
    hint: 'Festa onde houve a descida do Espírito Santo',
    category: 'Bíblico',
  },
  {
    id: 'forca-5',
    word: 'GIRAFA',
    hint: 'Mamífero terrestre mais alto do mundo',
    category: 'Animais',
  },
  {
    id: 'forca-6',
    word: 'PORTUGAL',
    hint: 'País europeu de onde partiu Pedro Álvares Cabral',
    category: 'Países e Cidades',
  },
  {
    id: 'forca-7',
    word: 'MELANCIA',
    hint: 'Fruta grande, doce e cheia de água',
    category: 'Frutas e Comidas',
  },
  {
    id: 'forca-8',
    word: 'MATARIX',
    hint: 'Filme onde Neo escolhe entre a pílula azul e vermelha',
    category: 'Filmes',
  },
  {
    id: 'forca-9',
    word: 'ENFERMEIRO',
    hint: 'Profissional dedicado ao cuidado dos enfermos',
    category: 'Profissões',
  },
  {
    id: 'forca-10',
    word: 'BASQUETE',
    hint: 'Esporte disputado com cesta e bola laranja',
    category: 'Esportes',
  },
];

const DEFAULT_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'quiz-1',
    question: 'Quem construiu a arca sob instrução de Deus para salvar sua família?',
    category: 'Bíblico',
    correctKey: 'B',
    explanation: 'Noé construiu a arca conforme narrado no livro de Gênesis (capítulo 6).',
    options: [
      { key: 'A', text: 'Moisés' },
      { key: 'B', text: 'Noé' },
      { key: 'C', text: 'Abraão' },
      { key: 'D', text: 'Davi' },
    ],
  },
  {
    id: 'quiz-2',
    question: 'Quantos discípulos mais próximos acompanhavam o ministério de Jesus?',
    category: 'Bíblico',
    correctKey: 'C',
    explanation: 'Jesus chamou 12 apóstolos para segui-lo de perto (Mateus 10:1-4).',
    options: [
      { key: 'A', text: '7 discípulos' },
      { key: 'B', text: '10 discípulos' },
      { key: 'C', text: '12 discípulos' },
      { key: 'D', text: '14 discípulos' },
    ],
  },
  {
    id: 'quiz-3',
    question: 'Qual livro da Bíblia possui o maior número de capítulos (150 no total)?',
    category: 'Bíblico',
    correctKey: 'C',
    explanation: 'O livro de Salmos é o maior da Bíblia, reunindo orações, cânticos e louvores.',
    options: [
      { key: 'A', text: 'Gênesis' },
      { key: 'B', text: 'Isaías' },
      { key: 'C', text: 'Salmos' },
      { key: 'D', text: 'Apocalipse' },
    ],
  },
  {
    id: 'quiz-4',
    question: 'Qual é o maior planeta do nosso Sistema Solar?',
    category: 'Ciência',
    correctKey: 'B',
    explanation: 'Júpiter é o maior planeta, com massa superior a todos os outros planetas juntos.',
    options: [
      { key: 'A', text: 'Saturno' },
      { key: 'B', text: 'Júpiter' },
      { key: 'C', text: 'Marte' },
      { key: 'D', text: 'Netuno' },
    ],
  },
  {
    id: 'quiz-5',
    question: 'Qual elemento químico é representado pela letra O na Tabela Periódica?',
    category: 'Ciência',
    correctKey: 'B',
    explanation: 'O oxigênio tem número atômico 8 e símbolo químico O.',
    options: [
      { key: 'A', text: 'Ouro' },
      { key: 'B', text: 'Oxigênio' },
      { key: 'C', text: 'Ósmio' },
      { key: 'D', text: 'Prata' },
    ],
  },
  {
    id: 'quiz-6',
    question: 'Qual é o país com maior extensão territorial do planeta?',
    category: 'Geografia',
    correctKey: 'C',
    explanation: 'A Rússia possui mais de 17 milhões de quilômetros quadrados de território.',
    options: [
      { key: 'A', text: 'Canadá' },
      { key: 'B', text: 'China' },
      { key: 'C', text: 'Rússia' },
      { key: 'D', text: 'Brasil' },
    ],
  },
  {
    id: 'quiz-7',
    question: 'Em qual continente se localiza o Deserto do Saara?',
    category: 'Geografia',
    correctKey: 'B',
    explanation: 'O Saara estende-se por grande parte do norte do continente africano.',
    options: [
      { key: 'A', text: 'Ásia' },
      { key: 'B', text: 'África' },
      { key: 'C', text: 'Oceania' },
      { key: 'D', text: 'Europa' },
    ],
  },
  {
    id: 'quiz-8',
    question: 'Em que ano a missão Apollo 11 pousou o homem na Lua pela primeira vez?',
    category: 'História',
    correctKey: 'B',
    explanation: 'Neil Armstrong e Buzz Aldrin pisaram na Lua em 20 de julho de 1969.',
    options: [
      { key: 'A', text: '1965' },
      { key: 'B', text: '1969' },
      { key: 'C', text: '1972' },
      { key: 'D', text: '1959' },
    ],
  },
  {
    id: 'quiz-9',
    question: 'Quem proclamou a Independência do Brasil às margens do Ipiranga em 1822?',
    category: 'História',
    correctKey: 'A',
    explanation: 'Dom Pedro I declarou a separação de Portugal em 7 de setembro de 1822.',
    options: [
      { key: 'A', text: 'Dom Pedro I' },
      { key: 'B', text: 'Tiradentes' },
      { key: 'C', text: 'Marechal Deodoro' },
      { key: 'D', text: 'Dom João VI' },
    ],
  },
  {
    id: 'quiz-10',
    question: 'Quantas cores compõem o arco-íris na física óptica tradicional?',
    category: 'Conhecimentos Gerais',
    correctKey: 'C',
    explanation: 'As 7 cores são: vermelho, laranja, amarelo, verde, azul, anil e violeta.',
    options: [
      { key: 'A', text: '5 cores' },
      { key: 'B', text: '6 cores' },
      { key: 'C', text: '7 cores' },
      { key: 'D', text: '8 cores' },
    ],
  },
  {
    id: 'quiz-11',
    question: 'Quantos minutos dura o tempo regulamentar de uma partida de futebol?',
    category: 'Esportes',
    correctKey: 'B',
    explanation: 'Uma partida oficial tem 90 minutos, divididos em dois tempos de 45 minutos.',
    options: [
      { key: 'A', text: '80 minutos' },
      { key: 'B', text: '90 minutos' },
      { key: 'C', text: '100 minutos' },
      { key: 'D', text: '120 minutos' },
    ],
  },
  {
    id: 'quiz-12',
    question: 'Quantas teclas tem um piano moderno de tamanho padrão?',
    category: 'Música e Cinema',
    correctKey: 'C',
    explanation: 'O piano tradicional possui 88 teclas no total (52 brancas e 36 pretas).',
    options: [
      { key: 'A', text: '76 teclas' },
      { key: 'B', text: '82 teclas' },
      { key: 'C', text: '88 teclas' },
      { key: 'D', text: '96 teclas' },
    ],
  },
];

const DEFAULT_CONTENT_PACKS: ContentPack[] = [
  // Mímica Expressiva
  {
    id: 'mimica-biblico',
    gameId: 'mimica',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Histórias, personagens e cenas marcantes da Bíblia',
    icon: 'book-cross',
  },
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
  // Quiz Relâmpago
  {
    id: 'quiz-biblico',
    gameId: 'quiz',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Perguntas sobre Antigo e Novo Testamento e personagens',
    icon: 'book-cross',
  },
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
  // Jogo da Forca
  {
    id: 'forca-biblico',
    gameId: 'forca',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Personagens, livros e termos bíblicos com dica',
    icon: 'book-cross',
  },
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
    id: 'desenho-biblico',
    gameId: 'desenho',
    category: 'Bíblico',
    label: 'Bíblico',
    description: 'Cenas e símbolos bíblicos fáceis de desenhar',
    icon: 'book-open-variant',
  },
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
];

const DEFAULT_DESENHO_CARDS: DesenhoCard[] = [
  // Bíblico (15)
  { id: 'desenho-1', word: 'Arca de Noé', category: 'Bíblico', points: 20 },
  { id: 'desenho-2', word: 'Tábua dos Dez Mandamentos', category: 'Bíblico', points: 20 },
  { id: 'desenho-3', word: 'Cova dos Leões', category: 'Bíblico', points: 20 },
  { id: 'desenho-4', word: 'Jonas e a Baleia', category: 'Bíblico', points: 20 },
  { id: 'desenho-5', word: 'Pães e Peixes', category: 'Bíblico', points: 20 },
  { id: 'desenho-26', word: 'Sarça Ardente', category: 'Bíblico', points: 20 },
  { id: 'desenho-27', word: 'Davi e Golias', category: 'Bíblico', points: 20 },
  { id: 'desenho-28', word: 'Estrela de Belém', category: 'Bíblico', points: 20 },
  { id: 'desenho-29', word: 'Manjedoura', category: 'Bíblico', points: 20 },
  { id: 'desenho-30', word: 'Pomba com Ramo', category: 'Bíblico', points: 20 },
  { id: 'desenho-31', word: 'Trombeta de Jericó', category: 'Bíblico', points: 20 },
  { id: 'desenho-32', word: 'Escada de Jacó', category: 'Bíblico', points: 20 },
  { id: 'desenho-33', word: 'Cajado de Moisés', category: 'Bíblico', points: 20 },
  { id: 'desenho-34', word: 'Rede de Pescador', category: 'Bíblico', points: 20 },
  { id: 'desenho-35', word: 'Coroa de Espinhos', category: 'Bíblico', points: 20 },
  // Animais (15)
  { id: 'desenho-6', word: 'Girafa', category: 'Animais', points: 20 },
  { id: 'desenho-7', word: 'Polvo', category: 'Animais', points: 20 },
  { id: 'desenho-8', word: 'Borboleta', category: 'Animais', points: 20 },
  { id: 'desenho-9', word: 'Elefante', category: 'Animais', points: 20 },
  { id: 'desenho-10', word: 'Tartaruga', category: 'Animais', points: 20 },
  { id: 'desenho-36', word: 'Canguru', category: 'Animais', points: 20 },
  { id: 'desenho-37', word: 'Pinguim', category: 'Animais', points: 20 },
  { id: 'desenho-38', word: 'Camelo', category: 'Animais', points: 20 },
  { id: 'desenho-39', word: 'Tubarão', category: 'Animais', points: 20 },
  { id: 'desenho-40', word: 'Coruja', category: 'Animais', points: 20 },
  { id: 'desenho-41', word: 'Jacaré', category: 'Animais', points: 20 },
  { id: 'desenho-42', word: 'Caracol', category: 'Animais', points: 20 },
  { id: 'desenho-43', word: 'Flamingo', category: 'Animais', points: 20 },
  { id: 'desenho-44', word: 'Ovelha', category: 'Animais', points: 20 },
  { id: 'desenho-45', word: 'Abelha', category: 'Animais', points: 20 },
  // Objetos (15)
  { id: 'desenho-11', word: 'Guarda-chuva', category: 'Objetos', points: 20 },
  { id: 'desenho-12', word: 'Violão', category: 'Objetos', points: 20 },
  { id: 'desenho-13', word: 'Lanterna', category: 'Objetos', points: 20 },
  { id: 'desenho-14', word: 'Relógio', category: 'Objetos', points: 20 },
  { id: 'desenho-15', word: 'Bicicleta', category: 'Objetos', points: 20 },
  { id: 'desenho-46', word: 'Óculos', category: 'Objetos', points: 20 },
  { id: 'desenho-47', word: 'Chave', category: 'Objetos', points: 20 },
  { id: 'desenho-48', word: 'Tesoura', category: 'Objetos', points: 20 },
  { id: 'desenho-49', word: 'Câmera Fotográfica', category: 'Objetos', points: 20 },
  { id: 'desenho-50', word: 'Ampulheta', category: 'Objetos', points: 20 },
  { id: 'desenho-51', word: 'Bússola', category: 'Objetos', points: 20 },
  { id: 'desenho-52', word: 'Mochila', category: 'Objetos', points: 20 },
  { id: 'desenho-53', word: 'Lâmpada', category: 'Objetos', points: 20 },
  { id: 'desenho-54', word: 'Cadeira de Balanço', category: 'Objetos', points: 20 },
  { id: 'desenho-55', word: 'Vassoura', category: 'Objetos', points: 20 },
  // Comidas (15)
  { id: 'desenho-16', word: 'Melancia', category: 'Comidas', points: 20 },
  { id: 'desenho-17', word: 'Pipoca', category: 'Comidas', points: 20 },
  { id: 'desenho-18', word: 'Sorvete', category: 'Comidas', points: 20 },
  { id: 'desenho-19', word: 'Abacaxi', category: 'Comidas', points: 20 },
  { id: 'desenho-20', word: 'Hambúrguer', category: 'Comidas', points: 20 },
  { id: 'desenho-56', word: 'Pizza', category: 'Comidas', points: 20 },
  { id: 'desenho-57', word: 'Bolo de Aniversário', category: 'Comidas', points: 20 },
  { id: 'desenho-58', word: 'Banana', category: 'Comidas', points: 20 },
  { id: 'desenho-59', word: 'Morango', category: 'Comidas', points: 20 },
  { id: 'desenho-60', word: 'Cachorro-quente', category: 'Comidas', points: 20 },
  { id: 'desenho-61', word: 'Ovo Frito', category: 'Comidas', points: 20 },
  { id: 'desenho-62', word: 'Queijo', category: 'Comidas', points: 20 },
  { id: 'desenho-63', word: 'Rosquinha', category: 'Comidas', points: 20 },
  { id: 'desenho-64', word: 'Uva', category: 'Comidas', points: 20 },
  { id: 'desenho-65', word: 'Cenoura', category: 'Comidas', points: 20 },
  // Lugares e Natureza (15)
  { id: 'desenho-21', word: 'Vulcão', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-22', word: 'Farol', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-23', word: 'Ilha Deserta', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-24', word: 'Cachoeira', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-25', word: 'Arco-íris', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-66', word: 'Castelo', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-67', word: 'Praia', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-68', word: 'Montanha Nevada', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-69', word: 'Deserto com Cacto', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-70', word: 'Acampamento', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-71', word: 'Igreja', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-72', word: 'Ponte Pênsil', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-73', word: 'Floresta', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-74', word: 'Tornado', category: 'Lugares e Natureza', points: 20 },
  { id: 'desenho-75', word: 'Pôr do Sol', category: 'Lugares e Natureza', points: 20 },
  // Transportes (15)
  { id: 'desenho-76', word: 'Avião', category: 'Transportes', points: 20 },
  { id: 'desenho-77', word: 'Helicóptero', category: 'Transportes', points: 20 },
  { id: 'desenho-78', word: 'Submarino', category: 'Transportes', points: 20 },
  { id: 'desenho-79', word: 'Navio Pirata', category: 'Transportes', points: 20 },
  { id: 'desenho-80', word: 'Trem', category: 'Transportes', points: 20 },
  { id: 'desenho-81', word: 'Foguete', category: 'Transportes', points: 20 },
  { id: 'desenho-82', word: 'Balão de Ar Quente', category: 'Transportes', points: 20 },
  { id: 'desenho-83', word: 'Trator', category: 'Transportes', points: 20 },
  { id: 'desenho-84', word: 'Motocicleta', category: 'Transportes', points: 20 },
  { id: 'desenho-85', word: 'Caminhão de Bombeiro', category: 'Transportes', points: 20 },
  { id: 'desenho-86', word: 'Barco a Vela', category: 'Transportes', points: 20 },
  { id: 'desenho-87', word: 'Ônibus Escolar', category: 'Transportes', points: 20 },
  { id: 'desenho-88', word: 'Patinete', category: 'Transportes', points: 20 },
  { id: 'desenho-89', word: 'Teleférico', category: 'Transportes', points: 20 },
  { id: 'desenho-90', word: 'Ambulância', category: 'Transportes', points: 20 },
  // Profissões (15)
  { id: 'desenho-91', word: 'Astronauta', category: 'Profissões', points: 20 },
  { id: 'desenho-92', word: 'Bombeiro', category: 'Profissões', points: 20 },
  { id: 'desenho-93', word: 'Médico', category: 'Profissões', points: 20 },
  { id: 'desenho-94', word: 'Cozinheiro', category: 'Profissões', points: 20 },
  { id: 'desenho-95', word: 'Pintor', category: 'Profissões', points: 20 },
  { id: 'desenho-96', word: 'Pescador', category: 'Profissões', points: 20 },
  { id: 'desenho-97', word: 'Carpinteiro', category: 'Profissões', points: 20 },
  { id: 'desenho-98', word: 'Jardineiro', category: 'Profissões', points: 20 },
  { id: 'desenho-99', word: 'Policial', category: 'Profissões', points: 20 },
  { id: 'desenho-100', word: 'Fotógrafo', category: 'Profissões', points: 20 },
  { id: 'desenho-101', word: 'Dentista', category: 'Profissões', points: 20 },
  { id: 'desenho-102', word: 'Piloto de Avião', category: 'Profissões', points: 20 },
  { id: 'desenho-103', word: 'Professor', category: 'Profissões', points: 20 },
  { id: 'desenho-104', word: 'Mágico', category: 'Profissões', points: 20 },
  { id: 'desenho-105', word: 'Mergulhador', category: 'Profissões', points: 20 },
  // Esportes (15)
  { id: 'desenho-106', word: 'Futebol', category: 'Esportes', points: 20 },
  { id: 'desenho-107', word: 'Basquete', category: 'Esportes', points: 20 },
  { id: 'desenho-108', word: 'Natação', category: 'Esportes', points: 20 },
  { id: 'desenho-109', word: 'Tênis de Mesa', category: 'Esportes', points: 20 },
  { id: 'desenho-110', word: 'Surfe', category: 'Esportes', points: 20 },
  { id: 'desenho-111', word: 'Arco e Flecha', category: 'Esportes', points: 20 },
  { id: 'desenho-112', word: 'Boliche', category: 'Esportes', points: 20 },
  { id: 'desenho-113', word: 'Vôlei de Praia', category: 'Esportes', points: 20 },
  { id: 'desenho-114', word: 'Skate', category: 'Esportes', points: 20 },
  { id: 'desenho-115', word: 'Ciclismo', category: 'Esportes', points: 20 },
  { id: 'desenho-116', word: 'Boxe', category: 'Esportes', points: 20 },
  { id: 'desenho-117', word: 'Golfe', category: 'Esportes', points: 20 },
  { id: 'desenho-118', word: 'Patinação', category: 'Esportes', points: 20 },
  { id: 'desenho-119', word: 'Escalada', category: 'Esportes', points: 20 },
  { id: 'desenho-120', word: 'Remo', category: 'Esportes', points: 20 },
  // Ações (15)
  { id: 'desenho-121', word: 'Pular Corda', category: 'Ações', points: 20 },
  { id: 'desenho-122', word: 'Regar Plantas', category: 'Ações', points: 20 },
  { id: 'desenho-123', word: 'Dormir na Rede', category: 'Ações', points: 20 },
  { id: 'desenho-124', word: 'Soltar Pipa', category: 'Ações', points: 20 },
  { id: 'desenho-125', word: 'Pescar', category: 'Ações', points: 20 },
  { id: 'desenho-126', word: 'Escovar os Dentes', category: 'Ações', points: 20 },
  { id: 'desenho-127', word: 'Chutar a Bola', category: 'Ações', points: 20 },
  { id: 'desenho-128', word: 'Ler um Livro', category: 'Ações', points: 20 },
  { id: 'desenho-129', word: 'Cozinhar', category: 'Ações', points: 20 },
  { id: 'desenho-130', word: 'Plantar Árvore', category: 'Ações', points: 20 },
  { id: 'desenho-131', word: 'Tocar Campainha', category: 'Ações', points: 20 },
  { id: 'desenho-132', word: 'Assoprar Velas', category: 'Ações', points: 20 },
  { id: 'desenho-133', word: 'Subir Escada', category: 'Ações', points: 20 },
  { id: 'desenho-134', word: 'Abrir Presente', category: 'Ações', points: 20 },
  { id: 'desenho-135', word: 'Tirar Selfie', category: 'Ações', points: 20 },
  // Instrumentos Musicais (15)
  { id: 'desenho-136', word: 'Bateria', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-137', word: 'Piano', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-138', word: 'Harpa', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-139', word: 'Trompete', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-140', word: 'Violino', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-141', word: 'Saxofone', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-142', word: 'Flauta', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-143', word: 'Pandeiro', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-144', word: 'Sanfona', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-145', word: 'Guitarra Elétrica', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-146', word: 'Triângulo Musical', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-147', word: 'Tambor', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-148', word: 'Xilofone', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-149', word: 'Tuba', category: 'Instrumentos Musicais', points: 20 },
  { id: 'desenho-150', word: 'Ukulele', category: 'Instrumentos Musicais', points: 20 },
];

export class MemoryGameCatalogDataSource implements IGameCatalogDataSource {
  private minigames: Minigame[];
  private mimicaCards: MimicaCard[];
  private forcaPuzzles: ForcaPuzzle[];
  private quizQuestions: QuizQuestion[];
  private contentPacks: ContentPack[];
  private desenhoCards: DesenhoCard[];
  private readonly ibgeForcaDataSource?: IIbgeForcaDataSource;

  constructor(
    initialCards: MimicaCard[] = DEFAULT_MIMICA_CARDS,
    initialPuzzles: ForcaPuzzle[] = DEFAULT_FORCA_PUZZLES,
    initialQuestions: QuizQuestion[] = DEFAULT_QUIZ_QUESTIONS,
    initialMinigames: Minigame[] = DEFAULT_MINIGAMES,
    initialContentPacks: ContentPack[] = DEFAULT_CONTENT_PACKS,
    initialDesenhoCards: DesenhoCard[] = DEFAULT_DESENHO_CARDS,
    ibgeForcaDataSource?: IIbgeForcaDataSource
  ) {
    this.minigames = initialMinigames.map((game) => ({
      ...game,
      themes: [...game.themes],
    }));
    this.mimicaCards = initialCards.map((card) => ({ ...card }));
    this.forcaPuzzles = initialPuzzles.map((puzzle) => ({ ...puzzle }));
    this.quizQuestions = initialQuestions.map((q) => ({
      ...q,
      options: q.options.map((opt) => ({ ...opt })),
    }));
    this.contentPacks = initialContentPacks.map((pack) => ({ ...pack }));
    this.desenhoCards = initialDesenhoCards.map((card) => ({ ...card }));
    this.ibgeForcaDataSource = ibgeForcaDataSource;
  }

  static withIbgeLocalidades(
    ibgeForcaDataSource: IIbgeForcaDataSource
  ): MemoryGameCatalogDataSource {
    return new MemoryGameCatalogDataSource(
      DEFAULT_MIMICA_CARDS,
      DEFAULT_FORCA_PUZZLES,
      DEFAULT_QUIZ_QUESTIONS,
      DEFAULT_MINIGAMES,
      DEFAULT_CONTENT_PACKS,
      DEFAULT_DESENHO_CARDS,
      ibgeForcaDataSource
    );
  }

  async listContentPacks(gameId?: ContentPackGameId): Promise<ContentPack[]> {
    try {
      const filtered = gameId
        ? this.contentPacks.filter((pack) => pack.gameId === gameId)
        : this.contentPacks;
      return filtered.map((pack) => ({ ...pack }));
    } catch {
      throw new DataSourceError('Não foi possível carregar os pacotes de conteúdo.');
    }
  }

  async listMinigames(): Promise<Minigame[]> {
    try {
      return this.minigames.map((game) => ({
        ...game,
        themes: [...game.themes],
      }));
    } catch {
      throw new DataSourceError('Não foi possível carregar o catálogo de minigames.');
    }
  }

  async listMimicaCards(categories?: MimicaCategory[]): Promise<MimicaCard[]> {
    try {
      if (!categories || categories.length === 0) {
        return this.mimicaCards.map((card) => ({ ...card }));
      }
      const allowed = new Set(categories);
      return this.mimicaCards
        .filter((card) => allowed.has(card.category))
        .map((card) => ({ ...card }));
    } catch {
      throw new DataSourceError('Não foi possível carregar o banco de palavras da Mímica.');
    }
  }

  async listForcaPuzzles(categories?: ForcaCategory[]): Promise<ForcaPuzzle[]> {
    try {
      const mergedPuzzles: ForcaPuzzle[] = [];
      const seenWords = new Set<string>();

      for (const puzzle of this.forcaPuzzles) {
        const key = normalizeWordKey(puzzle.word);
        if (!seenWords.has(key)) {
          seenWords.add(key);
          mergedPuzzles.push(puzzle);
        }
      }

      if (this.ibgeForcaDataSource) {
        const ibgePuzzles = await this.ibgeForcaDataSource.listForcaPuzzles();
        for (const puzzle of ibgePuzzles) {
          const key = normalizeWordKey(puzzle.word);
          if (!seenWords.has(key)) {
            seenWords.add(key);
            mergedPuzzles.push(puzzle);
          }
        }
      }

      if (!categories || categories.length === 0) {
        return mergedPuzzles.map((puzzle) => ({ ...puzzle }));
      }
      const allowed = new Set(categories);
      return mergedPuzzles
        .filter((puzzle) => allowed.has(puzzle.category))
        .map((puzzle) => ({ ...puzzle }));
    } catch {
      throw new DataSourceError('Não foi possível carregar o banco de palavras do Jogo da Forca.');
    }
  }

  async listQuizQuestions(categories?: QuizCategory[]): Promise<QuizQuestion[]> {
    try {
      if (!categories || categories.length === 0) {
        return this.quizQuestions.map((q) => ({
          ...q,
          options: q.options.map((opt) => ({ ...opt })),
        }));
      }
      const allowed = new Set(categories);
      return this.quizQuestions
        .filter((q) => allowed.has(q.category))
        .map((q) => ({
          ...q,
          options: q.options.map((opt) => ({ ...opt })),
        }));
    } catch {
      throw new DataSourceError('Não foi possível carregar o banco de perguntas do Quiz.');
    }
  }

  async listDesenhoCards(categories?: DesenhoCategory[]): Promise<DesenhoCard[]> {
    try {
      if (!categories || categories.length === 0) {
        return this.desenhoCards.map((card) => ({ ...card }));
      }
      const allowed = new Set(categories);
      return this.desenhoCards
        .filter((card) => allowed.has(card.category))
        .map((card) => ({ ...card }));
    } catch {
      throw new DataSourceError('Não foi possível carregar o banco de palavras do Desenho Relâmpago.');
    }
  }
}
