import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

/** Quantidade de partículas da explosão. */
export const CELEBRATION_PARTICLE_COUNT = 14;
/** Duração da explosão: 1,5 × `motion.duration.long` (900 ms). */
const CELEBRATION_DURATION_FACTOR = 1.5;
/** A letra "salta": começa pequena e cresce com a mola espacial. */
const LETTER_START_SCALE = 0.3;
/** A letra fica maior que o texto `display` para ganhar destaque. */
const LETTER_TEXT_SCALE = 1.8;
const RING_START_SCALE = 0.6;
const RING_END_SCALE = 2.6;
const RING_PEAK_OPACITY = 0.9;
const PARTICLE_START_SCALE = 0.4;
const PARTICLE_PEAK_SCALE = 1.2;
const PARTICLE_END_SCALE = 0.6;
/** Curva *emphasized decelerate* do Material 3. */
const EMPHASIZED_DECELERATE = Easing.bezier(0.05, 0.7, 0.1, 1);

export type CelebrationParticle = {
  dx: number;
  dy: number;
  size: number;
  isDiamond: boolean;
  colorIndex: number;
};

/**
 * Partículas em volta do centro, em ângulos iguais e distâncias variadas
 * (determinístico, sem sorteio, para todos verem a mesma explosão). A queda
 * de `space.md` no eixo vertical dá a sensação de gravidade.
 */
export const buildCelebrationParticles = (
  baseDistance: number,
  spread: number,
  smallSize: number,
  largeSize: number,
  gravity: number
): CelebrationParticle[] =>
  Array.from({ length: CELEBRATION_PARTICLE_COUNT }, (_, index) => {
    const angle = (index / CELEBRATION_PARTICLE_COUNT) * Math.PI * 2;
    const distance = baseDistance + (index % 4) * spread;
    return {
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance + gravity,
      size: index % 2 === 0 ? largeSize : smallSize,
      isDiamond: index % 3 === 0,
      colorIndex: index % 4,
    };
  });

export type AdedonhaLetterCelebrationProps = {
  letter: string;
  reduceMotion?: boolean;
  /** Chamado quando a letra assentou e a explosão terminou. */
  onFinished?: () => void;
  themeMode?: ThemeMode;
};

/**
 * Destaque da letra sorteada na Roleta Expressiva (issue #209): a letra salta
 * no centro (mola `spatial`), uma onda de choque se expande e partículas nas
 * cores do tema explodem em volta, marcando o início da rodada. Decorativo
 * (oculto do leitor de tela); com "Reduzir movimento" não anima.
 */
export const AdedonhaLetterCelebration = memo(
  ({ letter, reduceMotion = false, onFinished, themeMode }: AdedonhaLetterCelebrationProps) => {
    const activeTokens = useTheme(themeMode);
    const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
    const { motion, space, color } = activeTokens.semantic;
    const particleColors = [color.action, color.secondary, color.highlight, color.success];

    const particles = useMemo(
      () =>
        buildCelebrationParticles(
          space['2xl'] * 2,
          space.lg,
          space.sm,
          space.sm + space.xs,
          space.md
        ),
      [space]
    );

    const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
    const letterScale = useRef(
      new Animated.Value(reduceMotion ? 1 : LETTER_START_SCALE)
    ).current;
    const letterJump = useRef(new Animated.Value(0)).current;
    const onFinishedRef = useRef(onFinished);
    onFinishedRef.current = onFinished;

    useEffect(() => {
      if (reduceMotion) {
        progress.setValue(1);
        letterScale.setValue(1);
        letterJump.setValue(0);
        onFinishedRef.current?.();
        return undefined;
      }

      const spatial = {
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      };
      const celebration = Animated.parallel([
        Animated.timing(progress, {
          toValue: 1,
          duration: motion.duration.long * CELEBRATION_DURATION_FACTOR,
          easing: EMPHASIZED_DECELERATE,
          useNativeDriver: true,
        }),
        Animated.spring(letterScale, { toValue: 1, ...spatial }),
        Animated.sequence([
          Animated.timing(letterJump, {
            toValue: -space.lg,
            duration: motion.duration.short,
            easing: EMPHASIZED_DECELERATE,
            useNativeDriver: true,
          }),
          Animated.spring(letterJump, { toValue: 0, ...spatial }),
        ]),
      ]);
      celebration.start(({ finished }) => {
        if (finished) onFinishedRef.current?.();
      });
      return () => celebration.stop();
    }, [letterJump, letterScale, motion, progress, reduceMotion, space.lg]);

    const ringScale = progress.interpolate({
      inputRange: [0, 0.66, 1],
      outputRange: [RING_START_SCALE, RING_END_SCALE, RING_END_SCALE],
    });
    const ringOpacity = progress.interpolate({
      inputRange: [0, 0.05, 0.66, 1],
      outputRange: [0, RING_PEAK_OPACITY, 0, 0],
    });
    const particleOpacity = progress.interpolate({
      inputRange: [0, 0.1, 1],
      outputRange: [0, 1, 0],
    });
    const particleScale = progress.interpolate({
      inputRange: [0, 0.3, 1],
      outputRange: [PARTICLE_START_SCALE, PARTICLE_PEAK_SCALE, PARTICLE_END_SCALE],
    });

    return (
      <View
        testID="adedonha-letter-celebration"
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.layer}
      >
        {!reduceMotion ? (
          <>
            <Animated.View
              testID="adedonha-letter-celebration-ring"
              style={[styles.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]}
            />
            {particles.map((particle, index) => (
              <Animated.View
                key={`particle-${index}`}
                testID="adedonha-letter-celebration-particle"
                style={[
                  styles.particle,
                  particle.isDiamond ? styles.particleDiamond : null,
                  {
                    width: particle.size,
                    height: particle.size,
                    borderRadius: particle.isDiamond ? undefined : particle.size / 2,
                    backgroundColor: particleColors[particle.colorIndex],
                    opacity: particleOpacity,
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
                          outputRange: [0, particle.dy],
                        }),
                      },
                      { scale: particleScale },
                      { rotate: particle.isDiamond ? '45deg' : '0deg' },
                    ],
                  },
                ]}
              />
            ))}
          </>
        ) : null}
        <Animated.View
          testID="adedonha-letter-celebration-letter"
          style={[
            styles.letterTile,
            { transform: [{ translateY: letterJump }, { scale: letterScale }] },
          ]}
        >
          <Text allowFontScaling={false} style={styles.letterText}>
            {letter}
          </Text>
        </Animated.View>
      </View>
    );
  }
);

AdedonhaLetterCelebration.displayName = 'AdedonhaLetterCelebration';

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } = activeTokens.semantic;
  const tileSize = space['3xl'] + space.xl;

  return StyleSheet.create({
    layer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    ring: {
      position: 'absolute',
      width: tileSize,
      height: tileSize,
      borderRadius: tileSize / 2,
      borderWidth: border.focus,
      borderColor: color.action,
    },
    particle: {
      position: 'absolute',
    },
    particleDiamond: {
      borderRadius: radius.sm / 4,
    },
    letterTile: {
      width: tileSize,
      height: tileSize,
      borderRadius: radius.lg,
      backgroundColor: color.action,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: elevation.card,
    },
    letterText: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
      color: color.onAction,
      transform: [{ scale: LETTER_TEXT_SCALE }],
    },
  });
};
