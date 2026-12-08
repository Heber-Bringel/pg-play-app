import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { QuizOption } from '@/view/components/quizOption';
import { tokens } from '@/view/theme';

describe('QuizOption (RNTL)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza alternativa padrão e dispara onPress', async () => {
    const onPress = jest.fn();
    await render(<QuizOption letter="A" text="Davi" status="default" onPress={onPress} />);

    const option = screen.getByLabelText('Alternativa A: Davi');
    expect(option.props.accessibilityRole).toBe('button');
    expect(option.props.accessibilityState).toEqual({
      disabled: false,
      selected: false,
    });

    await fireEvent.press(option);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica mola espacial e shape morphing ao pressionar alternativa interativa', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <QuizOption letter="A" text="Salomão" status="default" onPress={jest.fn()} />,
    );

    const option = screen.getByLabelText('Alternativa A: Salomão');
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.component.quiz.option.radius,
    );

    await fireEvent(option, 'pressIn');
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
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.component.quiz.option.radiusPressed,
    );

    await fireEvent(option, 'pressOut');
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.component.quiz.option.radius,
    );
  });

  it('indica resposta correta e preserva forma sem animar estado de resultado', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const onPress = jest.fn();
    await render(
      <QuizOption
        letter="B"
        text="Moisés"
        status="correct"
        disabled
        onPress={onPress}
      />,
    );

    const option = screen.getByLabelText('Alternativa B: Moisés, resposta correta');
    expect(option.props.disabled).toBe(true);
    expect(option.props.accessibilityState).toEqual({
      disabled: true,
      selected: true,
    });
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.semantic.radius.md,
    );

    await fireEvent(option, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
  });

  it('indica resposta incorreta no label acessível e preserva radius.sm', async () => {
    await render(<QuizOption letter="C" text="Pedro" status="wrong" onPress={jest.fn()} />);

    const option = screen.getByLabelText('Alternativa C: Pedro, resposta incorreta');
    expect(option.props.accessibilityState.selected).toBe(true);
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.semantic.radius.sm,
    );
  });

  it('suprime animações quando reduceMotion=true (RNF09)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <QuizOption
        letter="D"
        text="Paulo"
        status="default"
        reduceMotion
        onPress={jest.fn()}
      />,
    );

    const option = screen.getByLabelText('Alternativa D: Paulo');
    await fireEvent(option, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(option.props.style).borderRadius).toBe(
      tokens.component.quiz.option.radiusPressed,
    );
  });
});
