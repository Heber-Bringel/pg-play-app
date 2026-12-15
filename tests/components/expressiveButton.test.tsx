import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { tokens } from '@/view/theme';

describe('ExpressiveButton (RNTL)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza label e dispara onPress quando habilitado', async () => {
    const onPress = jest.fn();
    await render(<ExpressiveButton label="Iniciar Jogo" icon="play" onPress={onPress} />);

    const button = screen.getByLabelText('Iniciar Jogo');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityState).toEqual({ disabled: false });

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('expõe disabled e accessibilityState.disabled quando desabilitado', async () => {
    const onPress = jest.fn();
    await render(<ExpressiveButton label="Continuar" disabled onPress={onPress} />);

    const button = screen.getByLabelText('Continuar');
    expect(button.props.disabled).toBe(true);
    expect(button.props.accessibilityState).toEqual({ disabled: true });
  });

  it('aplica Animated.spring (motion.spring.spatial) e shape morphing em motion.duration.short ao pressionar e soltar', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(<ExpressiveButton label="Começar" onPress={jest.fn()} />);

    const button = screen.getByLabelText('Começar');
    expect(StyleSheet.flatten(button.props.style).borderRadius).toBe(
      tokens.component.button.radius
    );

    await fireEvent(button, 'pressIn');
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
    expect(StyleSheet.flatten(button.props.style).borderRadius).toBe(
      tokens.component.button.radiusPressed
    );

    await fireEvent(button, 'pressOut');
    expect(springSpy).toHaveBeenLastCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: tokens.semantic.motion.scale.rest,
        damping: tokens.semantic.motion.spring.spatial.damping,
        stiffness: tokens.semantic.motion.spring.spatial.stiffness,
        useNativeDriver: true,
      })
    );
    expect(timingSpy).toHaveBeenLastCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: 0,
        duration: tokens.semantic.motion.duration.short,
        useNativeDriver: false,
      })
    );
    expect(StyleSheet.flatten(button.props.style).borderRadius).toBe(
      tokens.component.button.radius
    );
  });

  it('respeita reduceMotion=true e AccessibilityInfo.isReduceMotionEnabled executando troca instantânea (0 ms)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <ExpressiveButton label="Sem Movimento" reduceMotion onPress={jest.fn()} />
    );

    const button = screen.getByLabelText('Sem Movimento');
    await fireEvent(button, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(button.props.style).borderRadius).toBe(
      tokens.component.button.radiusPressed
    );

    await fireEvent(button, 'pressOut');
    expect(StyleSheet.flatten(button.props.style).borderRadius).toBe(
      tokens.component.button.radius
    );

    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValueOnce(true);
    await render(
      <ExpressiveButton label="Preferência Sistema" onPress={jest.fn()} />
    );
    const systemButton = screen.getByLabelText('Preferência Sistema');
    await fireEvent(systemButton, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(systemButton.props.style).borderRadius).toBe(
      tokens.component.button.radiusPressed
    );
  });

  it('não dispara animações quando desabilitado', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <ExpressiveButton label="Bloqueado" disabled onPress={jest.fn()} />
    );

    const button = screen.getByLabelText('Bloqueado');
    await fireEvent(button, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
  });

  it('com loading troca o ícone pelo indicador de carregamento, bloqueia o toque e marca busy (#185)', async () => {
    const onPress = jest.fn();
    await render(
      <ExpressiveButton
        label="Entrando..."
        icon="account-arrow-right"
        variant="primaryJumbo"
        loading
        onPress={onPress}
      />
    );

    const button = screen.getByLabelText('Entrando...');
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
    expect(screen.getByTestId('expressive-loading-indicator')).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toContain('account-arrow-right');
    // O toque fica bloqueado: o Pressable recebe disabled (o mock de testes não simula o bloqueio).
    expect(button.props.disabled).toBe(true);
  });
});
