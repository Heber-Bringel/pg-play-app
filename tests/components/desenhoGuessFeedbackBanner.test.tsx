import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { tokens } from '@/view/theme';
import { DesenhoGuessFeedbackBanner } from '@/view/components/desenhoGuessFeedbackBanner';

type MockValue = { val: number };
type Rendered = Awaited<ReturnType<typeof render>>;

const flatMotion = (node: ReturnType<Rendered["getByTestId"]>) =>
  Object.assign({}, ...[].concat(node.props.style as never).filter(Boolean)) as {
    opacity?: MockValue;
    transform: Array<{ translateX?: MockValue; translateY?: MockValue; scale?: MockValue }>;
  };

const motionOf = (screen: Rendered) => {
  const banner = flatMotion(screen.getByTestId('desenho-guess-feedback-banner'));
  const icon = flatMotion(screen.getByTestId('desenho-guess-feedback-banner-icon'));
  return {
    opacity: banner.opacity?.val,
    translateX: banner.transform.find((t) => t.translateX)?.translateX?.val,
    translateY: banner.transform.find((t) => t.translateY)?.translateY?.val,
    scale: banner.transform.find((t) => t.scale)?.scale?.val,
    iconScale: icon.transform.find((t) => t.scale)?.scale?.val,
  };
};

const iconNameOf = (screen: Rendered) => {
  const wrapper = screen.getByTestId('desenho-guess-feedback-banner-icon');
  const [icon] = React.Children.toArray(wrapper.props.children) as React.ReactElement<{
    name: string;
  }>[];
  return icon.props.name;
};

describe('DesenhoGuessFeedbackBanner (Issue #200)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['info', 'Não é isso. Tente outro palpite!', 'close-circle-outline'],
    ['warning', 'É quase isso! Você está muito perto.', 'fire'],
    ['success', 'Acertou! +20 pts', 'check-circle'],
  ] as const)(
    'tom %s: texto, ícone e cores próprios, anunciados ao leitor de tela',
    async (tone, message, iconName) => {
      const screen = await render(
        <DesenhoGuessFeedbackBanner message={message} tone={tone} reduceMotion />
      );

      const banner = screen.getByTestId('desenho-guess-feedback-banner');
      const flat = StyleSheet.flatten(banner.props.style);
      expect(flat.backgroundColor).toBe(tokens.component.banner[tone].bg);
      expect(flat.borderColor).toBe(tokens.component.banner[tone].border);
      expect(flat.borderRadius).toBe(tokens.component.banner.radius);
      expect(banner.props.accessibilityLiveRegion).toBe('polite');
      expect(screen.getByText(message)).toBeTruthy();
      expect(iconNameOf(screen)).toBe(iconName);
    }
  );

  it('entra com mola spatial (posição e escala) e mola effects (opacidade)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    await render(
      <DesenhoGuessFeedbackBanner message="Não é isso." tone="info" reduceMotion={false} />
    );

    const { spatial, effects } = tokens.semantic.motion.spring;
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, ...spatial, useNativeDriver: true })
    );
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: tokens.semantic.motion.scale.rest,
        ...spatial,
        useNativeDriver: true,
      })
    );
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, ...effects, useNativeDriver: true })
    );
  });

  it.each([
    ['info', 'erro balança de lado', { translateX: 8, scale: 0.96, iconScale: 1 }],
    ['warning', 'quase pulsa o fogo', { translateX: 0, scale: 0.96, iconScale: 1.3 }],
    ['success', 'acerto dá um "pop"', { translateX: 0, scale: 0.85, iconScale: 0.5 }],
  ] as const)('tom %s parte do acento próprio: %s', async (tone, _label, start) => {
    const { space, motion } = tokens.semantic;
    expect(space.sm).toBe(8);
    expect(motion.scale.pressed).toBe(0.96);
    const screen = await render(
      <DesenhoGuessFeedbackBanner message="Palpite" tone={tone} reduceMotion={false} />
    );
    expect(motionOf(screen)).toEqual({ opacity: 0, translateY: space.sm, ...start });
  });

  it('com "Reduzir movimento" aparece já no lugar, sem molas', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const screen = await render(
      <DesenhoGuessFeedbackBanner message="Acertou!" tone="success" reduceMotion />
    );

    expect(springSpy).not.toHaveBeenCalled();
    expect(motionOf(screen)).toEqual({
      opacity: 1,
      translateX: 0,
      translateY: 0,
      scale: tokens.semantic.motion.scale.rest,
      iconScale: tokens.semantic.motion.scale.rest,
    });
  });
});
