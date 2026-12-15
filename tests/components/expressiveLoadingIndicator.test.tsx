import React from 'react';
import { Animated } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ExpressiveLoadingIndicator } from '@/view/components/expressiveLoadingIndicator';
import { tokens } from '@/view/theme';

describe('ExpressiveLoadingIndicator (Issue #185 · M3 Expressive)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('expõe progressbar ocupado com rótulo acessível', async () => {
    await render(<ExpressiveLoadingIndicator size={24} color="currentColor" reduceMotion />);

    const indicator = screen.getByTestId('expressive-loading-indicator');
    expect(indicator.props.accessibilityRole).toBe('progressbar');
    expect(indicator.props.accessibilityLabel).toBe('Carregando');
    expect(indicator.props.accessibilityState).toEqual({ busy: true });
  });

  it('gira continuamente e muda de forma/escala com a mola spring.spatial', async () => {
    const loopSpy = jest.spyOn(Animated, 'loop');
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(<ExpressiveLoadingIndicator size={24} color="currentColor" reduceMotion={false} />);

    // Rotação, "respiro" (escala) e forma (raio) em laços independentes.
    expect(loopSpy).toHaveBeenCalledTimes(3);
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: 1,
        duration: tokens.semantic.motion.duration.medium * 4,
        useNativeDriver: true,
      })
    );
    const { spatial } = tokens.semantic.motion.spring;
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ ...spatial, useNativeDriver: true })
    );
    // O raio da forma não roda no driver nativo.
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ ...spatial, useNativeDriver: false })
    );
  });

  it('fica parado com "Reduzir movimento"', async () => {
    const loopSpy = jest.spyOn(Animated, 'loop');
    await render(<ExpressiveLoadingIndicator size={16} color="currentColor" reduceMotion />);
    expect(loopSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('expressive-loading-indicator-shape')).toBeTruthy();
  });
});
