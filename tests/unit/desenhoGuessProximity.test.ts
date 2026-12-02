import { evaluateDesenhoGuessProximity } from '@/usecase/desenhoUseCases';

describe('evaluateDesenhoGuessProximity — Algoritmo Damerau-Levenshtein OSA e Regras de Proximidade (UC12 / Issue #126)', () => {
  it('deve retornar exact quando palpite e segredo coincidem após normalização de acentos, cedilha, caixa e espaços', () => {
    expect(evaluateDesenhoGuessProximity('girafa', 'girafa')).toBe('exact');
    expect(evaluateDesenhoGuessProximity('  PÁSSARO  ', 'passaro')).toBe('exact');
    expect(evaluateDesenhoGuessProximity('coracao', 'Coração')).toBe('exact');
    expect(evaluateDesenhoGuessProximity('  arca   de   noe ', 'Arca de Noé')).toBe(
      'exact'
    );
  });

  it('deve retornar close para erro de 1 letra em palavras de 4 a 6 letras e miss para 2+ letras', () => {
    // 4 a 6 letras: limiar = 1
    expect(evaluateDesenhoGuessProximity('giraf', 'girafa')).toBe('close');
    expect(evaluateDesenhoGuessProximity('girafas', 'girafa')).toBe('close');
    expect(evaluateDesenhoGuessProximity('girava', 'girafa')).toBe('close');
    expect(evaluateDesenhoGuessProximity('barcp', 'barco')).toBe('close');

    // 2 letras de diferença em palavra de 6 letras -> miss
    expect(evaluateDesenhoGuessProximity('gireve', 'girafa')).toBe('miss');
  });

  it('deve retornar close para erro de 1 ou 2 letras em palavras longas (>= 7 letras) e miss para 3+ letras', () => {
    expect(evaluateDesenhoGuessProximity('passaru', 'pássaro')).toBe('close');
    expect(evaluateDesenhoGuessProximity('computado', 'computador')).toBe('close');
    expect(evaluateDesenhoGuessProximity('conputado', 'computador')).toBe('close');
    expect(evaluateDesenhoGuessProximity('arca de no', 'Arca de Noé')).toBe('close');
    expect(evaluateDesenhoGuessProximity('Arca Noe', 'Arca de Noé')).toBe('close');

    // 3 erros em palavra longa -> miss
    expect(evaluateDesenhoGuessProximity('conpuxado', 'computador')).toBe('miss');
  });

  it('deve detectar transposição adjacente como distância 1 (OSA)', () => {
    // Em Levenshtein simples seria distância 2 (rejeitado para L=6), mas em OSA é distância 1!
    expect(evaluateDesenhoGuessProximity('giraaf', 'girafa')).toBe('close');
    expect(evaluateDesenhoGuessProximity('baroc', 'barco')).toBe('close');
    expect(evaluateDesenhoGuessProximity('compuatdor', 'computador')).toBe('close');
  });

  it('deve retornar close para variação de plural (+s / +es) em ambas as direções quando L >= 4', () => {
    expect(evaluateDesenhoGuessProximity('flores', 'flor')).toBe('close');
    expect(evaluateDesenhoGuessProximity('flor', 'flores')).toBe('close');
    expect(evaluateDesenhoGuessProximity('arvores', 'árvore')).toBe('close');
    expect(evaluateDesenhoGuessProximity('arvore', 'árvores')).toBe('close');
    expect(evaluateDesenhoGuessProximity('capitaes', 'capitão')).toBe('close');
  });

  it('nunca deve disparar close para palavras secretas curtas (<= 3 letras) nem palpites muito curtos (< 3 caracteres)', () => {
    expect(evaluateDesenhoGuessProximity('sal', 'sol')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('sols', 'sol')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('mal', 'mar')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('paos', 'pão')).toBe('miss');

    // Palpites com menos de 3 caracteres úteis
    expect(evaluateDesenhoGuessProximity('fl', 'flor')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('ca', 'casa')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('   ', 'girafa')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('girafa', '   ')).toBe('miss');
  });

  it('deve retornar miss rapidamente para palavras totalmente diferentes ou com grande diferença de tamanho', () => {
    expect(evaluateDesenhoGuessProximity('abacaxi', 'girafa')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('elefante', 'barco')).toBe('miss');
    expect(evaluateDesenhoGuessProximity('bicicleta', 'computador')).toBe('miss');
  });
});
