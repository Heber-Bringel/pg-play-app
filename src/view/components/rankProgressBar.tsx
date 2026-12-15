import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type RankProgressBarProps = {
  position: number;
  score: number;
  /** Pontos do 1º lugar; com `0`, a barra fica vazia. */
  maxScore: number;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
};

/** Proporção dos pontos em relação ao 1º, limitada a 0–1. */
export const getRankProgressRatio = (score: number, maxScore: number): number => {
  if (maxScore <= 0) return 0;
  return Math.min(Math.max(score / maxScore, 0), 1);
};

const getFillColor = (activeTokens: AppTokens, position: number): string => {
  const { rankBar } = activeTokens.component;
  if (position === 1) return rankBar.firstFill;
  if (position === 2) return rankBar.secondFill;
  if (position === 3) return rankBar.thirdFill;
  return rankBar.otherFill;
};

/**
 * Barra fina que mostra quanto cada posição está atrás do 1º lugar. Cresce
 * com mola `spring.effects`; com "Reduzir movimento", aparece no valor final.
 * É decorativa: os pontos já estão no rótulo acessível da linha.
 */
export const RankProgressBar = memo(
  ({ position, score, maxScore, reduceMotion, themeMode }: RankProgressBarProps) => {
    const activeTokens = useTheme(themeMode);
    const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
    const { motion } = activeTokens.semantic;
    const systemReduceMotion = useReduceMotion();
    const shouldReduceMotion = reduceMotion ?? systemReduceMotion;
    const ratio = getRankProgressRatio(score, maxScore);

    const progress = useRef(new Animated.Value(shouldReduceMotion ? ratio : 0)).current;

    useEffect(() => {
      if (shouldReduceMotion) {
        progress.setValue(ratio);
        return undefined;
      }
      const grow = Animated.spring(progress, {
        toValue: ratio,
        damping: motion.spring.effects.damping,
        stiffness: motion.spring.effects.stiffness,
        useNativeDriver: false,
      });
      grow.start();
      return () => grow.stop();
    }, [
      motion.spring.effects.damping,
      motion.spring.effects.stiffness,
      progress,
      ratio,
      shouldReduceMotion,
    ]);

    const width = shouldReduceMotion
      ? `${Math.round(ratio * 100)}%`
      : progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0%', '100%'],
          extrapolate: 'clamp',
        });

    return (
      <View
        testID="rank-progress-bar"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.track}
      >
        <Animated.View
          testID="rank-progress-bar-fill"
          style={[
            styles.fill,
            { width, backgroundColor: getFillColor(activeTokens, position) },
          ]}
        />
      </View>
    );
  }
);

RankProgressBar.displayName = 'RankProgressBar';

const createStyles = (activeTokens: AppTokens) => {
  const { rankBar } = activeTokens.component;
  return StyleSheet.create({
    track: {
      width: '100%',
      height: rankBar.height,
      borderRadius: rankBar.radius,
      backgroundColor: rankBar.track,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: rankBar.radius,
    },
  });
};
