import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { GameCard } from '@/view/components/gameCard';
import { darkTokens, tokens } from '@/view/theme';

describe('GameCard (RNTL)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza título, tag e dispara onPress quando interativo', async () => {
    const onPress = jest.fn();
    await render(
      <GameCard
        title="Quiz Relâmpago"
        description="Perguntas rápidas em equipe"
        playersTag="2+ Equipes"
        icon="lightning-bolt"
        onPress={onPress}
      />,
    );

    expect(screen.getByText('Quiz Relâmpago')).toBeTruthy();
    expect(screen.getByText('2+ Equipes')).toBeTruthy();

    const card = screen.getByLabelText(
      'Quiz Relâmpago. 2+ Equipes. Perguntas rápidas em equipe',
    );
    expect(card.props.accessibilityState).toEqual({ disabled: false });

    await fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica escala sutil (0.98) com mola espacial e shape morphing ao pressionar card interativo', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <GameCard
        title="Mímica"
        description="Represente sem falar"
        playersTag="2+ Equipes"
        icon="drama-masks"
        onPress={jest.fn()}
      />,
    );

    const card = screen.getByLabelText(
      'Mímica. 2+ Equipes. Represente sem falar',
    );
    expect(StyleSheet.flatten(card.props.style).borderRadius).toBe(
      tokens.component.card.radius,
    );

    await fireEvent(card, 'pressIn');
    expect(springSpy).toHaveBeenCalledWith(
      expect.any(Animated.Value),
      expect.objectContaining({
        toValue: tokens.semantic.motion.scale.pressedSubtle,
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
    expect(StyleSheet.flatten(card.props.style).borderRadius).toBe(
      tokens.component.card.radiusPressed,
    );

    await fireEvent(card, 'pressOut');
    expect(StyleSheet.flatten(card.props.style).borderRadius).toBe(
      tokens.component.card.radius,
    );
  });

  it('bloqueia interação e animações quando disabled é true ou sem onPress', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');
    const onPress = jest.fn();

    await render(
      <GameCard
        title="Forca"
        description="Adivinhe a palavra"
        playersTag="2+ Equipes"
        icon="alphabetical"
        disabled
        onPress={onPress}
      />,
    );

    const card = screen.getByLabelText('Forca. 2+ Equipes. Adivinhe a palavra');
    expect(card.props.disabled).toBe(true);
    expect(card.props.accessibilityState).toEqual({ disabled: true });
    await fireEvent(card, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();

    await render(
      <GameCard
        title="Resumo"
        description="Sem ação"
        playersTag="Info"
        icon="information-outline"
      />,
    );
    const summaryCard = screen.getByLabelText('Resumo. Info. Sem ação');
    expect(summaryCard.props.accessibilityRole).toBe('summary');
    await fireEvent(summaryCard, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
  });

  it('suprime animações quando reduceMotion=true (RNF09)', async () => {
    const springSpy = jest.spyOn(Animated, 'spring');
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <GameCard
        title="Quiz"
        description="Modo acessível"
        playersTag="2+ Equipes"
        icon="lightning-bolt"
        reduceMotion
        onPress={jest.fn()}
      />,
    );

    const card = screen.getByLabelText('Quiz. 2+ Equipes. Modo acessível');
    await fireEvent(card, 'pressIn');
    expect(springSpy).not.toHaveBeenCalled();
    expect(timingSpy).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(card.props.style).borderRadius).toBe(
      tokens.component.card.radiusPressed,
    );
  });

  it('aplica tokens escuros quando themeMode="dark" (Issue #67)', async () => {
    await render(
      <GameCard
        title="A Noite · Turno do Assassino"
        description="Assassino, acorde em silêncio."
        playersTag="5 vivos na cidade"
        icon="weather-night"
        themeMode="dark"
      />,
    );

    const card = screen.getByLabelText(
      'A Noite · Turno do Assassino. 5 vivos na cidade. Assassino, acorde em silêncio.',
    );
    expect(card.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          backgroundColor: darkTokens.component.card.bg,
        }),
      ]),
    );
  });
});
