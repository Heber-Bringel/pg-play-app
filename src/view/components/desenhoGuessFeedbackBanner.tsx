import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens } from '@/view/theme';

export type DesenhoGuessFeedbackTone = 'info' | 'warning' | 'success';

export type DesenhoGuessFeedbackBannerProps = {
  message: string;
  /** `info` = erro, `warning` = quase, `success` = acerto (#200). */
  tone: DesenhoGuessFeedbackTone;
  /** Força o "Reduzir movimento" (testes); por padrão segue o sistema. */
  reduceMotion?: boolean;
  testID?: string;
};

const ICON_BY_TONE: Record<DesenhoGuessFeedbackTone, 'close-circle-outline' | 'fire' | 'check-circle'> = {
  info: 'close-circle-outline',
  warning: 'fire',
  success: 'check-circle',
};

// Ponto de partida de cada acento antes da mola levar tudo ao repouso.
const ACCENT_START = {
  info: { containerScale: null, iconScale: 1, shake: true },
  warning: { containerScale: null, iconScale: 1.3, shake: false },
  success: { containerScale: 0.85, iconScale: 0.5, shake: false },
} as const;

/**
 * Retorno do palpite do Desenho (#200) com mola M3 Expressive. Entra subindo e
 * crescendo (mola `spatial`) com fade (mola `effects`) e ganha um acento por
 * tipo: o erro balança de lado, o fogo do "quase" pulsa e o acerto dá um "pop".
 * Como a ViewModel limpa o retorno a cada envio, o aviso remonta e a animação
 * se repete a cada palpite. Com "Reduzir movimento", aparece já no lugar.
 */
export const DesenhoGuessFeedbackBanner = ({
  message,
  tone,
  reduceMotion,
  testID = 'desenho-guess-feedback-banner',
}: DesenhoGuessFeedbackBannerProps) => {
  const activeTokens = useTheme();
  const systemReduceMotion = useReduceMotion();
  const shouldReduceMotion = reduceMotion ?? systemReduceMotion;
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { motion, space } = activeTokens.semantic;
  const accent = ACCENT_START[tone];

  const opacity = useRef(new Animated.Value(shouldReduceMotion ? 1 : 0)).current;
  const scale = useRef(
    new Animated.Value(
      shouldReduceMotion ? motion.scale.rest : (accent.containerScale ?? motion.scale.pressed)
    )
  ).current;
  const translateY = useRef(new Animated.Value(shouldReduceMotion ? 0 : space.sm)).current;
  const translateX = useRef(
    new Animated.Value(!shouldReduceMotion && accent.shake ? space.sm : 0)
  ).current;
  const iconScale = useRef(
    new Animated.Value(shouldReduceMotion ? motion.scale.rest : accent.iconScale)
  ).current;

  useEffect(() => {
    if (shouldReduceMotion) {
      opacity.setValue(1);
      scale.setValue(motion.scale.rest);
      translateY.setValue(0);
      translateX.setValue(0);
      iconScale.setValue(motion.scale.rest);
      return undefined;
    }

    const spatial = (value: Animated.Value, toValue: number) =>
      Animated.spring(value, {
        toValue,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      });

    const entrance = Animated.parallel([
      spatial(scale, motion.scale.rest),
      spatial(translateY, 0),
      spatial(translateX, 0),
      spatial(iconScale, motion.scale.rest),
      Animated.spring(opacity, {
        toValue: 1,
        damping: motion.spring.effects.damping,
        stiffness: motion.spring.effects.stiffness,
        useNativeDriver: true,
      }),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [iconScale, motion, opacity, scale, shouldReduceMotion, translateX, translateY]);

  const kind = activeTokens.component.banner[tone];

  return (
    <Animated.View
      testID={testID}
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        { backgroundColor: kind.bg, borderColor: kind.border },
        { opacity, transform: [{ translateX }, { translateY }, { scale }] },
      ]}
    >
      <Animated.View testID={`${testID}-icon`} style={{ transform: [{ scale: iconScale }] }}>
        <MaterialCommunityIcons
          name={ICON_BY_TONE[tone]}
          size={activeTokens.semantic.icon.sm}
          color={kind.text}
        />
      </Animated.View>
      <Animated.Text
        allowFontScaling
        maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
        style={[styles.text, { color: kind.text }]}
      >
        {message}
      </Animated.Text>
    </Animated.View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { font, space, border } = activeTokens.semantic;
  const { banner } = activeTokens.component;

  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      padding: space.md,
    },
    text: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      flexShrink: 1,
    },
  });
};
