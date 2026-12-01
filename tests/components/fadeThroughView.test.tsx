import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FADE_THROUGH_INITIAL_SCALE, FadeThroughView } from '@/view/components/fadeThroughView';
import { tokens } from '@/view/theme';

describe('FadeThroughView — "fade through" do M3 entre as abas (#100)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('entra crescendo de 92% e aparecendo em motion.duration.medium', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    await render(
      <FadeThroughView>
        <Text>Conteúdo</Text>
      </FadeThroughView>
    );

    expect(screen.getByText('Conteúdo')).toBeTruthy();
    expect(FADE_THROUGH_INITIAL_SCALE).toBe(0.92);
    expect(timingSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: 1,
        duration: tokens.semantic.motion.duration.medium,
        useNativeDriver: true,
      })
    );
    const style = StyleSheet.flatten(screen.getByTestId('fade-through-view').props.style);
    expect(style.flex).toBe(1);
  });

  it('com "Reduzir movimento" mostra o conteúdo direto, sem animar', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const timingSpy = jest.spyOn(Animated, 'timing');
    await render(
      <FadeThroughView>
        <Text>Conteúdo</Text>
      </FadeThroughView>
    );

    const style = StyleSheet.flatten(screen.getByTestId('fade-through-view').props.style);
    expect((style.opacity as { val: number }).val).toBe(1);
    // A única animação disparada é a do 1º render, antes de o sistema responder.
    expect(timingSpy).toHaveBeenCalledTimes(1);
  });
});
