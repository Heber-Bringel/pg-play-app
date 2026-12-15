/**
 * Nível de dificuldade do conteúdo aberto (Spec 042 — RF29, Issue #121). Vale para Forca e Quiz.
 * Chaves = títulos da pt.wikipedia usados na curadoria (ou códigos de UF no caso das regiões).
 * O que não estiver em `facil` nem em `dificil` é `medio`.
 *
 * Critério: fácil = conhecido por crianças de ~8 anos; médio = conhecimento escolar comum;
 * difícil = fato específico ou palavra pouco usada.
 */

export const NIVEL_FORCA = {
  facil: [
    // Animais
    'Leão', 'Elefante', 'Zebra', 'Tigre', 'Urso', 'Coelho', 'Tartaruga', 'Jacaré', 'Baleia', 'Tubarão',
    'Polvo', 'Pinguim', 'Coruja', 'Papagaio', 'Abelha', 'Formiga', 'Cavalo', 'Vaca', 'Ovelha', 'Camelo',
    'Galinha', 'Gato', 'Cão', 'Porco', 'Rato', 'Sapo', 'Pato', 'Borboleta', 'Aranha', 'Cabra', 'Golfinho',
    // Frutas e Comidas
    'Banana', 'Maçã', 'Laranja (fruta)', 'Uva', 'Limão', 'Morango', 'Abacaxi', 'Melão', 'Pipoca', 'Pizza',
    'Bolo', 'Pão', 'Ovo (alimento)', 'Arroz', 'Queijo', 'Sorvete', 'Chocolate', 'Cenoura', 'Batata',
    'Tomate', 'Milho', 'Coco', 'Manga (fruta)',
    // Profissões
    'Médico', 'Professor', 'Bombeiro', 'Dentista', 'Cozinheiro', 'Padeiro', 'Carteiro', 'Astronauta',
    'Pintor', 'Motorista', 'Palhaço', 'Ator',
    // Esportes
    'Futebol', 'Voleibol', 'Natação', 'Tênis', 'Judô', 'Boxe', 'Skate', 'Xadrez', 'Surfe', 'Ciclismo',
    // Objetos
    'Cadeira', 'Mesa', 'Óculos', 'Relógio', 'Tesoura', 'Guarda-chuva', 'Toalha', 'Telefone', 'Televisão',
    'Chave', 'Mochila', 'Lápis', 'Caneta', 'Livro', 'Copo', 'Garfo', 'Colher', 'Cama', 'Porta', 'Janela',
    'Prato', 'Escada', 'Balde', 'Vela',
    // Instrumentos Musicais
    'Violão', 'Piano', 'Bateria (instrumento musical)', 'Flauta', 'Violino', 'Tambor', 'Pandeiro', 'Sino',
    'Guitarra elétrica', 'Flauta doce',
    // Corpo Humano
    'Coração', 'Olho', 'Nariz', 'Boca', 'Orelha', 'Dente', 'Mão', 'Pé', 'Joelho', 'Cabelo', 'Unha',
    'Umbigo', 'Braço', 'Perna', 'Dedo', 'Abdômen', 'Língua (anatomia)', 'Pescoço', 'Ombro', 'Sangue',
    'Osso', 'Testa',
    // Natureza
    'Chuva', 'Vento', 'Arco-íris', 'Cachoeira', 'Vulcão', 'Neve', 'Estrela', 'Nuvem', 'Floresta', 'Praia',
    'Rio', 'Lago', 'Ilha', 'Montanha', 'Oceano', 'Folha', 'Rosa', 'Girassol', 'Semente', 'Raiz', 'Trovão',
    'Planeta', 'Deserto', 'Caverna',
  ],
  dificil: [
    // Animais
    'Tamanduá', 'Lhama', 'Guepardo', 'Mico-leão-dourado', 'Boto-cor-de-rosa', 'Lontra', 'Cavalo-marinho',
    'Água-viva (animal)',
    // Frutas e Comidas
    'Graviola', 'Carambola', 'Romã', 'Jabuticaba', 'Acerola', 'Acarajé', 'Pamonha',
    // Profissões
    'Fisioterapeuta', 'Nutricionista', 'Farmacêutico', 'Psicólogo', 'Comissário de bordo', 'Bibliotecário',
    'Ferreiro', 'Escultor', 'Confeiteiro', 'Encanador',
    // Esportes
    'Badminton', 'Críquete', 'Pentatlo moderno', 'Hipismo', 'Triatlo', 'Esgrima', 'Canoagem',
    'Polo aquático', 'Bodyboard', 'Frescobol', 'Taekwondo', 'Hóquei no gelo',
    // Objetos
    'Grampeador', 'Apontador de lápis', 'Binóculo',
    // Instrumentos Musicais
    'Oboé', 'Fagote', 'Trompa', 'Castanholas', 'Marimba', 'Rabeca', 'Ganzá', 'Zabumba', 'Bandolim',
    'Viola de arco', 'Agogô', 'Cuíca', 'Atabaque', 'Gaita de foles',
    // Corpo Humano
    'Mandíbula', 'Pálpebra', 'Quadril', 'Axila', 'Nuca', 'Nervo',
    // Natureza
    'Manguezal', 'Caatinga', 'Cerrado', 'Savana', 'Musgo', 'Samambaia', 'Orvalho', 'Granizo', 'Geleira',
    'Galáxia', 'Aurora polar', 'Recife de coral',
  ],
};

