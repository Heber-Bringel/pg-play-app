import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RankProgressBar } from '@/view/components/rankProgressBar';
import { RankShapeBadge } from '@/view/components/rankShapeBadge';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type RankingTeamRowSize = 'default' | 'compact';

export type RankingTeamRowProps = {
  position: number;
  teamName: string;
  score: number;
  isLeader?: boolean;
  /** Pontos do 1º lugar; quando informado, mostra a barra de distância. */
  maxScore?: number;
  /** Linha secundária opcional (ex.: estatísticas do jogador). */
  subtitle?: string;
  /** Texto do número de pontos; padrão: `score` (ex.: `+20` no Complete a Frase). */
  scoreLabel?: string;
  size?: RankingTeamRowSize;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
};

/**
 * Linha de ranking do PG Play Expressive (Padrão 6): posição em forma do
 * M3 Expressive, nome, barra de distância até o 1º e pontos em destaque.
 * A variante `compact` serve às listas dentro dos jogos.
 */
export const RankingTeamRow = ({
  position,
  teamName,
  score,
  isLeader = false,
  maxScore,
  subtitle,
  scoreLabel,
  size = 'default',
  reduceMotion,
  themeMode,
}: RankingTeamRowProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;
  const isCompact = size === 'compact';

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
        isCompact ? styles.rowCompact : styles.rowDefault,
        isLeader ? styles.rowLeader : styles.rowOther,
      ]}
    >
      <RankShapeBadge
        position={position}
        size={size}
        reduceMotion={reduceMotion}
        themeMode={themeMode}
      />

      <View style={styles.teamInfo}>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[styles.teamName, isCompact ? styles.teamNameCompact : null]}
        >
          {teamName}
        </Text>
        {subtitle ? (
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            numberOfLines={1}
            style={styles.subtitle}
          >
            {subtitle}
          </Text>
        ) : null}
        {maxScore !== undefined ? (
          <RankProgressBar
            position={position}
            score={score}
            maxScore={maxScore}
            reduceMotion={reduceMotion}
            themeMode={themeMode}
          />
        ) : null}
      </View>

      <View style={styles.scoreColumn}>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          style={[
            isCompact ? styles.scoreCompact : styles.scoreDefault,
            isLeader && !isCompact ? styles.scoreLeaderDefault : null,
            isLeader ? styles.scoreTextLeader : styles.scoreTextOther,
          ]}
        >
          {scoreLabel ?? String(score)}
        </Text>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          style={[
            styles.scoreUnit,
            isLeader ? styles.scoreTextLeader : styles.scoreUnitOther,
          ]}
        >
          pts
        </Text>
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } = activeTokens.semantic;
  const { card } = activeTokens.component;

  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      borderWidth: border.thin,
    },
    rowDefault: {
      minHeight: space.container,
      paddingHorizontal: space.sm,
      paddingVertical: space.sm,
    },
    rowCompact: {
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
    },
    rowOther: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderRadius: radius.lg,
      elevation: elevation.none,
    },
    rowLeader: {
      backgroundColor: card.bgHighlight,
      borderColor: card.borderLeader,
      borderRadius: radius.xl,
      elevation: elevation.card,
    },
    teamInfo: {
      flex: 1,
      minWidth: 0,
      gap: space.xs,
    },
    teamName: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    teamNameCompact: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
    subtitle: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    scoreColumn: {
      alignItems: 'flex-end',
      flexShrink: 0,
    },
    scoreDefault: {
      fontFamily: font.title.family,
      fontSize: font.subtitle.size,
      fontWeight: font.title.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    scoreLeaderDefault: {
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
    },
    scoreCompact: {
      fontFamily: font.title.family,
      fontSize: font.label.size,
      fontWeight: font.title.weight,
      lineHeight: font.label.lineHeight,
    },
    scoreTextOther: {
      color: color.onSurface,
    },
    scoreTextLeader: {
      color: color.onHighlightContainer,
    },
    scoreUnit: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
    },
    scoreUnitOther: {
      color: color.onSurfaceMuted,
    },
  });
};
