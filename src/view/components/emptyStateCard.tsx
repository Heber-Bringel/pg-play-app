import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ExpressiveTag, type TagTone } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type EmptyStateTone = 'neutral' | 'action' | 'warning';

export type EmptyStateCardProps = {
  title: string;
  description: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  badgeLabel?: string;
  badgeTone?: TagTone;
  tone?: EmptyStateTone;
  action?: React.ReactNode;
  themeMode?: ThemeMode;
};

export const EmptyStateCard = ({
  title,
  description,
  icon,
  badgeLabel,
  badgeTone,
  tone = 'neutral',
  action,
  themeMode,
}: EmptyStateCardProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  const resolvedBadgeTone: TagTone =
    badgeTone ??
    (tone === 'warning' ? 'secondary' : tone === 'action' ? 'action' : 'neutral');

  const iconColor =
    tone === 'warning'
      ? activeTokens.component.banner.warning.text
      : tone === 'action'
        ? activeTokens.semantic.color.onActionContainer
        : activeTokens.semantic.color.onSurfaceMuted;

  const accessibilityLabel = badgeLabel
    ? `${title}. ${badgeLabel}. ${description}`
    : `${title}. ${description}`;

  return (
    <View
      style={[
        styles.card,
        tone === 'warning' ? styles.cardWarning : styles.cardDefault,
      ]}
    >
      <View
        accessible
        accessibilityRole="summary"
        accessibilityLabel={accessibilityLabel}
        style={styles.content}
      >
        <View
          style={[
            styles.iconCircle,
            tone === 'warning'
              ? styles.iconCircleWarning
              : tone === 'action'
                ? styles.iconCircleAction
                : styles.iconCircleNeutral,
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={activeTokens.semantic.icon.lg}
            color={iconColor}
          />
        </View>

        {badgeLabel ? (
          <ExpressiveTag
            label={badgeLabel}
            tone={resolvedBadgeTone}
            align="center"
            themeMode={themeMode}
          />
        ) : null}

        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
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

      {action ? <View style={styles.actionWrap}>{action}</View> : null}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { card, banner } = activeTokens.component;

  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      padding: card.padding,
      gap: space.md,
      alignItems: 'center',
    },
    cardDefault: {
      borderColor: card.border,
      borderStyle: 'dashed',
    },
    cardWarning: {
      borderColor: banner.warning.border,
      borderStyle: 'solid',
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
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconCircleNeutral: {
      backgroundColor: color.surfaceVariant,
    },
    iconCircleAction: {
      backgroundColor: color.actionContainer,
    },
    iconCircleWarning: {
      backgroundColor: banner.warning.bg,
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
    actionWrap: {
      width: '100%',
      alignItems: 'center',
    },
  });
};
