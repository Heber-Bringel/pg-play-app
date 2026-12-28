import React, { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveLinearProgress } from '@/view/components/expressiveLinearProgress';
import { ExpressiveLoadingIndicator } from '@/view/components/expressiveLoadingIndicator';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ServerWaitBannerVariant = 'card' | 'compact';

export type ServerWaitBannerProps = {
  isSlow?: boolean;
  /** Texto do estado lento (no `compact`, a frase única da pílula). */
  slowMessage?: string;
  error: string | null;
  /**
   * `card` (padrão): aviso completo. `compact`: pílula de uma linha para a
   * arena, onde a jogada não pode ser cancelada e o aviso não deve roubar
   * atenção dos campos.
   */
  variant?: ServerWaitBannerVariant;
  /** Ação opcional de cancelar a espera (apenas no card de lentidão). */
  onCancel?: () => void;
  cancelLabel?: string;
  themeMode?: ThemeMode;
  /** Força o "Reduzir movimento" (testes); por padrão segue o sistema. */
  reduceMotion?: boolean;
};

const SLOW_TITLE = 'Conexão lenta...';
const DEFAULT_SLOW_MESSAGE = 'O servidor está demorando mais que o normal para responder.';
const ERROR_TITLE = 'Não deu certo';

type BannerEntranceProps = {
  children: ReactNode;
  themeMode?: ThemeMode;
  reduceMotion: boolean;
};

/**
 * Entrada com mola M3 Expressive, subindo de baixo para cima: posição e escala
 * com a mola `spatial` e opacidade com a mola `effects`. Com "Reduzir
 * movimento", o aviso aparece já no lugar.
 */
const BannerEntrance = ({ children, themeMode, reduceMotion }: BannerEntranceProps) => {
  const activeTokens = useTheme(themeMode);
  const { motion, space } = activeTokens.semantic;

  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const scale = useRef(
    new Animated.Value(reduceMotion ? motion.scale.rest : motion.scale.pressed)
  ).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : space.sm)).current;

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
      style={{ opacity, transform: [{ translateY }, { scale }] }}
    >
      {children}
    </Animated.View>
  );
};

/**
 * Aviso de espera/erro do servidor (issue #185) no estilo M3 Expressive:
 * container tonal sem borda, cantos `radius.xl` e sem botões — para tentar de
 * novo, o jogador toca no próprio botão da ação, logo acima do aviso.
 * - Lento: spinner + "Conexão lenta..." + texto + barra de progresso indeterminada.
 * - Erro: ícone `alert-circle` + "Não deu certo" + mensagem amigável.
 * - Compacto (arena): pílula de uma linha com spinner + mensagem.
 */
export const ServerWaitBanner = ({
  isSlow = false,
  slowMessage,
  error,
  variant = 'card',
  onCancel,
  cancelLabel = 'Cancelar',
  themeMode,
  reduceMotion,
}: ServerWaitBannerProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const systemReduceMotion = useReduceMotion();
  const shouldReduceMotion = reduceMotion ?? systemReduceMotion;
  const { banner } = activeTokens.component;
  const { icon, typography } = activeTokens.semantic;

  if (!isSlow && !error) {
    return null;
  }

  if (isSlow) {
    const message = slowMessage ?? DEFAULT_SLOW_MESSAGE;
    if (variant === 'compact') {
      return (
        <BannerEntrance key={`compact:${message}`} themeMode={themeMode} reduceMotion={shouldReduceMotion}>
          <View
            testID="server-wait-banner-compact"
            style={styles.pill}
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            accessibilityLabel={message}
          >
            <ExpressiveLoadingIndicator
              size={icon.sm}
              color={banner.warning.text}
              reduceMotion={shouldReduceMotion}
              themeMode={themeMode}
            />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={typography.maxScale}
              numberOfLines={1}
              style={[styles.pillText, { color: banner.warning.text }]}
            >
              {message}
            </Text>
          </View>
        </BannerEntrance>
      );
    }

    return (
      <BannerEntrance key={`slow:${message}`} themeMode={themeMode} reduceMotion={shouldReduceMotion}>
        <View
          testID="server-wait-banner-slow"
          style={[styles.card, { backgroundColor: banner.warning.bg }]}
          accessible={!onCancel}
          accessibilityRole={onCancel ? undefined : 'alert'}
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            onCancel ? undefined : `${SLOW_TITLE} ${message}`
          }
        >
          <View style={styles.header}>
            <ExpressiveLoadingIndicator
              size={icon.md}
              color={banner.warning.text}
              reduceMotion={shouldReduceMotion}
              themeMode={themeMode}
            />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={typography.maxScale}
              style={[styles.title, { color: banner.warning.text }]}
            >
              {SLOW_TITLE}
            </Text>
          </View>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={typography.maxScale}
            style={[styles.body, { color: banner.warning.text }]}
          >
            {message}
          </Text>
          <ExpressiveLinearProgress
            color={activeTokens.semantic.color.secondary}
            reduceMotion={shouldReduceMotion}
            themeMode={themeMode}
          />
          {onCancel ? (
            <ExpressiveButton
              label={cancelLabel}
              variant="outlined"
              icon="close"
              size="compact"
              accessibilityLabel={cancelLabel}
              reduceMotion={shouldReduceMotion}
              themeMode={themeMode}
              onPress={onCancel}
            />
          ) : null}
        </View>
      </BannerEntrance>
    );
  }

  return (
    <BannerEntrance key={`error:${error ?? ''}`} themeMode={themeMode} reduceMotion={shouldReduceMotion}>
      <View
        testID="server-wait-banner-error"
        style={[styles.card, { backgroundColor: banner.error.bg }]}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityLabel={`${ERROR_TITLE}. ${error ?? ''}`}
      >
        <View style={styles.header}>
          <MaterialCommunityIcons name="alert-circle" size={icon.md} color={banner.error.text} />
          <Text
            allowFontScaling
            maxFontSizeMultiplier={typography.maxScale}
            style={[styles.title, { color: banner.error.text }]}
          >
            {ERROR_TITLE}
          </Text>
        </View>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={typography.maxScale}
          style={[styles.body, { color: banner.error.text }]}
        >
          {error}
        </Text>
      </View>
    </BannerEntrance>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { space, radius, font } = activeTokens.semantic;
  const { banner } = activeTokens.component;

  return StyleSheet.create({
    card: {
      // Container tonal M3 Expressive: sem borda e com cantos generosos.
      borderRadius: radius.xl,
      padding: space.md,
      gap: space.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    title: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
    body: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
      borderRadius: radius.full,
      backgroundColor: banner.warning.bg,
    },
    pillText: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
  });
};
