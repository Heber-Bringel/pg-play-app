import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type FeedbackBannerTone = 'error' | 'warning' | 'info';

export type FeedbackBannerProps = {
  message: string;
  title?: string;
  tone?: FeedbackBannerTone;
  kind?: ErrorVisualKind;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  primaryActionLabel?: string;
  primaryActionIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionIcon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onSecondaryAction?: () => void;
  onDismiss?: () => void;
  dismissLabel?: string;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  testID?: string;
};

export const FeedbackBanner = ({
  message,
  title,
  tone = 'error',
  kind = 'generic',
  icon,
  primaryActionLabel,
  primaryActionIcon = 'refresh',
  onPrimaryAction,
  secondaryActionLabel,
  secondaryActionIcon,
  onSecondaryAction,
  onDismiss,
  dismissLabel = 'Fechar aviso',
  reduceMotion: reduceMotionProp,
  themeMode,
  testID,
}: FeedbackBannerProps) => {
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
  }, [message, reduceMotion, progress, motion.duration.short]);

  const tonePalette =
    tone === 'warning'
      ? banner.warning
      : tone === 'info'
        ? banner.info
        : banner.error;
  const resolvedIcon: keyof typeof MaterialCommunityIcons.glyphMap =
    icon ??
    (kind === 'connection'
      ? 'wifi-off'
      : tone === 'warning'
        ? 'alert-outline'
        : tone === 'info'
          ? 'information-outline'
          : 'alert-circle');

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-space.sm, 0],
  });

  const hasActions =
    Boolean(onPrimaryAction && primaryActionLabel) ||
    Boolean(onSecondaryAction && secondaryActionLabel);

  return (
    <Animated.View
      testID={testID}
      accessibilityRole={tone === 'info' ? 'summary' : 'alert'}
      accessibilityLiveRegion={tone === 'info' ? 'polite' : 'assertive'}
      style={[
        styles.container,
        {
          backgroundColor: tonePalette.bg,
          borderColor: tonePalette.border,
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View
          style={styles.iconWrap}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons
            name={resolvedIcon}
            size={iconTokens.md}
            color={tonePalette.text}
          />
        </View>

        <View style={styles.textBlock}>
          {title ? (
            <Text
              allowFontScaling
              maxFontSizeMultiplier={maxScale}
              accessibilityRole="header"
              style={[styles.title, { color: tonePalette.text }]}
            >
              {title}
            </Text>
          ) : null}

          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={[styles.message, { color: tonePalette.text }]}
          >
            {message}
          </Text>
        </View>

        {onDismiss ? (
          <ExpressiveButton
            variant="icon"
            icon="close"
            tone={tone === 'error' ? 'danger' : 'default'}
            accessibilityLabel={dismissLabel}
            reduceMotion={reduceMotion}
            themeMode={themeMode}
            onPress={onDismiss}
          />
        ) : null}
      </View>

      {hasActions ? (
        <View style={styles.actionsRow}>
          {onPrimaryAction && primaryActionLabel ? (
            <ExpressiveButton
              label={primaryActionLabel}
              icon={primaryActionIcon}
              variant="outlined"
              reduceMotion={reduceMotion}
              themeMode={themeMode}
              onPress={onPrimaryAction}
            />
          ) : null}

          {onSecondaryAction && secondaryActionLabel ? (
            <ExpressiveButton
              label={secondaryActionLabel}
              icon={secondaryActionIcon}
              variant="text"
              tone={tone === 'error' ? 'danger' : 'default'}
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
  const { border, font, space } = activeTokens.semantic;
  const { banner } = activeTokens.component;

  return StyleSheet.create({
    container: {
      width: '100%',
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      gap: space.sm,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: space.sm,
    },
    iconWrap: {
      paddingTop: space.xs,
    },
    textBlock: {
      flex: 1,
      gap: space.xs,
      justifyContent: 'center',
    },
    title: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
    message: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
    },
    actionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
