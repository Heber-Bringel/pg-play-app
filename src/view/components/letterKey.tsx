import React, { useMemo } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import {
  AnimatedPressable,
  useExpressivePressMotion,
} from '@/view/components/useExpressivePressMotion';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type KeyStatus = 'available' | 'hit' | 'miss';

export type LetterKeyProps = {
  letter: string;
  status?: KeyStatus;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  onPress: (letter: string) => void;
};

export const LetterKey = ({
  letter,
  status = 'available',
  reduceMotion,
  themeMode,
  onPress,
}: LetterKeyProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const keyboardFocus = useKeyboardFocus();
  const isUsed = status !== 'available';
  const restRadius =
    status === 'hit'
      ? activeTokens.semantic.radius.full
      : activeTokens.component.key.radius;
  const pressedRadius = isUsed
    ? restRadius
    : activeTokens.component.key.radiusPressed;
  const pressMotion = useExpressivePressMotion({
    restRadius,
    pressedRadius,
    pressedScale: activeTokens.semantic.motion.scale.pressed,
    disabled: isUsed,
    reduceMotion,
    themeMode,
  });

  const getBackgroundColor = () => {
    if (status === 'hit') return activeTokens.component.key.hit.bg;
    if (status === 'miss') return activeTokens.component.key.miss.bg;
    return activeTokens.semantic.color.surfaceContainer;
  };

  const getTextColor = () => {
    if (status === 'hit') return activeTokens.semantic.color.onSuccess;
    if (status === 'miss') return activeTokens.semantic.color.onErrorContainer;
    return activeTokens.semantic.color.onSurface;
  };

  const statusDescription =
    status === 'hit'
      ? 'correta, já utilizada'
      : status === 'miss'
        ? 'incorreta, já utilizada'
        : 'disponível';

  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );

  return (
    <Animated.View style={{ transform: [{ scale: pressMotion.scale }] }}>
      <AnimatedPressable
        testID={`letter-key-${letter}`}
        onPress={() => onPress(letter)}
        disabled={isUsed}
        onPressIn={() => {
          pressMotion.onPressIn();
          keyboardFocus.onPressIn();
        }}
        onPressOut={() => {
          pressMotion.onPressOut();
          keyboardFocus.onPressOut();
        }}
        onFocus={keyboardFocus.onFocus}
        onBlur={keyboardFocus.onBlur}
        accessibilityRole="button"
        accessibilityLabel={`Letra ${letter}, ${statusDescription}`}
        accessibilityState={{ disabled: isUsed }}
        style={[
          styles.key,
          {
            backgroundColor: getBackgroundColor(),
            borderColor:
              status === 'hit'
                ? activeTokens.component.option.border.success
                : status === 'miss'
                  ? activeTokens.component.option.border.error
                  : activeTokens.component.option.border.default,
            borderRadius: pressMotion.borderRadius,
          },
          focusRingStyle,
        ]}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[
            styles.letter,
            {
              color: getTextColor(),
              textDecorationLine: status === 'miss' ? 'line-through' : 'none',
            },
          ]}
        >
          {letter}
        </Text>
      </AnimatedPressable>
    </Animated.View>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    key: {
      minWidth: activeTokens.component.key.size,
      minHeight: activeTokens.component.key.size,
      borderWidth: activeTokens.semantic.border.thin,
      justifyContent: 'center',
      alignItems: 'center',
    },
    letter: {
      fontFamily: activeTokens.semantic.font.label.family,
      fontSize: activeTokens.semantic.font.label.size,
      fontWeight: activeTokens.semantic.font.label.weight,
      lineHeight: activeTokens.semantic.font.label.lineHeight,
    },
  });