export const NIVEL_QUIZ = {
  capitais: {
    facil: [
      'Argentina', 'Uruguai', 'Paraguai', 'França', 'Itália', 'Espanha', 'Portugal', 'Japão', 'Reino Unido',
      'Alemanha', 'Rússia', 'China', 'México', 'Chile', 'Peru', 'Grécia',
    ],
    dificil: ['Austrália', 'Canadá', 'Turquia', 'Nigéria', 'Marrocos', 'Quênia', 'Tailândia'],
  },
  regioesUf: { facil: ['35', '33', '29', '13', '41'], dificil: ['17', '11', '50'] },
  moedas: {
    facil: ['Brasil', 'Estados Unidos', 'Alemanha', 'Japão'],
    dificil: ['Índia', 'Coreia do Sul', 'Turquia', 'África do Sul', 'Egito', 'Suíça', 'Chile'],
  },
  idiomas: {
    facil: ['Brasil', 'Argentina', 'França', 'Itália', 'Alemanha', 'Japão'],
    dificil: ['Países Baixos', 'Polônia', 'Suécia', 'Egito', 'Turquia'],
  },
  livros: {
    facil: ['Romeu e Julieta', 'O Pequeno Príncipe', 'Alice no País das Maravilhas', 'As Aventuras de Pinóquio'],
    dificil: [
      'Grande Sertão: Veredas', 'O Cortiço', 'Memórias Póstumas de Brás Cubas', 'Macunaíma',
      'O Tempo e o Vento', 'O Alienista', 'A Hora da Estrela',
    ],
  },
  elementos: {
    facil: ['Hidrogênio', 'Carbono', 'Ferro', 'Ouro'],
    dificil: [
      'Estanho', 'Platina', 'Flúor', 'Árgon', 'Níquel', 'Titânio', 'Tungstênio', 'Bromo', 'Cobalto',
      'Crômio', 'Manganês', 'Boro', 'Berílio',
    ],
  },
  planetas: {
    facil: ['Mercúrio (planeta)', 'Terra', 'Marte (planeta)'],
    dificil: [],
  },
  eventos: {
    facil: ['Descobrimento do Brasil', 'Independência do Brasil'],
    dificil: [
      'Transferência da corte portuguesa para o Brasil', 'Inconfidência Mineira', 'Revolta da Vacina',
      'Lei do Ventre Livre', 'Tratado de Tordesilhas', 'Revolução Farroupilha', 'Queda de Constantinopla',
      'Guerra do Paraguai', 'Semana de Arte Moderna', 'São Paulo',
    ],
  },
  obras: {
    facil: ['Mona Lisa'],
    dificil: [
      'A Ronda Noturna', 'A Escola de Atenas', 'Impressão, nascer do sol', 'Moça com Brinco de Pérola',
      'A Persistência da Memória', 'O Lavrador de Café', 'Operários',
    ],
  },
  /** Grupo dos animais: fácil por padrão neste template (exceções abaixo). */
  grupos: {
    medio: [
      'Baleia', 'Golfinho', 'Morcego', 'Pinguim', 'Tartaruga', 'Jacaré', 'Camaleão', 'Serpente', 'Foca',
      'Boto-cor-de-rosa', 'Polvo', 'Caracol',
    ],
    dificil: ['Cavalo-marinho', 'Aranha', 'Caranguejo'],
  },
};
