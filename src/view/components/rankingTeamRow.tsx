import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type RankingTeamRowProps = {
  position: number;
  teamName: string;
  score: number;
  isLeader?: boolean;
  themeMode?: ThemeMode;
};

export const RankingTeamRow = ({
  position,
  teamName,
  score,
  isLeader = false,
  themeMode,
}: RankingTeamRowProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  const accessibilityLabel = isLeader
    ? `${position}º lugar, líder: ${teamName}, ${score} pontos`
    : `${position}º lugar: ${teamName}, ${score} pontos`;

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.row,
        isLeader ? styles.rowLeader : styles.rowDefault,
      ]}
    >
      <View
        style={[
          styles.positionBadge,
          isLeader ? styles.positionBadgeLeader : styles.positionBadgeDefault,
        ]}
      >
        {isLeader ? (
          <MaterialCommunityIcons
            name="crown"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.semantic.color.onHighlight}
          />
        ) : (
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.positionText}
          >
            {`${position}º`}
          </Text>
        )}
      </View>

      <View style={styles.teamInfo}>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          numberOfLines={1}
          ellipsizeMode="tail"
          style={styles.teamName}
        >
          {teamName}
        </Text>
        {isLeader ? (
          <ExpressiveTag
            label="Líder"
            tone="highlight"
            themeMode={themeMode}
          />
        ) : null}
      </View>

      <Text
        allowFontScaling
        maxFontSizeMultiplier={maxScale}
        style={[
          styles.scoreText,
          isLeader ? styles.scoreTextLeader : styles.scoreTextDefault,
        ]}
      >
        {`${score} pts`}
      </Text>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } = activeTokens.semantic;
  const { card } = activeTokens.component;
  const badgeSize = space.xl + space.sm;

  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      minHeight: space.container,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.lg,
      borderWidth: border.thin,
    },
    rowDefault: {
      backgroundColor: card.bg,
      borderColor: card.border,
      elevation: elevation.none,
    },
    rowLeader: {
      backgroundColor: card.bgHighlight,
      borderColor: card.borderLeader,
      elevation: elevation.card,
    },
    positionBadge: {
      width: badgeSize,
      height: badgeSize,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    positionBadgeDefault: {
      backgroundColor: color.surfaceVariant,
    },
    positionBadgeLeader: {
      backgroundColor: color.highlight,
    },
    positionText: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    teamInfo: {
      flex: 1,
      gap: space.xs,
      alignItems: 'flex-start',
    },
    teamName: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    scoreText: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      flexShrink: 0,
    },
    scoreTextDefault: {
      color: color.onSurface,
    },
    scoreTextLeader: {
      color: color.onHighlightContainer,
    },
  });
};
