import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Path, Svg } from 'react-native-svg';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

/** Pontos usados para desenhar o contorno da forma. */
const SHAPE_STEPS = 96;
/** Atraso máximo de entrada: a partir da 8ª posição, todas entram juntas. */
const MAX_STAGGER_POSITIONS = 7;

export type RankShapeBadgeSize = 'default' | 'compact';

export type RankShapeBadgeProps = {
  position: number;
  size?: RankShapeBadgeSize;
  /** Diâmetro em dp; sobrescreve `size` (ex.: pódios com `podium.badgeSize`). */
  diameter?: number;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
};

/**
 * Contorno da *Shape Library* do M3 Expressive em coordenadas de `size × size`:
 * `r(θ) = R · (1 + amplitude · cos(lobos · θ))`, com o primeiro lobo no topo.
 * Com `lobes = 0` ou `amplitude = 0`, desenha um círculo.
 */
export const getRankShapePath = (
  size: number,
  lobes: number,
  amplitude: number
): string => {
  const center = size / 2;
  const baseRadius = center / (1 + amplitude);
  const points: string[] = [];
  for (let step = 0; step <= SHAPE_STEPS; step += 1) {
    const theta = (step / SHAPE_STEPS) * Math.PI * 2;
    const radius = baseRadius * (1 + amplitude * Math.cos(lobes * theta));
    const x = center + radius * Math.sin(theta);
    const y = center - radius * Math.cos(theta);
    points.push(`${step === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${points.join('')}Z`;
};

const getPositionStyle = (activeTokens: AppTokens, position: number) => {
  const { podium, rankBadge } = activeTokens.component;
  if (position === 1) {
    return { shape: rankBadge.shapes.first, bg: podium.firstBadgeBg, text: podium.firstBadgeText };
  }
  if (position === 2) {
    return { shape: rankBadge.shapes.second, bg: podium.secondBadgeBg, text: podium.secondBadgeText };
  }
  if (position === 3) {
    return { shape: rankBadge.shapes.third, bg: podium.thirdBadgeBg, text: podium.thirdBadgeText };
  }
  return { shape: { lobes: 0, amplitude: 0 }, bg: rankBadge.otherBg, text: rankBadge.otherText };
};

/**
 * Número da posição dentro de uma forma do M3 Expressive: Sunny (1º),
 * Cookie (2º), Clover (3º) e círculo (4º em diante). Entra com escala e giro
 * curtos em mola `spring.spatial`, de cima para baixo; com "Reduzir
 * movimento", aparece parada. A forma é decorativa: o número continua legível.
 */
export const RankShapeBadge = memo(
  ({
    position,
    size = 'default',
    diameter,
    reduceMotion,
    themeMode,
  }: RankShapeBadgeProps) => {
    const activeTokens = useTheme(themeMode);
    const { rankBadge } = activeTokens.component;
    const { motion } = activeTokens.semantic;
    const systemReduceMotion = useReduceMotion();
    const shouldReduceMotion = reduceMotion ?? systemReduceMotion;

    const badgeSize =
      diameter ?? (size === 'compact' ? rankBadge.sizeCompact : rankBadge.size);
    const styles = useMemo(
      () => createStyles(activeTokens, badgeSize),
      [activeTokens, badgeSize]
    );
    const positionStyle = getPositionStyle(activeTokens, position);
    const path = useMemo(
      () =>
        getRankShapePath(
          badgeSize,
          positionStyle.shape.lobes,
          positionStyle.shape.amplitude
        ),
      [badgeSize, positionStyle.shape.lobes, positionStyle.shape.amplitude]
    );

    const progress = useRef(
      new Animated.Value(shouldReduceMotion ? 1 : 0)
    ).current;

    useEffect(() => {
      if (shouldReduceMotion) {
        progress.setValue(1);
        return undefined;
      }
      progress.setValue(0);
      const staggerIndex = Math.min(
        Math.max(position - 1, 0),
        MAX_STAGGER_POSITIONS
      );
      const entry = Animated.spring(progress, {
        toValue: 1,
        delay: staggerIndex * rankBadge.staggerStep,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      });
      entry.start();
      return () => entry.stop();
    }, [
      motion.spring.spatial.damping,
      motion.spring.spatial.stiffness,
      position,
      progress,
      rankBadge.staggerStep,
      shouldReduceMotion,
    ]);

    const scale = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [rankBadge.entryScale, 1],
    });
    const rotate = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [`${rankBadge.entryRotationDeg}deg`, '0deg'],
    });

    return (
      <Animated.View
        testID={`rank-shape-badge-${position}`}
        style={[styles.container, { transform: [{ scale }] }]}
      >
        <Animated.View
          testID={`rank-shape-badge-${position}-shape`}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.shape, { transform: [{ rotate }] }]}
        >
          <Svg width={badgeSize} height={badgeSize}>
            <Path d={path} fill={positionStyle.bg} />
          </Svg>
        </Animated.View>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[styles.label, { color: positionStyle.text }]}
        >
          {`${position}º`}
        </Text>
      </Animated.View>
    );
  }
);

RankShapeBadge.displayName = 'RankShapeBadge';

const createStyles = (activeTokens: AppTokens, badgeSize: number) => {
  const { font } = activeTokens.semantic;
  return StyleSheet.create({
    container: {
      width: badgeSize,
      height: badgeSize,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    shape: {
      ...StyleSheet.absoluteFill,
    },
    label: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
  });
};
