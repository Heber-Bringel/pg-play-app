import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ForcaPuzzle } from '@/model/entities/arenaChallenge';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { HangmanFigure } from '@/view/components/hangmanFigure';
import { LetterKey } from '@/view/components/letterKey';
import { useTheme, type AppTokens } from '@/view/theme';

export type ForcaMaskedLetterItem = {
  original: string;
  normalized: string;
  revealed: boolean;
  isSpecial: boolean;
};

export type ForcaPlaySectionProps = {
  mode: 'pass-turn' | 'playing';
  teamName: string;
  teamInitial: string;
  currentRound: number;
  totalRounds: number;
  currentPuzzle: ForcaPuzzle | null;
  remainingAttempts: number;
  maxAttempts: number;
  guessedLetters: string[];
  wordGroups: Array<Array<{ letter: ForcaMaskedLetterItem; index: number }>>;
  isCompactWord: boolean;
  maskedWordAccessibilityLabel: string;
  keyboardRows: string[][];
  normalizeLetter: (char: string) => string;
  onStartTurn: () => void;
  onGuessLetter: (letter: string) => void;
};

export const ForcaPlaySection = ({
  mode,
  teamName,
  teamInitial,
  currentRound,
  totalRounds,
  currentPuzzle,
  remainingAttempts,
  maxAttempts,
  guessedLetters,
  wordGroups,
  isCompactWord,
  maskedWordAccessibilityLabel,
  keyboardRows,
  normalizeLetter,
  onStartTurn,
  onGuessLetter,
}: ForcaPlaySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  if (mode === 'pass-turn') {
    return (
      <View style={styles.phaseGrowSection}>
        <View style={styles.handoffCenter}>
          <View style={styles.handoffCard}>
            <View style={styles.teamAvatarBadge}>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.teamAvatarText}
              >
                {teamInitial}
              </Text>
            </View>
            <ExpressiveTag
              label={`Passa-Celular · Rodada ${currentRound} de ${totalRounds}`}
              tone="action"
              align="center"
            />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={maxScale}
              style={styles.handoffPrefix}
            >
              Passe o celular para
            </Text>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={maxScale}
              style={styles.handoffTeamName}
            >
              {teamName}
            </Text>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={maxScale}
              style={styles.handoffInstruction}
            >
              Leiam a dica em voz alta e escolham as letras juntos.
            </Text>
          </View>
        </View>

        <View style={styles.bottomAction}>
          <ExpressiveButton
            label="Estou Pronto!"
            variant="primaryJumbo"
            icon="play"
            onPress={onStartTurn}
          />
        </View>
      </View>
    );
  }

  if (!currentPuzzle) {
    return null;
  }

  return (
    <View style={styles.phaseGrowSection}>
      <View style={styles.arenaCard}>
        <ExpressiveTag
          label={currentPuzzle.category}
          tone="secondary"
          align="center"
        />
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          style={styles.hintLabel}
        >
          {currentPuzzle.hint}
        </Text>
        <HangmanFigure
          remainingAttempts={remainingAttempts}
          maxAttempts={maxAttempts}
        />
        <View
          style={styles.slotsRow}
          accessibilityLabel={maskedWordAccessibilityLabel}
        >
          {wordGroups.map((group, groupIndex) => (
            <View key={`word-${groupIndex}`} style={styles.wordGroup}>
              {group.map(({ letter, index }) => {
                if (letter.original === '-') {
                  return (
                    <View key={`slot-${index}`} style={styles.hyphenSlot}>
                      <Text
                        allowFontScaling
                        maxFontSizeMultiplier={maxScale}
                        style={styles.hyphenText}
                      >
                        -
                      </Text>
                    </View>
                  );
                }
                return (
                  <View key={`slot-${index}`} style={styles.slotWrapper}>
                    <View
                      style={[
                        styles.letterSlot,
                        isCompactWord ? styles.letterSlotCompact : null,
                        letter.revealed ? styles.letterSlotRevealed : null,
                      ]}
                    >
                      <Text
                        allowFontScaling
                        maxFontSizeMultiplier={maxScale}
                        style={[
                          styles.slotText,
                          isCompactWord ? styles.slotTextCompact : null,
                        ]}
                      >
                        {letter.revealed ? letter.original : ' '}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.slotUnderline,
                        letter.revealed ? styles.slotUnderlineRevealed : null,
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.keyboardContainer}>
        {keyboardRows.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.keyboardRow}>
            {row.map((char) => {
              const norm = normalizeLetter(char);
              const isGuessed = guessedLetters.some(
                (l) => normalizeLetter(l) === norm
              );
              let keyStatus: 'available' | 'hit' | 'miss' = 'available';
              if (isGuessed) {
                const isHit = currentPuzzle.word
                  .split('')
                  .some((c) => normalizeLetter(c) === norm);
                keyStatus = isHit ? 'hit' : 'miss';
              }

              return (
                <LetterKey
                  key={char}
                  letter={char}
                  status={keyStatus}
                  onPress={onGuessLetter}
                />
              );
            })}
          </View>
        ))}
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
    handoffCenter: {
      flex: 1,
      justifyContent: 'center',
    },
    handoffCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.sm,
      alignItems: 'center',
    },
    teamAvatarBadge: {
      width: card.badgeSize,
      height: card.badgeSize,
      borderRadius: radius.lg,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: space.xs,
    },
    teamAvatarText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onActionContainer,
    },
    handoffPrefix: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    handoffTeamName: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.action,
      textAlign: 'center',
    },
    handoffInstruction: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    arenaCard: {
      backgroundColor: card.bg,
      borderRadius: card.radius,
      padding: space.md,
      borderWidth: border.thin,
      borderColor: card.border,
      gap: space.sm,
      alignItems: 'center',
    },
    hintLabel: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    slotsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      columnGap: space.md,
      rowGap: space.sm,
      paddingTop: space.xs,
    },
    wordGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.xs,
    },
    slotWrapper: {
      alignItems: 'center',
      gap: space.xs,
    },
    letterSlot: {
      minWidth: space.xl,
      minHeight: space['2xl'],
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.xs,
    },
    letterSlotCompact: {
      minWidth: space.lg,
      minHeight: space.xl,
    },
    letterSlotRevealed: {
      backgroundColor: card.bg,
    },
    slotText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
    slotTextCompact: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    slotUnderline: {
      height: space.xs,
      width: '100%',
      backgroundColor: color.outline,
      borderRadius: radius.sm,
    },
    slotUnderlineRevealed: {
      backgroundColor: color.action,
    },
    hyphenSlot: {
      minWidth: space.md,
      minHeight: space.xl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hyphenText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurfaceMuted,
    },
    keyboardContainer: {
      gap: space.sm,
      alignItems: 'center',
      paddingTop: space.xs,
    },
    keyboardRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    bottomAction: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
