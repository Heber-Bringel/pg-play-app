import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ErrorStateCardProps = {
  title: string;
  description: string;
  kind?: ErrorVisualKind;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryActionLabel?: string;
  secondaryActionIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onSecondaryAction?: () => void;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  testID?: string;
};

export const ErrorStateCard = ({
  title,
  description,
  kind = 'generic',
  icon,
  retryLabel = 'Tentar novamente',
  onRetry,
  secondaryActionLabel,
  secondaryActionIcon = 'arrow-left',
  onSecondaryAction,
  reduceMotion: reduceMotionProp,
  themeMode,
  testID,
}: ErrorStateCardProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const systemReduceMotion = useReduceMotion();
  const reduceMotion = reduceMotionProp ?? systemReduceMotion;
  const { motion, typography, space, icon: iconTokens } = activeTokens.semantic;
  const { banner } = activeTokens.component;
  const maxScale = typography.maxScale;

  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return undefined;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.duration.short,
      easing: Easing.bezier(0.05, 0.7, 0.1, 1),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [title, description, reduceMotion, progress, motion.duration.short]);

  const resolvedIcon: keyof typeof MaterialCommunityIcons.glyphMap =
    icon ?? (kind === 'connection' ? 'wifi-off' : 'alert-circle');

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-space.sm, 0],
  });

  const hasActions =
    Boolean(onRetry) || Boolean(onSecondaryAction && secondaryActionLabel);

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.card,
        {
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityLabel={`${title}. ${description}`}
        style={styles.content}
      >
        <View
          style={styles.iconCircle}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons
            name={resolvedIcon}
            size={iconTokens.lg}
            color={banner.error.text}
          />
        </View>

        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </Text>

        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          style={styles.description}
        >
          {description}
        </Text>
      </View>

      {hasActions ? (
        <View style={styles.actionsStack}>
          {onRetry ? (
            <ExpressiveButton
              label={retryLabel}
              icon="refresh"
              variant="primary"
              reduceMotion={reduceMotion}
              themeMode={themeMode}
              onPress={onRetry}
            />
          ) : null}

          {onSecondaryAction && secondaryActionLabel ? (
            <ExpressiveButton
              label={secondaryActionLabel}
              icon={secondaryActionIcon}
              variant="outlined"
              reduceMotion={reduceMotion}
              themeMode={themeMode}
              onPress={onSecondaryAction}
            />
          ) : null}
        </View>
      ) : null}
    </Animated.View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { border, color, elevation, font, radius, space } =
    activeTokens.semantic;
  const { banner, card } = activeTokens.component;

  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: card.bg,
      borderColor: banner.error.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.md,
      alignItems: 'center',
      elevation: elevation.card,
    },
    content: {
      width: '100%',
      alignItems: 'center',
      gap: space.sm,
    },
    iconCircle: {
      width: space.container,
      height: space.container,
      borderRadius: radius.full,
      backgroundColor: banner.error.bg,
      borderColor: banner.error.border,
      borderWidth: border.thin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    description: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    actionsStack: {
      width: '100%',
      gap: space.sm,
    },
  });
};
