import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type QuizQuestionCardProps = {
  question: string;
  progressLabel: string;
  themeMode?: ThemeMode;
};

export const QuizQuestionCard = ({
  question,
  progressLabel,
  themeMode,
}: QuizQuestionCardProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${progressLabel}. ${question}`}
      style={styles.card}
    >
      <View style={styles.header}>
        <ExpressiveTag
          label={progressLabel}
          tone="action"
          themeMode={themeMode}
        />
      </View>

      <Text
        allowFontScaling
        maxFontSizeMultiplier={maxScale}
        style={styles.question}
      >
        {question}
      </Text>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, border, elevation } = activeTokens.semantic;
  const { card } = activeTokens.component;

  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      elevation: elevation.card,
      gap: space.md,
    },
    header: {
      alignItems: 'flex-start',
    },
    question: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
  });
};
