import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import type { PreGameCountdownStep } from '@/model/entities/preGameCountdown';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { useTheme, type AppTokens } from '@/view/theme';

export type TurnCountdownOverlayProps = {
  step: PreGameCountdownStep;
  title: string;
  caption?: string;
  helperText?: string;
  reduceMotion?: boolean;
};

type StepPalette = {
  background: string;
  content: string;
};

const stepLabel = (step: PreGameCountdownStep): string =>
  step === 0 ? 'VAI!' : String(step);

const paletteFor = (
  step: PreGameCountdownStep,
  color: AppTokens['semantic']['color']
): StepPalette => {
  if (step === 3) return { background: color.action, content: color.onAction };
  if (step === 2) return { background: color.secondary, content: color.onSecondary };
  if (step === 1) return { background: color.highlight, content: color.onHighlight };
  return { background: color.success, content: color.onSuccess };
};

// Contagem pré-jogo "3, 2, 1, VAI!" (issue #99) em tela cheia: a tela toda
// assume a cor do passo, com transição suave entre as cores, e o número entra
// com um salto elástico. Com "Reduzir movimento" (RNF09) as cores e os
// números só trocam, sem animação.
export const TurnCountdownOverlay = ({
  step,
  title,
  caption = 'Prepare-se! O jogo vai começar...',
  helperText,
  reduceMotion = false,
}: TurnCountdownOverlayProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { color, motion } = activeTokens.semantic;
  const palette = paletteFor(step, color);

  // A cor anterior fica por baixo enquanto a nova aparece por cima.
  const previousBackgroundRef = useRef<string>(palette.background);
  const previousBackground = previousBackgroundRef.current;
  const colorFade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    previousBackgroundRef.current = palette.background;
    if (reduceMotion) {
      colorFade.setValue(1);
      scale.setValue(1);
      return undefined;
    }
    colorFade.setValue(0);
    scale.setValue(1.3);
    const animation = Animated.parallel([
      Animated.timing(colorFade, {
        toValue: 1,
        duration: motion.duration.medium,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [
    step,
    reduceMotion,
    palette.background,
    colorFade,
    scale,
    motion.duration.medium,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
  ]);

  return (
    <Modal
      testID="turn-countdown-modal"
      visible
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => {
        // A contagem dura 3,6 s e não pode ser pulada pelo botão voltar.
      }}
    >
      <View
        testID="turn-countdown-previous-background"
        style={[styles.layer, { backgroundColor: previousBackground }]}
      />
      <Animated.View
        testID="turn-countdown-background"
        style={[
          styles.layer,
          { backgroundColor: palette.background, opacity: colorFade },
        ]}
      />
      <SafeModalContainer
        variant="fullscreen"
        testID="turn-countdown-safe-container"
        accessibilityViewIsModal={false}
        style={styles.content}
        accessible
        accessibilityLiveRegion="assertive"
        accessibilityLabel={`${title}${/[.!?]$/.test(title) ? '' : '.'} ${
          step === 0 ? 'Vai!' : `Começando em ${step}`
        }`}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[styles.title, { color: palette.content }]}
        >
          {title}
        </Text>
        <Text allowFontScaling style={[styles.caption, { color: palette.content }]}>
          {caption}
        </Text>
        <Animated.View
          style={[
            styles.badge,
            { borderColor: palette.content, transform: [{ scale }] },
          ]}
        >
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={[styles.number, { color: palette.content }]}
          >
            {stepLabel(step)}
          </Text>
        </Animated.View>
        {helperText ? (
          <Text allowFontScaling style={[styles.helper, { color: palette.content }]}>
            {helperText}
          </Text>
        ) : null}
      </SafeModalContainer>
    </Modal>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { font, radius, space, border, layout } = activeTokens.semantic;
  // Círculo com folga para "VAI!" em fonte display.
  const badgeSize = space['2xl'] * 3;
  return StyleSheet.create({
    layer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    content: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.md,
    },
    title: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      textAlign: 'center',
    },
    caption: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      textAlign: 'center',
    },
    badge: {
      width: badgeSize,
      height: badgeSize,
      borderRadius: radius.full,
      borderWidth: border.focus,
      alignItems: 'center',
      justifyContent: 'center',
    },
    number: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
    },
    helper: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      textAlign: 'center',
    },
  });
};
