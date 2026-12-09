import React from 'react';
import { Animated, ScrollView, StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import {
  DesenhoGuessFeed,
  type DesenhoGuessFeedItem,
} from '@/view/components/desenhoGuessFeed';
import { tokens } from '@/view/theme';

const createGuess = (
  overrides: Partial<DesenhoGuessFeedItem> = {}
): DesenhoGuessFeedItem => ({
  id: 'g-1',
  playerId: 'p2',
  playerNickname: 'Ana',
  text: 'barco',
  isCorrect: false,
  isClose: false,
  pointsAwarded: 0,
  createdAt: '2026-12-02T10:00:00.000Z',
  ...overrides,
});

describe('DesenhoGuessFeed — Feed Dedicado de Palpites (UC12 / Issue #125)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve exibir estado vazio e não chamar scrollToEnd quando não houver palpites', async () => {
    const scrollToEndSpy = jest
      .spyOn(ScrollView.prototype, 'scrollToEnd')
      .mockImplementation(() => {});

    const screen = await render(
      <DesenhoGuessFeed guesses={[]} currentPlayerId="p1" />
    );

    expect(
      screen.getByText('Nenhum palpite ainda. Seja o primeiro!')
    ).toBeTruthy();
    expect(scrollToEndSpy).not.toHaveBeenCalled();

    const list = screen.getByTestId('desenho-guess-feed-list');
    expect(list.props.nestedScrollEnabled).toBe(true);
    expect(StyleSheet.flatten(list.props.style).maxHeight).toBe(
      tokens.component.guessFeed.maxHeight
    );
  });

  it('deve renderizar todos os palpites sem truncamento e alinhar autor local à direita vs colegas à esquerda', async () => {
    const guesses: DesenhoGuessFeedItem[] = Array.from(
      { length: 10 },
      (_, index) =>
        createGuess({
          id: `g-${index + 1}`,
          playerId: index % 2 === 0 ? 'p1' : 'p2',
          playerNickname: index % 2 === 0 ? 'Roger' : 'Ana',
          text: `palpite-${index + 1}`,
        })
    );

    const screen = await render(
      <DesenhoGuessFeed guesses={guesses} currentPlayerId="p1" />
    );

    expect(screen.getByText('palpite-1')).toBeTruthy();
    expect(screen.getByText('palpite-10')).toBeTruthy();

    // Palpite próprio (p1) alinhado à direita
    const ownRow = screen.getByTestId('desenho-guess-row-g-1');
    expect(StyleSheet.flatten(ownRow.props.style).justifyContent).toBe(
      'flex-end'
    );
    const ownBubble = screen.getByTestId('desenho-guess-bubble-g-1');
    expect(StyleSheet.flatten(ownBubble.props.style).backgroundColor).toBe(
      tokens.component.guessFeed.bubble.ownBg
    );

    // Palpite de colega (p2) alinhado à esquerda exibindo o apelido
    const otherRow = screen.getByTestId('desenho-guess-row-g-2');
    expect(StyleSheet.flatten(otherRow.props.style).justifyContent).toBe(
      'flex-start'
    );
    expect(screen.getAllByText('Ana').length).toBeGreaterThan(0);
    const otherBubble = screen.getByTestId('desenho-guess-bubble-g-2');
    expect(StyleSheet.flatten(otherBubble.props.style).backgroundColor).toBe(
      tokens.component.guessFeed.bubble.commonBg
    );

    // Apenas o último item tem accessibilityLiveRegion="polite"
    expect(ownRow.props.accessibilityLiveRegion).toBeUndefined();
    expect(
      screen.getByTestId('desenho-guess-row-g-10').props.accessibilityLiveRegion
    ).toBe('polite');
  });

  it('deve diferenciar variante acerto sem vazar a palavra secreta (RNF06 e RNF11) e suportar variante quase', async () => {
    const guesses: DesenhoGuessFeedItem[] = [
      createGuess({
        id: 'g-hit',
        playerId: 'p2',
        playerNickname: 'Ana',
        text: 'Arca de Noé',
        isCorrect: true,
        pointsAwarded: 20,
      }),
      createGuess({
        id: 'g-close-own',
        playerId: 'p1',
        playerNickname: 'Roger',
        text: 'Arca de No',
        isCorrect: false,
        isClose: true,
      }),
      createGuess({
        id: 'g-close-other',
        playerId: 'p3',
        playerNickname: 'Lucas',
        text: 'Arca Noe',
        isCorrect: false,
        isClose: true,
      }),
    ];

    const screen = await render(
      <DesenhoGuessFeed guesses={guesses} currentPlayerId="p1" />
    );

    // Variante acerto: texto com acertou! e pontos, nunca a palavra secreta
    expect(screen.getByText('Ana acertou! (+20 pts)')).toBeTruthy();
    expect(screen.queryByText('Arca de Noé')).toBeNull();
    const hitBubble = screen.getByTestId('desenho-guess-bubble-g-hit');
    expect(StyleSheet.flatten(hitBubble.props.style).backgroundColor).toBe(
      tokens.component.guessFeed.bubble.successBg
    );

    // Variante quase: aviso padronizado sem revelar os palpites próximos (Issue #126)
    expect(screen.getByText('🔥 Roger está quase lá!')).toBeTruthy();
    expect(screen.getByText('🔥 Lucas está quase lá!')).toBeTruthy();
    expect(screen.queryByText('Arca de No')).toBeNull();
    expect(screen.queryByText('Arca Noe')).toBeNull();
    const closeBubble = screen.getByTestId('desenho-guess-bubble-g-close-own');
    expect(StyleSheet.flatten(closeBubble.props.style).backgroundColor).toBe(
      tokens.component.guessFeed.bubble.warningBg
    );
  });

  it('deve executar auto-scroll respeitando reduceMotion (RNF09)', async () => {
    const scrollToEndSpy = jest
      .spyOn(ScrollView.prototype, 'scrollToEnd')
      .mockImplementation(() => {});

    const initialGuesses = [createGuess({ id: 'g-1', text: 'barco' })];
    const screen = await render(
      <DesenhoGuessFeed
        guesses={initialGuesses}
        currentPlayerId="p1"
        reduceMotion={false}
      />
    );

    expect(scrollToEndSpy).toHaveBeenCalledWith({ animated: true });

    scrollToEndSpy.mockClear();
    await screen.rerender(
      <DesenhoGuessFeed
        guesses={[
          ...initialGuesses,
          createGuess({ id: 'g-2', text: 'navio' }),
        ]}
        currentPlayerId="p1"
        reduceMotion={true}
      />
    );

    expect(scrollToEndSpy).toHaveBeenCalledWith({ animated: false });
  });
});

