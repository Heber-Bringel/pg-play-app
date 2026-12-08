import React, { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ServerWaitBannerProps = {
  isSlow?: boolean;
  slowMessage?: string;
  error: string | null;
  onCancel?: () => void;
  onRetry?: () => void;
  themeMode?: ThemeMode;
  /** Força o "Reduzir movimento" (testes); por padrão segue o sistema. */
  reduceMotion?: boolean;
};

type BannerEntranceProps = {
  children: ReactNode;
  themeMode?: ThemeMode;
  reduceMotion: boolean;
};

/**
 * Entrada com mola M3 Expressive: escala e deslocamento usam a mola
 * `spatial` (com leve "quique") e a opacidade usa a mola `effects` (sem
 * overshoot). Com "Reduzir movimento" ativo, o banner aparece já no lugar.
 */
const BannerEntrance = ({ children, themeMode, reduceMotion }: BannerEntranceProps) => {
  const activeTokens = useTheme(themeMode);
  const { motion, space } = activeTokens.semantic;
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const scale = useRef(
    new Animated.Value(reduceMotion ? motion.scale.rest : motion.scale.pressed)
  ).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : -space.sm)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      scale.setValue(motion.scale.rest);
      translateY.setValue(0);
      return undefined;
    }

    const entrance = Animated.parallel([
      Animated.spring(scale, {
        toValue: motion.scale.rest,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
      Animated.spring(opacity, {
        toValue: 1,
        damping: motion.spring.effects.damping,
        stiffness: motion.spring.effects.stiffness,
        useNativeDriver: true,
      }),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [motion, opacity, reduceMotion, scale, translateY]);

  return (
    <Animated.View
      testID="server-wait-banner-motion"
      style={[
        styles.container,
        { opacity, transform: [{ translateY }, { scale }] },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/**
 * Feedback de espera do servidor (issue #185): compõe o `StatusBannerCard`
 * do Design System (tons `warning` e `error`) com a ação de Cancelar ou
 * Tentar novamente logo abaixo, para que o botão seja focável à parte.
 * Cada troca de estado (lento → erro, nova mensagem) entra com mola.
 */
export const ServerWaitBanner = ({
  isSlow = false,
  slowMessage = 'O servidor está demorando mais que o normal...',
  error,
  onCancel,
  onRetry,
  themeMode,
  reduceMotion,
}: ServerWaitBannerProps) => {
  const systemReduceMotion = useReduceMotion();
  const shouldReduceMotion = reduceMotion ?? systemReduceMotion;

  if (!isSlow && !error) {
    return null;
  }

  if (isSlow) {
    return (
      <BannerEntrance
        key={`slow:${slowMessage}`}
        themeMode={themeMode}
        reduceMotion={shouldReduceMotion}
      >
        <StatusBannerCard
          tone="warning"
          icon="clock-alert-outline"
          title="Aguardando o servidor"
          description={slowMessage}
          themeMode={themeMode}
        />
        {onCancel ? (
          <ExpressiveButton
            label="Cancelar"
            variant="outlined"
            size="compact"
            icon="close"
            themeMode={themeMode}
            onPress={onCancel}
          />
        ) : null}
      </BannerEntrance>
    );
  }

  return (
    <BannerEntrance
      key={`error:${error ?? ''}`}
      themeMode={themeMode}
      reduceMotion={shouldReduceMotion}
    >
      <StatusBannerCard
        tone="error"
        icon="alert-circle-outline"
        title="Não deu certo"
        description={error ?? ''}
        themeMode={themeMode}
      />
      {onRetry ? (
        <ExpressiveButton
          label="Tentar novamente"
          variant="outlined"
          size="compact"
          icon="refresh"
          themeMode={themeMode}
          onPress={onRetry}
        />
      ) : null}
    </BannerEntrance>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { space } = activeTokens.semantic;

  return StyleSheet.create({
    container: {
      gap: space.sm,
    },
  });
};
