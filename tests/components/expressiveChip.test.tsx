import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { tokens } from '@/view/theme';

describe('ExpressiveChip (RNTL)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza rótulo, papel acessível e dispara onPress', async () => {
    const onPress = jest.fn();
    await render(<ExpressiveChip label="Todos" selected onPress={onPress} />);

    const chip = screen.getByLabelText('Todos');
    expect(chip.props.accessibilityRole).toBe('button');
    expect(chip.props.accessibilityState).toEqual({
      disabled: false,
      selected: true,
    });

    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica mola espacial e shape morphing ao pressionar e soltar', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(<ExpressiveChip label="1 Celular" onPress={jest.fn()} />);

    const chip = screen.getByLabelText('1 Celular');
    expect(StyleSheet.flatten(chip.props.style).borderRadius).toBe(
      tokens.component.chip.radius
    );

    await fireEvent(chip, 'pressIn');
    expect(springSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: tokens.semantic.motion.scale.pressed,
        damping: tokens.semantic.motion.spring.spatial.damping,
        stiffness: tokens.semantic.motion.spring.spatial.stiffness,
        useNativeDriver: true,
      })
    );
    expect(timingSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: 1,
        duration: tokens.semantic.motion.duration.short,
        useNativeDriver: false,
      })
    );
    expect(StyleSheet.flatten(chip.props.style).borderRadius).toBe(
      tokens.component.chip.radiusPressed
    );

    await fireEvent(chip, 'pressOut');
    expect(StyleSheet.flatten(chip.props.style).borderRadius).toBe(
      tokens.component.chip.radius
    );
  });

  it('suprime animações quando reduceMotion=true (RNF09)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <ExpressiveChip label="Multiplayer" reduceMotion onPress={jest.fn()} />
    );

    const chip = screen.getByLabelText('Multiplayer');
    await fireEvent(chip, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(chip.props.style).borderRadius).toBe(
      tokens.component.chip.radiusPressed
    );
  });
});
