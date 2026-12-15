import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { LetterKey } from '@/view/components/letterKey';
import { tokens } from '@/view/theme';

describe('LetterKey (RNTL)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('dispara onPress com a letra quando disponível', async () => {
    const onPress = jest.fn();
    await render(<LetterKey letter="A" status="available" onPress={onPress} />);

    const key = screen.getByLabelText('Letra A, disponível');
    expect(key.props.accessibilityRole).toBe('button');
    expect(key.props.accessibilityState).toEqual({ disabled: false });

    await fireEvent.press(key);
    expect(onPress).toHaveBeenCalledWith('A');
  });

  it('aplica mola espacial e shape morphing quando disponível e pressionada', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(<LetterKey letter="B" status="available" onPress={jest.fn()} />);

    const key = screen.getByLabelText('Letra B, disponível');
    expect(StyleSheet.flatten(key.props.style).borderRadius).toBe(
      tokens.component.key.radius,
    );

    await fireEvent(key, 'pressIn');
    expect(springSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: tokens.semantic.motion.scale.pressed,
        damping: tokens.semantic.motion.spring.spatial.damping,
        stiffness: tokens.semantic.motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
    );
    expect(timingSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: 1,
        duration: tokens.semantic.motion.duration.short,
        useNativeDriver: false,
      }),
    );
    expect(StyleSheet.flatten(key.props.style).borderRadius).toBe(
      tokens.component.key.radiusPressed,
    );

    await fireEvent(key, 'pressOut');
    expect(StyleSheet.flatten(key.props.style).borderRadius).toBe(
      tokens.component.key.radius,
    );
  });

  it('desabilita tecla e bloqueia animações quando status é hit ou miss', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');
    const onPress = jest.fn();

    await render(<LetterKey letter="E" status="hit" onPress={onPress} />);

    const hitKey = screen.getByLabelText('Letra E, correta, já utilizada');
    expect(hitKey.props.disabled).toBe(true);
    expect(hitKey.props.accessibilityState).toEqual({ disabled: true });
    expect(StyleSheet.flatten(hitKey.props.style).borderRadius).toBe(
      tokens.semantic.radius.full,
    );
    await fireEvent(hitKey, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();

    await render(<LetterKey letter="Z" status="miss" onPress={onPress} />);
    const missKey = screen.getByLabelText('Letra Z, incorreta, já utilizada');
    expect(missKey.props.disabled).toBe(true);
    expect(missKey.props.accessibilityState).toEqual({ disabled: true });
    expect(StyleSheet.flatten(missKey.props.style).borderRadius).toBe(
      tokens.component.key.radius,
    );
    await fireEvent(missKey, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
  });

  it('suprime animações quando reduceMotion=true (RNF09)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <LetterKey letter="C" status="available" reduceMotion onPress={jest.fn()} />,
    );

    const key = screen.getByLabelText('Letra C, disponível');
    await fireEvent(key, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(key.props.style).borderRadius).toBe(
      tokens.component.key.radiusPressed,
    );
  });
});
