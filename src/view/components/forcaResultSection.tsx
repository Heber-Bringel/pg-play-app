import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ForcaPuzzle } from '@/model/entities/arenaChallenge';
import type { Team } from '@/model/entities/team';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { HangmanFigure } from '@/view/components/hangmanFigure';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { useTheme, type AppTokens } from '@/view/theme';

export type ForcaResultSectionProps = {
  mode: 'word-result' | 'finished';
  wordWon: boolean;
  currentPuzzle: ForcaPuzzle | null;
  resultWordSegments: string[];
  isCompactResultWord: boolean;
  earnedPoints: number;
  bonusPoints: number;
  remainingText: string;
  maxAttempts: number;
  sortedTeams: Team[];
  leaderScore: number;
  nextWordLabel: string;
  onNextWord: () => void;
  onGoToScoreboard: () => void;
};

export const ForcaResultSection = ({
  mode,
  wordWon,
  currentPuzzle,
  resultWordSegments,
  isCompactResultWord,
  earnedPoints,
  bonusPoints,
  remainingText,
  maxAttempts,
  sortedTeams,
  leaderScore,
  nextWordLabel,
  onNextWord,
  onGoToScoreboard,
}: ForcaResultSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  if (mode === 'finished') {
    return (
      <View style={styles.contentSection}>
        <StatusBannerCard
          title="Fim da Partida da Forca!"
          description="Todas as rodadas do Jogo da Forca foram concluídas pelas equipes participantes."
          badgeLabel="Partida Concluída"
          tone="success"
          icon="trophy"
        />
        <View style={styles.bottomAction}>
          <ExpressiveButton
            label="Ir para o Placar Final"
            variant="successJumbo"
            icon="trophy"
            onPress={onGoToScoreboard}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.phaseGrowSection}>
      <View style={styles.contentSection}>
        <View
          style={[
            styles.resultHeroCard,
            wordWon ? styles.resultHeroCardWin : styles.resultHeroCardLoss,
          ]}
        >
          {wordWon ? (
            <>
              <View style={styles.centeredTagWrap}>
                <ExpressiveTag
                  label="Palavra Descoberta!"
                  icon="check"
                  tone="success"
                  align="center"
                />
              </View>
              <View
                accessible
                accessibilityRole="text"
                accessibilityLabel={currentPuzzle?.word ?? ''}
                style={styles.resultWordTilesGroup}
              >
                {resultWordSegments.map((wordSegment, wordIdx) => (
                  <View
                    key={`${wordIdx}-${wordSegment}`}
                    style={[
                      styles.resultWordRow,
                      isCompactResultWord ? styles.resultWordRowCompact : null,
                      wordSegment.length <= 10
                        ? styles.resultWordRowSingleLine
                        : null,
                    ]}
                  >
                    {wordSegment.split('').map((char, charIdx) => (
                      <View
                        key={`${charIdx}-${char}`}
                        style={[
                          styles.resultWordTile,
                          isCompactResultWord
                            ? styles.resultWordTileCompact
                            : null,
                          styles.resultWordTileWin,
                        ]}
                      >
                        <Text
                          allowFontScaling
                          maxFontSizeMultiplier={maxScale}
                          style={[
                            styles.resultWordTileText,
                            isCompactResultWord
                              ? styles.resultWordTileTextCompact
                              : null,
                            styles.resultWordTileTextWin,
                          ]}
                        >
                          {char}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.earnedPointsText}
              >
                {`+${earnedPoints} pts`}
              </Text>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.resultBreakdownText}
              >
                {`30 base + ${bonusPoints} de bônus · ${remainingText}`}
              </Text>
              {currentPuzzle?.category ? (
                <View style={styles.centeredTagWrap}>
                  <ExpressiveTag
                    label={currentPuzzle.category}
                    tone="secondary"
                    align="center"
                  />
                </View>
              ) : null}
            </>
          ) : (
            <>
              <View style={styles.centeredTagWrap}>
                <ExpressiveTag
                  label="Tentativas Esgotadas"
                  icon="close"
                  tone="error"
                  align="center"
                />
              </View>
              <HangmanFigure
                remainingAttempts={0}
                maxAttempts={maxAttempts}
                compact
              />
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.resultBreakdownText}
              >
                A palavra secreta era:
              </Text>
              <View
                accessible
                accessibilityRole="text"
                accessibilityLabel={currentPuzzle?.word ?? ''}
                style={styles.resultWordTilesGroup}
              >
                {resultWordSegments.map((wordSegment, wordIdx) => (
                  <View
                    key={`${wordIdx}-${wordSegment}`}
                    style={[
                      styles.resultWordRow,
                      isCompactResultWord ? styles.resultWordRowCompact : null,
                      wordSegment.length <= 10
                        ? styles.resultWordRowSingleLine
                        : null,
                    ]}
                  >
                    {wordSegment.split('').map((char, charIdx) => (
                      <View
                        key={`${charIdx}-${char}`}
                        style={[
                          styles.resultWordTile,
                          isCompactResultWord
                            ? styles.resultWordTileCompact
                            : null,
                          styles.resultWordTileLoss,
                        ]}
                      >
                        <Text
                          allowFontScaling
                          maxFontSizeMultiplier={maxScale}
                          style={[
                            styles.resultWordTileText,
                            isCompactResultWord
                              ? styles.resultWordTileTextCompact
                              : null,
                            styles.resultWordTileTextLoss,
                          ]}
                        >
                          {char}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.resultBreakdownText}
              >
                Sem pontos nesta rodada
              </Text>
              {currentPuzzle?.category ? (
                <View style={styles.centeredTagWrap}>
                  <ExpressiveTag
                    label={currentPuzzle.category}
                    tone="secondary"
                    align="center"
                  />
                </View>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.resultScoreCard}>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.sectionTitle}
          >
            Placar Parcial
          </Text>
          <View style={styles.scoreList}>
            {sortedTeams.map((team, index) => {
              const isLeader = leaderScore > 0 && team.score === leaderScore;
              return (
                <View
                  key={team.id}
                  style={[
                    styles.scoreRow,
                    isLeader ? styles.scoreRowLeader : null,
                  ]}
                >
                  <View style={styles.scoreRowLeft}>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={[
                        styles.scorePosition,
                        isLeader ? styles.scorePositionLeader : null,
                      ]}
                    >
                      {`${index + 1}º`}
                    </Text>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      numberOfLines={1}
                      style={styles.scoreTeamName}
                    >
                      {team.name}
                    </Text>
                  </View>
                  <View style={styles.scoreRowRight}>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.scorePoints}
                    >
                      {`${team.score} pts`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.bottomAction}>
        <ExpressiveButton
          label={nextWordLabel}
          variant="primaryJumbo"
          icon="play"
          onPress={onNextWord}
        />
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { card } = activeTokens.component;

  return StyleSheet.create({
    phaseGrowSection: {
      flex: 1,
      justifyContent: 'space-between',
      gap: space.md,
    },
    contentSection: {
      gap: space.md,
    },
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    resultHeroCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      alignItems: 'center',
    },
    resultHeroCardWin: {
      borderColor: card.borderSuccess,
    },
    resultHeroCardLoss: {
      borderColor: card.borderError,
    },
    resultScoreCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
    },
    centeredTagWrap: {
      alignItems: 'center',
    },
    resultWordTilesGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resultWordRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resultWordRowCompact: {
      gap: space.xs,
    },
    resultWordRowSingleLine: {
      flexWrap: 'nowrap',
    },
    resultWordTile: {
      minWidth: space.xl + space.sm,
      height: activeTokens.component.key.size,
      borderRadius: radius.md,
      paddingHorizontal: space.xs,
      alignItems: 'center',
      justifyContent: 'center',
    },
    resultWordTileCompact: {
      minWidth: space.lg + space.xs,
      height: space.xl + space.xs,
      borderRadius: radius.sm,
      paddingHorizontal: space.xs,
    },
    resultWordTileWin: {
      backgroundColor: color.success,
    },
    resultWordTileLoss: {
      backgroundColor: activeTokens.component.tag.error.bg,
      borderColor: card.borderError,
      borderWidth: border.thin,
    },
    resultWordTileText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      textAlign: 'center',
    },
    resultWordTileTextCompact: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
    resultWordTileTextWin: {
      color: color.onSuccess,
    },
    resultWordTileTextLoss: {
      color: color.onErrorContainer,
    },
    earnedPointsText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.success,
      textAlign: 'center',
    },
    resultBreakdownText: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    scoreList: {
      gap: space.sm,
    },
    scoreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: color.surfaceVariant,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      gap: space.sm,
    },
    scoreRowLeader: {
      backgroundColor: color.highlightContainer,
      borderColor: card.borderLeader,
    },
    scoreRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    scoreRowRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    scorePosition: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurfaceMuted,
    },
    scorePositionLeader: {
      color: color.onHighlightContainer,
    },
    scoreTeamName: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
      flexShrink: 1,
    },
    scorePoints: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    bottomAction: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
