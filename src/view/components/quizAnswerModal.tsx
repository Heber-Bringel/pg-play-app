import React, { useMemo } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { QuizOptionItem } from '@/model/entities/arenaChallenge';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type QuizAnswerModalOutcome = 'correct' | 'wrong' | 'timeout';

export type QuizAnswerModalProps = {
  visible: boolean;
  outcome: QuizAnswerModalOutcome | null;
  scoreDelta: number;
  correctOption: QuizOptionItem | null;
  explanation?: string;
  isLastQuestion: boolean;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  onNext: () => void;
};

export const QuizAnswerModal = ({
  visible,
  outcome,
  scoreDelta,
  correctOption,
  explanation,
  isLastQuestion,
  reduceMotion = false,
  themeMode,
  onNext,
}: QuizAnswerModalProps) => {
  const activeTokens = useTheme(themeMode);
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const sheetBottomPadding = Math.max(
    activeTokens.component.card.padding,
    insets.bottom + activeTokens.semantic.layout.safeBottomGap
  );

  const resolvedOutcome: QuizAnswerModalOutcome = outcome ?? 'wrong';
  const isSuccess = resolvedOutcome === 'correct';

  const headerIcon: keyof typeof MaterialCommunityIcons.glyphMap =
    resolvedOutcome === 'correct'
      ? 'trophy'
      : resolvedOutcome === 'timeout'
        ? 'timer-off-outline'
        : 'close-circle';

  const headerTitle =
    resolvedOutcome === 'correct'
      ? `Resposta Correta! (+${scoreDelta} pts)`
      : resolvedOutcome === 'timeout'
        ? 'Tempo Esgotado! (0 pts)'
        : 'Não foi dessa vez... (0 pts)';

  const headerTextColor = isSuccess
    ? activeTokens.component.banner.success.text
    : activeTokens.component.banner.error.text;

  return (
    <Modal
      testID="quiz-answer-modal"
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onNext}
    >
      <SafeModalContainer
        variant="sheet"
        themeMode={themeMode}
        testID="quiz-answer-modal-safe-container"
      >
        <View
          testID="quiz-answer-modal-sheet"
          style={[styles.sheetCard, { paddingBottom: sheetBottomPadding }]}
          accessibilityLiveRegion="polite"
        >
          <View style={styles.sheetHandle} />

          <View
            style={[
              styles.headerBanner,
              isSuccess ? styles.headerSuccess : styles.headerError,
            ]}
          >
            <MaterialCommunityIcons
              name={headerIcon}
              size={activeTokens.semantic.icon.lg}
              color={headerTextColor}
            />
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={[styles.headerTitle, { color: headerTextColor }]}
            >
              {headerTitle}
            </Text>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {correctOption && (
              <View style={styles.correctAnswerBox}>
                <ExpressiveTag
                  label="Alternativa Correta"
                  tone="success"
                  icon="check-circle"
                  themeMode={themeMode}
                />
                <Text allowFontScaling style={styles.correctAnswerText}>
                  {`${correctOption.key} · ${correctOption.text}`}
                </Text>
              </View>
            )}

            {Boolean(explanation) && (
              <View style={styles.explanationBox}>
                <Text allowFontScaling style={styles.explanationLabel}>
                  Explicação
                </Text>
                <Text allowFontScaling style={styles.explanationText}>
                  {explanation}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <ExpressiveButton
              label={isLastQuestion ? 'Ver Resultado' : 'Próxima Pergunta'}
              variant="primaryJumbo"
              icon={isLastQuestion ? 'flag-checkered' : 'arrow-right'}
              themeMode={themeMode}
              onPress={onNext}
            />
          </View>
        </View>
      </SafeModalContainer>
    </Modal>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  return StyleSheet.create({
    sheetCard: {
      width: '100%',
      maxWidth: layout.modalMaxWidth,
      alignSelf: 'center',
      maxHeight: '85%',
      backgroundColor: activeTokens.component.card.bg,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      borderTopWidth: border.thin,
      borderLeftWidth: border.thin,
      borderRightWidth: border.thin,
      borderColor: activeTokens.component.card.border,
      paddingHorizontal: activeTokens.component.card.padding,
      paddingTop: space.md,
      paddingBottom: activeTokens.component.card.padding,
      gap: space.md,
      elevation: elevation.floating,
    },
    sheetHandle: {
      width: space.xl,
      height: space.xs,
      borderRadius: radius.full,
      backgroundColor: color.outline,
      alignSelf: 'center',
    },
    headerBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.md,
      borderWidth: border.thin,
    },
    headerSuccess: {
      backgroundColor: activeTokens.component.banner.success.bg,
      borderColor: activeTokens.component.banner.success.border,
      borderRadius: activeTokens.component.banner.radius,
    },
    headerError: {
      backgroundColor: activeTokens.component.banner.error.bg,
      borderColor: activeTokens.component.banner.error.border,
      borderRadius: radius.md,
    },
    headerTitle: {
      flex: 1,
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    bodyScroll: {
      flexShrink: 1,
    },
    bodyContent: {
      gap: space.md,
    },
    correctAnswerBox: {
      backgroundColor: activeTokens.component.banner.success.bg,
      borderColor: activeTokens.component.banner.success.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      padding: space.md,
      gap: space.sm,
      alignItems: 'flex-start',
    },
    correctAnswerText: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: activeTokens.component.banner.success.text,
    },
    explanationBox: {
      backgroundColor: color.surfaceVariant,
      borderColor: activeTokens.component.card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      padding: space.md,
      gap: space.xs,
    },
    explanationLabel: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    explanationText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurface,
    },
    footer: {
      paddingTop: space.xs,
    },
  });
};