describe('DesenhoGuessFeed — entrada com mola das bolhas novas (Issue #200)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const springTargets = (spy: jest.SpyInstance) =>
    spy.mock.calls.map(([, config]) => (config as { toValue: number }).toValue);

  it('não anima as bolhas que já estavam na lista e anima só a que chega depois', async () => {
    jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockImplementation(() => {});
    const springSpy = jest.spyOn(Animated, 'spring');
    const first = createGuess({ id: 'g-1', text: 'barco' });

    const screen = await render(
      <DesenhoGuessFeed guesses={[first]} currentPlayerId="p1" reduceMotion={false} />
    );
    expect(springSpy).not.toHaveBeenCalled();

    await screen.rerender(
      <DesenhoGuessFeed
        guesses={[first, createGuess({ id: 'g-2', text: 'Quase lá!', isClose: true })]}
        currentPlayerId="p1"
        reduceMotion={false}
      />
    );

    const { spatial, effects } = tokens.semantic.motion.spring;
    expect(springSpy).toHaveBeenCalledTimes(3);
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, ...spatial })
    );
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, ...effects })
    );
    expect(springTargets(springSpy)).toContain(tokens.semantic.motion.scale.rest);
  });

  it('com "Reduzir movimento" a bolha nova aparece sem mola', async () => {
    jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockImplementation(() => {});
    const springSpy = jest.spyOn(Animated, 'spring');
    const first = createGuess({ id: 'g-1' });

    const screen = await render(
      <DesenhoGuessFeed guesses={[first]} currentPlayerId="p1" reduceMotion />
    );
    await screen.rerender(
      <DesenhoGuessFeed
        guesses={[first, createGuess({ id: 'g-2', text: 'navio' })]}
        currentPlayerId="p1"
        reduceMotion
      />
    );

    expect(springSpy).not.toHaveBeenCalled();
  });
});
