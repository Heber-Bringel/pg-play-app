import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ForcaCategory } from '@/model/entities/arenaChallenge';
import type { DifficultyFilter } from '@/model/entities/difficulty';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { useTheme, type AppTokens } from '@/view/theme';

export type ForcaDifficultyChipOption = {
  value: DifficultyFilter;
  label: string;
};

export type ForcaSetupSectionProps = {
  categories: readonly ForcaCategory[];
  selectedCategories: ForcaCategory[];
  categoryWarning: string | null;
  difficultyWarning?: string | null;
  inlineError?: string | null;
  inlineErrorVisualKind?: ErrorVisualKind | null;
  difficulty: DifficultyFilter;
  difficultyChips: readonly ForcaDifficultyChipOption[];
  maxAttempts: number;
  attemptsOptions: readonly number[];
  totalRounds: number;
  roundsOptions: readonly number[];
  onToggleCategory: (category: ForcaCategory) => void;
  onSelectDifficulty: (difficulty: DifficultyFilter) => void;
  onSelectAttempts: (attempts: number) => void;
  onSelectRounds: (rounds: number) => void;
  onDismissCategoryWarning?: () => void;
  onDismissDifficultyWarning?: () => void;
  onDismissInlineError?: () => void;
  onStartMatch: () => void;
};

export const ForcaSetupSection = ({
  categories,
  selectedCategories,
  categoryWarning,
  difficultyWarning,
  inlineError,
  inlineErrorVisualKind,
  difficulty,
  difficultyChips,
  maxAttempts,
  attemptsOptions,
  totalRounds,
  roundsOptions,
  onToggleCategory,
  onSelectDifficulty,
  onSelectAttempts,
  onSelectRounds,
  onDismissCategoryWarning,
  onDismissDifficultyWarning,
  onDismissInlineError,
  onStartMatch,
}: ForcaSetupSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  return (
    <View style={styles.phaseGrowSection}>
      <View style={styles.contentSection}>
        <View style={styles.surfaceCard}>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.sectionTitle}
          >
            Pacotes de Conteúdo
          </Text>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.sectionCaption}
          >
            Toque nos chips para combinar os temas desta partida (mínimo 1 pacote).
          </Text>
          <View style={styles.chipsWrap}>
            {categories.map((category) => {
              const isSelected = selectedCategories.includes(category);
              return (
                <ExpressiveChip
                  key={category}
                  label={category}
                  icon={isSelected ? 'check' : undefined}
                  selected={isSelected}
                  accessibilityLabel={`Pacote ${category}`}
                  onPress={() => onToggleCategory(category)}
                />
              );
            })}
          </View>
          {categoryWarning && (
            <FeedbackBanner
              testID="forca-category-warning"
              tone="warning"
              kind="validation"
              message={categoryWarning}
              onDismiss={onDismissCategoryWarning}
            />
          )}
        </View>

        <View style={styles.surfaceCard}>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.settingsLabel}
          >
            Nível de dificuldade
          </Text>
          <View style={styles.chipRow}>
            {difficultyChips.map((chip) => {
              const isSelected = difficulty === chip.value;
              return (
                <ExpressiveChip
                  key={chip.value}
                  label={chip.label}
                  icon={isSelected ? 'check' : undefined}
                  accessibilityLabel={`Nível ${chip.label}`}
                  selected={isSelected}
                  onPress={() => onSelectDifficulty(chip.value)}
                />
              );
            })}
          </View>
          {difficultyWarning && (
            <FeedbackBanner
              testID="forca-difficulty-warning"
              tone="warning"
              kind="validation"
              message={difficultyWarning}
              onDismiss={onDismissDifficultyWarning}
            />
          )}
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.settingsLabel}
          >
            Tentativas por palavra
          </Text>
          <View style={styles.chipRow}>
            {attemptsOptions.map((attempts) => {
              const isSelected = maxAttempts === attempts;
              return (
                <ExpressiveChip
                  key={attempts}
                  label={`${attempts}`}
                  icon={isSelected ? 'check' : undefined}
                  accessibilityLabel={`${attempts} tentativas por palavra`}
                  selected={isSelected}
                  onPress={() => onSelectAttempts(attempts)}
                />
              );
            })}
          </View>
          {difficultyWarning && (
            <FeedbackBanner
              testID="forca-difficulty-warning"
              tone="warning"
              kind="validation"
              message={difficultyWarning}
              onDismiss={onDismissDifficultyWarning}
            />
          )}
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.settingsLabel}
          >
            Palavras por equipe
          </Text>
          <View style={styles.chipRow}>
            {roundsOptions.map((rounds) => {
              const isSelected = totalRounds === rounds;
              return (
                <ExpressiveChip
                  key={rounds}
                  label={`${rounds}`}
                  icon={isSelected ? 'check' : undefined}
                  accessibilityLabel={`${rounds} ${rounds === 1 ? 'palavra' : 'palavras'} por equipe`}
                  selected={isSelected}
                  onPress={() => onSelectRounds(rounds)}
                />
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.bottomAction}>
        {inlineError && (
          <FeedbackBanner
            testID="forca-setup-inline-error"
            message={inlineError}
            kind={inlineErrorVisualKind ?? 'generic'}
            onDismiss={onDismissInlineError}
          />
        )}
        <ExpressiveButton
          label="Começar Partida"
          variant="primaryJumbo"
          icon="play"
          onPress={onStartMatch}
        />
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, border } = activeTokens.semantic;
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
    surfaceCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.sm,
    },
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    sectionCaption: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    settingsLabel: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
      marginTop: space.xs,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    bottomAction: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
