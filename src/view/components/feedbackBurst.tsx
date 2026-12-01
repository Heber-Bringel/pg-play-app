import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme, type AppTokens } from '@/view/theme';

export type FeedbackBurstTone = 'success' | 'highlight';
// 'solid' destaca sobre cards neutros; 'soft' contrasta com cards já
// pintados de verde/amarelo (ex.: Quem Sou Eu?).
export type FeedbackBurstEmphasis = 'solid' | 'soft';

export type FeedbackBurstProps = {
  label: string;
  accessibilityLabel: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  tone: FeedbackBurstTone;
  emphasis?: FeedbackBurstEmphasis;
  // Muda a cada novo feedback para reiniciar a animação.
  triggerKey: number;
  durationMs: number;
  reduceMotion?: boolean;
};

// Selo que sobe e some sobre o card (issue #90). Com "Reduzir movimento"
// (RNF09) fica parado: só a cor e o texto avisam o resultado.
export const FeedbackBurst = ({
  label,
  accessibilityLabel,
  icon,
  tone,
  emphasis = 'solid',
  triggerKey,
  durationMs,
  reduceMotion = false,
}: FeedbackBurstProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const travel = activeTokens.semantic.space['2xl'];

  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    translateY.setValue(0);
    opacity.setValue(1);
    if (reduceMotion) {
      return undefined;
    }
    const halfDuration = Math.round(durationMs / 2);
    const animation = Animated.parallel([
      Animated.timing(translateY, {
        toValue: -travel,
        duration: durationMs,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        delay: halfDuration,
        duration: durationMs - halfDuration,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [triggerKey, durationMs, reduceMotion, travel, translateY, opacity]);

  const { color } = activeTokens.semantic;
  const isSuccess = tone === 'success';
  const isSoft = emphasis === 'soft';
  const badgeStyle = isSuccess
    ? isSoft
      ? styles.badgeSuccessSoft
      : styles.badgeSuccess
    : isSoft
      ? styles.badgeHighlightSoft
      : styles.badgeHighlight;
  const contentColor = isSuccess
    ? isSoft
      ? color.onSuccessContainer
      : color.onSuccess
    : isSoft
      ? color.onHighlightContainer
      : color.onHighlight;

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.badge,
        badgeStyle,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={activeTokens.semantic.icon.md}
        color={contentColor}
      />
      <Text
        allowFontScaling
        maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
        style={[styles.label, { color: contentColor }]}
      >
        {label}
      </Text>
    </Animated.View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, elevation, border } = activeTokens.semantic;
  return StyleSheet.create({
    badge: {
      position: 'absolute',
      top: space.sm,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.full,
      elevation: elevation.floating,
    },
    badgeSuccess: {
      backgroundColor: color.success,
    },
    badgeHighlight: {
      backgroundColor: color.highlight,
    },
    badgeSuccessSoft: {
      backgroundColor: color.successContainer,
      borderColor: color.onSuccessContainer,
      borderWidth: border.thin,
    },
    badgeHighlightSoft: {
      backgroundColor: color.highlightContainer,
      borderColor: color.onHighlightContainer,
      borderWidth: border.thin,
    },
    label: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
    },
  });
};
