import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme } from '@/view/theme';

export type FadeThroughViewProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

// Escala inicial do 'fade through' do Material 3: a tela nova cresce de 92% a 100%.
export const FADE_THROUGH_INITIAL_SCALE = 0.92;

// Transição 'fade through' (M3) entre os destinos da ShortNavigationBar
// (Início, Equipes e Placar, issue #100): o conteúdo aparece crescendo de leve
// em motion.duration.medium, com a curva 'emphasized decelerate' do M3.
// A barra inferior fica fora deste componente e não se mexe.
// Com 'Reduzir movimento' (RNF09) o conteúdo só aparece, sem animação.
export const FadeThroughView = ({
  children,
  style,
  testID,
}: FadeThroughViewProps) => {
  const { motion } = useTheme().semantic;
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.duration.medium,
      easing: Easing.bezier(0.05, 0.7, 0.1, 1),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reduceMotion, progress, motion.duration.medium]);

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [FADE_THROUGH_INITIAL_SCALE, 1],
  });

  return (
    <Animated.View
      testID={testID ?? 'fade-through-view'}
      style={[
        styles.fill,
        style,
        { opacity: progress, transform: [{ scale }] },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
