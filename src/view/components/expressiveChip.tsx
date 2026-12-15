import React, { memo, useMemo } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  AnimatedPressable,
  useExpressivePressMotion,
} from '@/view/components/useExpressivePressMotion';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ChipTone = 'neutral' | 'action' | 'success' | 'secondary' | 'error';

export type ChipSize = 'default' | 'compact';

export type ExpressiveChipProps = {
  label: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  tone?: ChipTone;
  size?: ChipSize;
  selected?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  flexGrow?: boolean;
  singleLine?: boolean;
  role?: 'button' | 'tab';
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  accessibilityLabel?: string;
  onPress: () => void;
};

export const ExpressiveChip = memo(({
  label,
  icon,
  tone = 'neutral',
  size = 'default',
  selected = false,
  disabled = false,
  fullWidth = false,
  flexGrow = false,
  singleLine = false,
  role = 'button',
  reduceMotion,
  themeMode,
  accessibilityLabel,
  onPress,
}: ExpressiveChipProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const pressMotion = useExpressivePressMotion({
    restRadius: activeTokens.component.chip.radius,
    pressedRadius: activeTokens.component.chip.radiusPressed,
    pressedScale: activeTokens.semantic.motion.scale.pressed,
    disabled,
    reduceMotion,
    themeMode,
  });
  const keyboardFocus = useKeyboardFocus();
  const isCompact = size === 'compact';

  const resolveColors = () => {
    if (disabled) {
      return {
        bg: activeTokens.component.chip.bg.disabled,
        border: activeTokens.component.chip.border.disabled,
        text: activeTokens.semantic.color.disabledText,
      };
    }

    if (selected) {
      if (tone === 'success') {
        return {
          bg: activeTokens.semantic.color.success,
          border: activeTokens.component.chip.border.success,
          text: activeTokens.semantic.color.onSuccess,
        };
      }
      if (tone === 'secondary') {
        return {
          bg: activeTokens.semantic.color.secondary,
          border: activeTokens.component.chip.border.secondary,
          text: activeTokens.semantic.color.onSecondary,
        };
      }
      if (tone === 'error') {
        return {
          bg: activeTokens.semantic.color.error,
          border: activeTokens.component.chip.border.error,
          text: activeTokens.semantic.color.onError,
        };
      }
      return {
        bg: activeTokens.component.chip.bg.selected,
        border: activeTokens.component.chip.border.selected,
        text: activeTokens.semantic.color.onActionContainer,
      };
    }

    if (tone === 'action') {
      return {
        bg: activeTokens.component.chip.bg.selected,
        border: activeTokens.component.chip.border.selected,
        text: activeTokens.semantic.color.onActionContainer,
      };
    }

    return {
      bg: pressMotion.pressed
        ? activeTokens.component.chip.bg.pressed
        : activeTokens.component.chip.bg.default,
      border: activeTokens.component.chip.border.default,
      text: activeTokens.semantic.color.onSurface,
    };
  };

  const palette = resolveColors();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );

  return (
    <Animated.View
      style={[
        fullWidth && styles.fullWidth,
        flexGrow && styles.flexGrow,
        { transform: [{ scale: pressMotion.scale }] },
      ]}
    >
      <AnimatedPressable
        onPress={onPress}
        disabled={disabled}
        hitSlop={isCompact ? activeTokens.component.chip.compact.hitSlop : undefined}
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
        accessibilityRole={role}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled, selected }}
        style={[
          styles.base,
          isCompact && styles.compact,
          fullWidth && styles.fullWidth,
          flexGrow && styles.flexGrowPadding,
          {
            backgroundColor: palette.bg,
            borderColor: palette.border,
            borderWidth: activeTokens.semantic.border.thin,
            borderRadius: pressMotion.borderRadius,
          },
          focusRingStyle,
        ]}
      >
        {icon && (
          <MaterialCommunityIcons
            name={icon}
            size={activeTokens.semantic.icon.sm}
            color={palette.text}
          />
        )}
        <Text
          allowFontScaling
          numberOfLines={isCompact || singleLine ? 1 : undefined}
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[styles.label, { color: palette.text }]}
        >
          {label}
        </Text>
      </AnimatedPressable>
    </Animated.View>
  );
});

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    base: {
      maxWidth: '100%',
      minHeight: activeTokens.component.chip.minHeight,
      minWidth: activeTokens.component.chip.minWidth,
      paddingHorizontal: activeTokens.semantic.space.md,
      paddingVertical: activeTokens.semantic.space.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: activeTokens.semantic.space.xs,
    },
    compact: {
      minHeight: activeTokens.component.chip.compact.minHeight,
      minWidth: activeTokens.component.chip.compact.minWidth,
      paddingHorizontal: activeTokens.component.chip.compact.paddingHorizontal,
      paddingVertical: activeTokens.component.chip.compact.paddingVertical,
    },
    fullWidth: {
      width: '100%',
    },
    flexGrow: {
      flex: 1,
    },
    flexGrowPadding: {
      paddingHorizontal: activeTokens.semantic.space.xs,
    },
    label: {
      flexShrink: 1,
      fontFamily: activeTokens.semantic.font.tag.family,
      fontSize: activeTokens.semantic.font.tag.size,
      lineHeight: activeTokens.semantic.font.tag.lineHeight,
      fontWeight: activeTokens.semantic.font.tag.weight,
    },
  });
