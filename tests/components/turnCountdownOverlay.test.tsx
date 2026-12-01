import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { tokens } from '@/view/theme';

const TITLE = 'Vez da equipe Leões de Judá, vamos lá!';

describe('TurnCountdownOverlay — contagem "3, 2, 1, VAI!" (#99)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<[PreGameCountdownStep, string, string, string]>([
    [3, '3', tokens.semantic.color.action, tokens.semantic.color.onAction],
    [2, '2', tokens.semantic.color.secondary, tokens.semantic.color.onSecondary],
    [1, '1', tokens.semantic.color.highlight, tokens.semantic.color.onHighlight],
    [0, 'VAI!', tokens.semantic.color.success, tokens.semantic.color.onSuccess],
  ])(
    'passo %s pinta a tela inteira e mostra "%s" com contraste',
    async (step, label, background, content) => {
      await render(<TurnCountdownOverlay step={step} title={TITLE} reduceMotion />);

      const layer = StyleSheet.flatten(
        screen.getByTestId('turn-countdown-background').props.style
      );
      expect(layer).toMatchObject({
        position: 'absolute',
        top: 0,
        bottom: 0,
        backgroundColor: background,
      });
      const number = StyleSheet.flatten(screen.getByText(label).props.style);
      expect(number.color).toBe(content);
      const title = StyleSheet.flatten(screen.getByText(TITLE).props.style);
      expect(title.color).toBe(content);
    }
  );

  it('ocupa a tela toda num Modal, inclusive em paisagem (Quem Sou Eu?)', async () => {
    await render(<TurnCountdownOverlay step={3} title={TITLE} reduceMotion />);
    const modal = screen.getByTestId('turn-countdown-modal');
    expect(modal.props.visible).toBe(true);
    expect(modal.props.statusBarTranslucent).toBe(true);
    expect(modal.props.supportedOrientations).toEqual(['portrait', 'landscape']);
  });

  it('troca a cor com fade: a cor anterior fica por baixo enquanto a nova aparece', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    const { rerender } = await render(<TurnCountdownOverlay step={3} title={TITLE} />);

    await rerender(<TurnCountdownOverlay step={2} title={TITLE} />);

    const previous = StyleSheet.flatten(
      screen.getByTestId('turn-countdown-previous-background').props.style
    );
    expect(previous.backgroundColor).toBe(tokens.semantic.color.action);
    const current = StyleSheet.flatten(
      screen.getByTestId('turn-countdown-background').props.style
    );
    expect(current.backgroundColor).toBe(tokens.semantic.color.secondary);
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: tokens.semantic.motion.duration.medium })
    );
  });

  it('mostra equipe, legenda padrão e anuncia o passo ao leitor de tela', async () => {
    await render(<TurnCountdownOverlay step={2} title={TITLE} reduceMotion />);

    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.getByText('Prepare-se! O jogo vai começar...')).toBeTruthy();
    const card = screen.getByLabelText(`${TITLE} Começando em 2`);
    expect(card.props.accessibilityLiveRegion).toBe('assertive');
  });

  it('aceita legenda e texto de apoio próprios (Quem Sou Eu?)', async () => {
    await render(
      <TurnCountdownOverlay
        step={0}
        title={TITLE}
        caption="Posicione o celular na testa!"
        helperText="A equipe já pode se preparar."
        reduceMotion
      />
    );

    expect(screen.getByText('Posicione o celular na testa!')).toBeTruthy();
    expect(screen.getByText('A equipe já pode se preparar.')).toBeTruthy();
    expect(screen.getByLabelText(`${TITLE} Vai!`)).toBeTruthy();
  });

  it('anima o salto do número sem "Reduzir movimento" e fica parado com ele', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');

    const { rerender } = await render(
      <TurnCountdownOverlay step={3} title={TITLE} reduceMotion />
    );
    expect(springSpy).not.toHaveBeenCalled();

    await rerender(<TurnCountdownOverlay step={2} title={TITLE} />);
    expect(springSpy).toHaveBeenCalledTimes(1);
  });
});
