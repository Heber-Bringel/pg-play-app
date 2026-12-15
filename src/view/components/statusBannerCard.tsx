import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ExpressiveTag, type TagTone } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type StatusBannerTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type StatusBannerCardProps = {
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  tone?: StatusBannerTone;
  badgeLabel?: string;
  badgeTone?: TagTone;
  themeMode?: ThemeMode;
};

export const StatusBannerCard = ({
  title,
  description,
  icon,
  tone = 'neutral',
  badgeLabel,
  badgeTone,
  themeMode,
}: StatusBannerCardProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  const { card, banner } = activeTokens.component;
  const { color } = activeTokens.semantic;

  const toneConfig = {
    neutral: {
      bg: card.bg,
      border: card.border,
      titleColor: color.onSurface,
      descColor: color.onSurfaceMuted,
      iconColor: color.onSurface,
      defaultBadgeTone: 'neutral' as TagTone,
      role: 'summary' as const,
    },
    info: {
      bg: banner.info.bg,
      border: banner.info.border,
      titleColor: banner.info.text,
      descColor: banner.info.text,
      iconColor: banner.info.text,
      defaultBadgeTone: 'action' as TagTone,
      role: 'summary' as const,
    },
    success: {
      bg: banner.success.bg,
      border: banner.success.border,
      titleColor: banner.success.text,
      descColor: banner.success.text,
      iconColor: banner.success.text,
      defaultBadgeTone: 'success' as TagTone,
      role: 'summary' as const,
    },
    warning: {
      bg: banner.warning.bg,
      border: banner.warning.border,
      titleColor: banner.warning.text,
      descColor: banner.warning.text,
      iconColor: banner.warning.text,
      defaultBadgeTone: 'secondary' as TagTone,
      role: 'alert' as const,
    },
    error: {
      bg: banner.error.bg,
      border: banner.error.border,
      titleColor: banner.error.text,
      descColor: banner.error.text,
      iconColor: banner.error.text,
      defaultBadgeTone: 'error' as TagTone,
      role: 'alert' as const,
    },
  }[tone];

  const resolvedBadgeTone = badgeTone ?? toneConfig.defaultBadgeTone;
  const accessibilityLabel = badgeLabel
    ? `${title}. ${badgeLabel}. ${description}`
    : `${title}. ${description}`;

  return (
    <View
      accessible
      accessibilityRole={toneConfig.role}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.banner,
        {
          backgroundColor: toneConfig.bg,
          borderColor: toneConfig.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name={icon}
            size={activeTokens.semantic.icon.md}
            color={toneConfig.iconColor}
          />
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={[styles.title, { color: toneConfig.titleColor }]}
          >
            {title}
          </Text>
        </View>

        {badgeLabel ? (
          <ExpressiveTag
            label={badgeLabel}
            tone={resolvedBadgeTone}
            themeMode={themeMode}
          />
        ) : null}
      </View>

      <Text
        allowFontScaling
        maxFontSizeMultiplier={maxScale}
        style={[styles.description, { color: toneConfig.descColor }]}
      >
        {description}
      </Text>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { font, space, border } = activeTokens.semantic;
  const { banner } = activeTokens.component;

  return StyleSheet.create({
    banner: {
      width: '100%',
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      gap: space.sm,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      flexWrap: 'wrap',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    title: {
      flex: 1,
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    description: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
    },
  });
};
