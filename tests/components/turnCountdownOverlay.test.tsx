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

  it.each<[PreGameCountdownStep, string, string]>([
    [3, '3', tokens.semantic.color.action],
    [2, '2', tokens.semantic.color.secondary],
    [1, '1', tokens.semantic.color.highlightBorder],
    [0, 'VAI!', tokens.semantic.color.success],
  ])('passo %s mostra "%s" na cor do token', async (step, label, expectedColor) => {
    await render(<TurnCountdownOverlay step={step} title={TITLE} reduceMotion />);

    const number = StyleSheet.flatten(screen.getByText(label).props.style);
    expect(number.color).toBe(expectedColor);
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
