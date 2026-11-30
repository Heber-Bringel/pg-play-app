import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import { useTheme, type AppTokens } from '@/view/theme';

export type TurnCountdownOverlayProps = {
  step: PreGameCountdownStep;
  title: string;
  caption?: string;
  helperText?: string;
  reduceMotion?: boolean;
};

const stepLabel = (step: PreGameCountdownStep): string =>
  step === 0 ? 'VAI!' : String(step);

// Contagem pré-jogo "3, 2, 1, VAI!" (issue #99). Cada passo tem uma cor do
// Design System e entra com um salto elástico; com "Reduzir movimento"
// (RNF09) o número só troca, sem animação.
export const TurnCountdownOverlay = ({
  step,
  title,
  caption = 'Prepare-se! O jogo vai começar...',
  helperText,
  reduceMotion = false,
}: TurnCountdownOverlayProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { color, motion } = activeTokens.semantic;

  const stepColor =
    step === 3
      ? color.action
      : step === 2
        ? color.secondary
        : step === 1
          ? color.highlightBorder
          : color.success;

  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return undefined;
    }
    scale.setValue(1.3);
    const animation = Animated.spring(scale, {
      toValue: 1,
      damping: motion.spring.spatial.damping,
      stiffness: motion.spring.spatial.stiffness,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [step, reduceMotion, scale, motion.spring.spatial.damping, motion.spring.spatial.stiffness]);

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLiveRegion="assertive"
      accessibilityLabel={`${title}${/[.!?]$/.test(title) ? '' : '.'} ${
        step === 0 ? 'Vai!' : `Começando em ${step}`
      }`}
    >
      <Text
        allowFontScaling
        maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
        style={styles.title}
      >
        {title}
      </Text>
      <Text allowFontScaling style={styles.caption}>
        {caption}
      </Text>
      <Animated.View
        style={[
          styles.badge,
          { borderColor: stepColor, transform: [{ scale }] },
        ]}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[styles.number, { color: stepColor }]}
        >
          {stepLabel(step)}
        </Text>
      </Animated.View>
      {helperText ? (
        <Text allowFontScaling style={styles.helper}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { card } = activeTokens.component;
  // Círculo com folga para "VAI!" em fonte display.
  const badgeSize = space['2xl'] * 3;
  return StyleSheet.create({
    card: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.md,
      padding: card.padding,
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
    },
    title: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    caption: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    badge: {
      width: badgeSize,
      height: badgeSize,
      borderRadius: radius.full,
      borderWidth: border.focus,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: color.surface,
    },
    number: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
    },
    helper: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
  });
};
