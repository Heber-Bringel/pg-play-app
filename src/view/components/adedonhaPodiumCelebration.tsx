import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

const CONFETTI_COUNT = 16;
const CONFETTI_DURATION_FACTOR = 2;
const EMPHASIZED_DECELERATE = Easing.bezier(0.05, 0.7, 0.1, 1);

type ConfettiSpec = {
  dx: number;
  dy: number;
  size: number;
  isDiamond: boolean;
  colorIndex: number;
};

const buildConfettiSpecs = (
  spreadX: number,
  stepX: number,
  dropY: number,
  smallSize: number,
  largeSize: number
): ConfettiSpec[] =>
  Array.from({ length: CONFETTI_COUNT }, (_, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const lane = Math.floor(index / 2);
    return {
      dx: side * (spreadX + lane * stepX),
      dy: dropY + (index % 4) * stepX,
      size: index % 3 === 0 ? largeSize : smallSize,
      isDiamond: index % 2 === 1,
      colorIndex: index % 4,
    };
  });

export type AdedonhaPodiumCelebrationProps = {
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
};

/**
 * Confete determinístico de celebração do pódio final da Adedonha (#223).
 * Decorativo (`pointerEvents="none"` e oculto do leitor de tela); não renderiza
 * partículas quando `reduceMotion` está ativo.
 */
export const AdedonhaPodiumCelebration = memo(
  ({ reduceMotion = false, themeMode }: AdedonhaPodiumCelebrationProps) => {
    const activeTokens = useTheme(themeMode);
    const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
    const { color, motion, space } = activeTokens.semantic;
    const palette = [
      color.action,
      color.secondary,
      color.highlight,
      color.success,
    ];

    const particles = useMemo(
      () =>
        buildConfettiSpecs(
          space.md,
          space.md + space.xs,
          space['3xl'] + space.xl,
          space.sm,
          space.sm + space.xs
        ),
      [space]
    );

    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (reduceMotion) {
        progress.setValue(1);
        return undefined;
      }

      progress.setValue(0);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration: motion.duration.long * CONFETTI_DURATION_FACTOR,
        easing: EMPHASIZED_DECELERATE,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }, [motion.duration.long, progress, reduceMotion]);

    if (reduceMotion) {
      return null;
    }

    const opacity = progress.interpolate({
      inputRange: [0, 0.15, 0.8, 1],
      outputRange: [0, 1, 0.9, 0],
    });
    const scale = progress.interpolate({
      inputRange: [0, 0.25, 1],
      outputRange: [motion.scale.pressed, 1.15, motion.scale.rest],
    });

    return (
      <View
        testID="adedonha-podium-celebration"
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.layer}
      >
        {particles.map((particle, index) => (
          <Animated.View
            key={`confetti-${index}`}
            testID="adedonha-podium-confetti-particle"
            style={[
              styles.particle,
              particle.isDiamond ? styles.particleDiamond : null,
              {
                width: particle.size,
                height: particle.size,
                borderRadius: particle.isDiamond
                  ? undefined
                  : particle.size / 2,
                backgroundColor: palette[particle.colorIndex],
                opacity,
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, particle.dx],
                    }),
                  },
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-space.md, particle.dy],
                    }),
                  },
                  { scale },
                ],
              },
            ]}
          />
        ))}
      </View>
    );
  }
);

const createStyles = (activeTokens: AppTokens) => {
  const { space } = activeTokens.semantic;
  return StyleSheet.create({
    layer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: space['3xl'] + space.xl,
      alignItems: 'center',
      justifyContent: 'flex-start',
      overflow: 'visible',
    },
    particle: {
      position: 'absolute',
      top: space.sm,
    },
    particleDiamond: {
      transform: [{ rotate: '45deg' }],
    },
  });
};
