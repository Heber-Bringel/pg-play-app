import React from 'react';
import { Animated } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import {
  AdedonhaLetterCelebration,
  buildCelebrationParticles,
  CELEBRATION_PARTICLE_COUNT,
} from '@/view/components/adedonhaLetterCelebration';
import { tokens } from '@/view/theme';

describe('Destaque da letra sorteada na Roleta da Adedonha (Issue #209)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('distribui as partículas em volta do centro, com tamanhos e formas alternados', () => {
    const particles = buildCelebrationParticles(96, 24, 8, 12, 16);

    expect(particles).toHaveLength(CELEBRATION_PARTICLE_COUNT);
    // A primeira sai para a direita, com a "gravidade" puxando para baixo.
    expect(particles[0].dx).toBeCloseTo(96);
    expect(particles[0].dy).toBeCloseTo(16);
    // Distâncias variam em degraus de `spread`.
    expect(Math.hypot(particles[1].dx, particles[1].dy - 16)).toBeCloseTo(96 + 24);
    expect(particles.map((p) => p.size).slice(0, 4)).toEqual([12, 8, 12, 8]);
    expect(particles.filter((p) => p.isDiamond)).toHaveLength(5);
    expect(new Set(particles.map((p) => p.colorIndex))).toEqual(new Set([0, 1, 2, 3]));
  });

  it('a letra salta com spring.spatial e as partículas explodem com a curva de desaceleração', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    const springSpy = jest.spyOn(Animated, 'spring');
    const onFinished = jest.fn();

    await render(<AdedonhaLetterCelebration letter="M" reduceMotion={false} onFinished={onFinished} />);

    const { motion, space } = tokens.semantic;
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: 1,
        duration: motion.duration.long * 1.5,
        easing: expect.any(Function),
        useNativeDriver: true,
      })
    );
    // Salto para cima...
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -space.lg, duration: motion.duration.short })
    );
    // ...e volta/crescimento com a mola espacial.
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, ...motion.spring.spatial, useNativeDriver: true })
    );
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, ...motion.spring.spatial })
    );

    const hidden = { includeHiddenElements: true };
    expect(screen.getAllByTestId('adedonha-letter-celebration-particle', hidden)).toHaveLength(
      CELEBRATION_PARTICLE_COUNT
    );
    expect(screen.getByTestId('adedonha-letter-celebration-ring', hidden)).toBeTruthy();
    expect(screen.getByText('M', hidden)).toBeTruthy();
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('com "Reduzir movimento" não anima nem solta partículas', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    const springSpy = jest.spyOn(Animated, 'spring');
    const onFinished = jest.fn();

    await render(<AdedonhaLetterCelebration letter="M" reduceMotion onFinished={onFinished} />);

    expect(timingSpy).not.toHaveBeenCalled();
    expect(springSpy).not.toHaveBeenCalled();
    expect(
      screen.queryAllByTestId('adedonha-letter-celebration-particle', { includeHiddenElements: true })
    ).toHaveLength(0);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });
});
