import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type ThemeMode } from '@/view/theme';

export type ExpressiveLoadingIndicatorProps = {
  /** Lado da área do indicador (mesmo tamanho do ícone que ele substitui). */
  size: number;
  color: string;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  accessibilityLabel?: string;
};

/** Volta completa da forma: 4 × `motion.duration.medium` (1,2 s). */
const ROTATION_TURNS_PER_CYCLE = 4;
/** Escala mínima do "respiro" da forma em cada ciclo de mola. */
const BREATH_SCALE = 0.8;
/** A forma ocupa 75% da área do ícone, como nos ícones do MaterialCommunityIcons. */
const SHAPE_RATIO = 0.75;

/**
 * Indicador de carregamento M3 Expressive (issue #185): uma forma que gira
 * continuamente e se transforma (quadrado arredondado ↔ círculo) enquanto
 * "respira" com a mola `motion.spring.spatial`. Com "Reduzir movimento",
 * a forma fica parada.
 */
export const ExpressiveLoadingIndicator = memo(
  ({
    size,
    color,
    reduceMotion,
    themeMode,
    accessibilityLabel = 'Carregando',
  }: ExpressiveLoadingIndicatorProps) => {
    const activeTokens = useTheme(themeMode);
    const { motion } = activeTokens.semantic;
    const systemReduceMotion = useReduceMotion();
    const shouldReduceMotion = reduceMotion ?? systemReduceMotion;

    const rotation = useRef(new Animated.Value(0)).current;
    const breath = useRef(new Animated.Value(0)).current;
    const morph = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (shouldReduceMotion) {
        rotation.setValue(0);
        breath.setValue(0);
        morph.setValue(0);
        return undefined;
      }

      const springTo = (value: Animated.Value, toValue: number, useNativeDriver: boolean) =>
        Animated.spring(value, {
          toValue,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver,
        });

      const spin = Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: motion.duration.medium * ROTATION_TURNS_PER_CYCLE,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      // Escala (nativa) e forma (raio, não suportado no driver nativo) em valores separados.
      const breathe = Animated.loop(
        Animated.sequence([springTo(breath, 1, true), springTo(breath, 0, true)])
      );
      const morphing = Animated.loop(
        Animated.sequence([springTo(morph, 1, false), springTo(morph, 0, false)])
      );

      spin.start();
      breathe.start();
      morphing.start();
      return () => {
        spin.stop();
        breathe.stop();
        morphing.stop();
      };
    }, [breath, morph, motion, rotation, shouldReduceMotion]);

    const shapeSize = size * SHAPE_RATIO;
    const rotate = rotation.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });
    const scale = breath.interpolate({
      inputRange: [0, 1],
      outputRange: [1, BREATH_SCALE],
    });
    const borderRadius = morph.interpolate({
      inputRange: [0, 1],
      outputRange: [shapeSize * 0.28, shapeSize / 2],
    });

    return (
      <View
        testID="expressive-loading-indicator"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: true }}
        style={[styles.box, { width: size, height: size }]}
      >
        <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
          <Animated.View
            testID="expressive-loading-indicator-shape"
            style={{
              width: shapeSize,
              height: shapeSize,
              borderRadius,
              backgroundColor: color,
            }}
          />
        </Animated.View>
      </View>
    );
  }
);

ExpressiveLoadingIndicator.displayName = 'ExpressiveLoadingIndicator';

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
