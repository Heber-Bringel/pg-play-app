import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens } from '@/view/theme';

export type FadeThroughViewProps = {
  children?: React.ReactNode;
  // false enquanto a ViewModel carrega: a área fica vazia e a animação espera.
  ready?: boolean;
  // Mostrado só se o carregamento passar de motion.duration.medium (issue #114).
  fallback?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

// Escala inicial do 'fade through' do Material 3: a tela nova cresce de 92% a 100%.
export const FADE_THROUGH_INITIAL_SCALE = 0.92;

// Transição 'fade through' (M3) entre os destinos da ShortNavigationBar
// (Início, Equipes e Placar, issue #100): o conteúdo aparece crescendo de leve
// em motion.duration.medium, com a curva 'emphasized decelerate' do M3.
// A barra inferior fica fora deste componente e não se mexe.
// Com `ready = false` a área fica vazia (cor de fundo da tela) e a animação só
// começa quando os dados chegam, sem piscar o estado de carregamento (#114).
// Com 'Reduzir movimento' (RNF09) o conteúdo só aparece, sem animação.
export const FadeThroughView = ({
  children,
  ready = true,
  fallback,
  style,
  testID,
}: FadeThroughViewProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { motion } = activeTokens.semantic;
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [showFallback, setShowFallback] = useState<boolean>(false);

  useEffect(() => {
    if (ready) {
      setShowFallback(false);
      return undefined;
    }
    progress.setValue(0);
    const timer = setTimeout(() => setShowFallback(true), motion.duration.medium);
    return () => clearTimeout(timer);
  }, [ready, progress, motion.duration.medium]);

  useEffect(() => {
    if (!ready) {
      return undefined;
    }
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
  }, [ready, reduceMotion, progress, motion.duration.medium]);

  const baseTestID = testID ?? 'fade-through-view';

  if (!ready) {
    return (
      <View testID={`${baseTestID}-pending`} style={[styles.fill, style]}>
        <PlayfulBackground />
        {showFallback ? fallback : null}
      </View>
    );
  }

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [FADE_THROUGH_INITIAL_SCALE, 1],
  });

  return (
    <Animated.View
      testID={baseTestID}
      style={[
        styles.fill,
        style,
        { opacity: progress, transform: [{ scale }] },
      ]}
    >
      <PlayfulBackground />
      {children}
    </Animated.View>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    fill: {
      flex: 1,
      backgroundColor: activeTokens.semantic.color.surface,
      overflow: 'hidden',
    },
  });
