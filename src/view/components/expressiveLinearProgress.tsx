import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

/** O trecho ativo ocupa 40% da trilha, como no indicador linear do M3. */
const ACTIVE_SEGMENT_RATIO = 0.4;
/** Uma passada completa: 2 × `motion.duration.long` (1,2 s). */
const SWEEP_DURATION_FACTOR = 2;
/** A trilha usa a cor do indicador com baixa opacidade. */
const TRACK_OPACITY = 0.2;

export type ExpressiveLinearProgressProps = {
  color: string;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  accessibilityLabel?: string;
};

/**
 * Indicador de progresso linear **indeterminado** (Material 3): trilha fina
 * com um trecho que corre de um lado ao outro, mostrando que o app continua
 * tentando. Com "Reduzir movimento", o trecho fica parado.
 */
export const ExpressiveLinearProgress = memo(
  ({ color, reduceMotion, themeMode, accessibilityLabel = 'Aguardando' }: ExpressiveLinearProgressProps) => {
    const activeTokens = useTheme(themeMode);
    const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
    const { motion } = activeTokens.semantic;
    const systemReduceMotion = useReduceMotion();
    const shouldReduceMotion = reduceMotion ?? systemReduceMotion;

    const [trackWidth, setTrackWidth] = useState<number>(0);
    const segmentWidth = trackWidth * ACTIVE_SEGMENT_RATIO;
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (shouldReduceMotion || trackWidth <= 0) {
        progress.setValue(0);
        return undefined;
      }
      const sweep = Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: motion.duration.long * SWEEP_DURATION_FACTOR,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        })
      );
      sweep.start();
      return () => sweep.stop();
    }, [motion.duration.long, progress, shouldReduceMotion, trackWidth]);

    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [-segmentWidth, trackWidth],
    });

    const handleLayout = (event: LayoutChangeEvent) => {
      const measured = Math.round(event.nativeEvent.layout.width);
      if (measured !== trackWidth) setTrackWidth(measured);
    };

    return (
      <View
        testID="expressive-linear-progress"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: true }}
        onLayout={handleLayout}
        style={styles.track}
      >
        <View style={[styles.trackFill, { backgroundColor: color }]} />
        <Animated.View
          style={[
            styles.segment,
            {
              width: shouldReduceMotion ? '40%' : segmentWidth,
              backgroundColor: color,
              transform: shouldReduceMotion ? [] : [{ translateX }],
            },
          ]}
        />
      </View>
    );
  }
);

ExpressiveLinearProgress.displayName = 'ExpressiveLinearProgress';

const createStyles = (activeTokens: AppTokens) => {
  const { space, radius } = activeTokens.semantic;
  return StyleSheet.create({
    track: {
      height: space.xs,
      borderRadius: radius.full,
      overflow: 'hidden',
      width: '100%',
    },
    trackFill: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      opacity: TRACK_OPACITY,
    },
    segment: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      borderRadius: radius.full,
    },
  });
};
