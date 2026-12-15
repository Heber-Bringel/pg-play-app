import React, { memo, useMemo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ExpressiveLoadingIndicator } from '@/view/components/expressiveLoadingIndicator';
import {
  AnimatedPressable,
  useExpressivePressMotion,
} from '@/view/components/useExpressivePressMotion';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ButtonVariant =
  | 'primary'
  | 'primaryJumbo'
  | 'successJumbo'
  | 'tonalJumbo'
  | 'secondary'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'icon';

export type ButtonTone = 'default' | 'danger';

export type ButtonSize = 'default' | 'compact';

export type ExpressiveButtonProps = {
  label?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  variant?: ButtonVariant;
  tone?: ButtonTone;
  size?: ButtonSize;
  disabled?: boolean;
  /**
   * Espera do servidor (issue #185): troca o ícone pelo
   * `ExpressiveLoadingIndicator`, bloqueia o toque e marca `busy`.
   */
  loading?: boolean;
  accessibilityExpanded?: boolean;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  accessibilityLabel?: string;
  onPress: () => void;
};

export const ExpressiveButton = memo(({
  label = '',
  icon,
  variant = 'primary',
  tone = 'default',
  size = 'default',
  disabled: disabledProp = false,
  loading = false,
  accessibilityExpanded,
  reduceMotion,
  themeMode,
  accessibilityLabel,
  onPress,
}: ExpressiveButtonProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  // Carregando também bloqueia o toque e usa as cores de desabilitado.
  const disabled = disabledProp || loading;
  const pressMotion = useExpressivePressMotion({
    restRadius: activeTokens.component.button.radius,
    pressedRadius: activeTokens.component.button.radiusPressed,
    pressedScale: activeTokens.semantic.motion.scale.pressed,
    disabled,
    reduceMotion,
    themeMode,
  });
  const keyboardFocus = useKeyboardFocus();

  const isJumbo =
    variant === 'primaryJumbo' ||
    variant === 'successJumbo' ||
    variant === 'tonalJumbo';
  const isIconOnly =
    variant === 'icon' || (variant === 'outlined' && label.length === 0 && Boolean(icon));
  const isTextOnly = variant === 'text';
  const isCompact = size === 'compact' && !isJumbo && !isIconOnly;

  const getBackgroundColor = () => {
    if (disabled) {
      if (isTextOnly || variant === 'icon') {
        return activeTokens.semantic.color.transparent;
      }
      return activeTokens.component.button.bgDisabled;
    }
    if (variant === 'icon') {
      if (pressMotion.pressed) {
        return tone === 'danger'
          ? activeTokens.semantic.color.errorContainer
          : activeTokens.semantic.color.surfaceVariant;
      }
      return activeTokens.semantic.color.transparent;
    }
    if (isTextOnly) {
      return pressMotion.pressed
        ? activeTokens.semantic.color.surfaceVariant
        : activeTokens.semantic.color.transparent;
    }
    if (variant === 'successJumbo') return activeTokens.semantic.color.success;
    if (variant === 'secondary') return activeTokens.semantic.color.secondary;
    if (variant === 'tonal' || variant === 'tonalJumbo') {
      return activeTokens.semantic.color.actionContainer;
    }
    if (variant === 'outlined') return activeTokens.semantic.color.surfaceContainer;
    return pressMotion.pressed
      ? activeTokens.component.button.bgPressed
      : activeTokens.component.button.bg;
  };

  const getTextColor = () => {
    if (disabled) return activeTokens.component.button.labelDisabled;
    if (variant === 'icon') {
      return tone === 'danger'
        ? activeTokens.semantic.color.error
        : activeTokens.semantic.color.onSurface;
    }
    if (isTextOnly) {
      return tone === 'danger'
        ? activeTokens.semantic.color.error
        : activeTokens.semantic.color.action;
    }
    if (variant === 'successJumbo') return activeTokens.semantic.color.onSuccess;
    if (variant === 'secondary') return activeTokens.semantic.color.onSecondary;
    if (variant === 'tonal' || variant === 'tonalJumbo') {
      return activeTokens.semantic.color.onActionContainer;
    }
    if (variant === 'outlined') return activeTokens.semantic.color.onSurface;
    return activeTokens.component.button.label;
  };

  const contentColor = getTextColor();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );

  return (
    <Animated.View style={{ transform: [{ scale: pressMotion.scale }] }}>
      <AnimatedPressable
        onPress={onPress}
        disabled={disabled}
        hitSlop={isCompact ? activeTokens.component.button.compact.hitSlop : undefined}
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
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{
          disabled,
          ...(loading ? { busy: true } : {}),
          ...(accessibilityExpanded !== undefined
            ? { expanded: accessibilityExpanded }
            : {}),
        }}
        style={[
          styles.base,
          {
            minHeight: isJumbo
              ? activeTokens.component.button.jumbo.height
              : isCompact
                ? activeTokens.component.button.compact.minHeight
                : activeTokens.component.button.minHeight,
            minWidth: isIconOnly
              ? activeTokens.component.button.iconSize
              : undefined,
            width: isIconOnly
              ? activeTokens.component.button.iconSize
              : undefined,
            height: isIconOnly
              ? activeTokens.component.button.iconSize
              : undefined,
            paddingHorizontal: isIconOnly
              ? 0
              : isJumbo
                ? activeTokens.semantic.space.xl
                : isCompact
                  ? activeTokens.component.button.compact.paddingHorizontal
                  : isTextOnly
                    ? activeTokens.semantic.space.md
                    : activeTokens.semantic.space.lg,
            backgroundColor: getBackgroundColor(),
            borderRadius: pressMotion.borderRadius,
            borderWidth: activeTokens.semantic.border.thin,
            borderColor:
              variant === 'outlined'
                ? activeTokens.component.button.border.outlined
                : activeTokens.semantic.color.transparent,
            elevation:
              disabled || variant === 'outlined' || isTextOnly || isIconOnly
                ? activeTokens.semantic.elevation.none
                : activeTokens.semantic.elevation.card,
          },
          focusRingStyle,
        ]}
      >
        <View style={[styles.content, isCompact && styles.contentCompact]}>
          {loading ? (
            <ExpressiveLoadingIndicator
              size={isCompact ? activeTokens.semantic.icon.sm : activeTokens.semantic.icon.md}
              color={contentColor}
              reduceMotion={reduceMotion}
              themeMode={themeMode}
            />
          ) : (
            icon && (
              <MaterialCommunityIcons
                name={icon}
                size={isCompact ? activeTokens.semantic.icon.sm : activeTokens.semantic.icon.md}
                color={contentColor}
              />
            )
          )}
          {!isIconOnly && label.length > 0 && (
            <Text
              allowFontScaling
              numberOfLines={isCompact ? 1 : undefined}
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={[
                styles.label,
                isCompact && styles.labelCompact,
                { color: contentColor },
              ]}
            >
              {label}
            </Text>
          )}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
});

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    base: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: activeTokens.semantic.space.sm,
    },
    contentCompact: {
      gap: activeTokens.semantic.space.xs,
    },
    label: {
      fontFamily: activeTokens.semantic.font.label.family,
      fontSize: activeTokens.semantic.font.label.size,
      fontWeight: activeTokens.semantic.font.label.weight,
      lineHeight: activeTokens.semantic.font.label.lineHeight,
    },
    labelCompact: {
      fontFamily: activeTokens.semantic.font.tag.family,
      fontSize: activeTokens.semantic.font.tag.size,
      fontWeight: activeTokens.semantic.font.tag.weight,
      lineHeight: activeTokens.semantic.font.tag.lineHeight,
    },
  });
