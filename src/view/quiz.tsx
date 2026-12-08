import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ConfirmModal } from '@/view/components/confirmModal';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { QuizAnswerModal } from '@/view/components/quizAnswerModal';
import { QuizQuestionCard } from '@/view/components/quizQuestionCard';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { QuizOption } from '@/view/components/quizOption';
import { useAppBackgroundPause } from '@/view/components/useAppBackgroundPause';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { SafeScreenContainer } from '@/view/components/safeScreenContainer';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  ALL_QUIZ_CATEGORIES,
  DIFFICULTY_CHIPS,
  useQuizViewModel,
  type QuizDurationOption,
  type QuizQuestionCountOption,
} from '@/viewmodel/useQuizViewModel';

const QUIZ_DURATIONS: QuizDurationOption[] = [15, 20, 30];
const QUIZ_QUESTION_COUNTS: QuizQuestionCountOption[] = [5, 10, 15];

export const QuizScreen = () => {
  const [state, actions] = useQuizViewModel();
  useReduceMotion(actions.handleSetReduceMotion);
  useHardwareBackGuard(
    !state.loading &&
      !state.error &&
      state.teams.length >= 2 &&
      state.phase !== 'finished' &&
      !state.confirmingExit,
    actions.handleRequestExit
  );
  useAppBackgroundPause(
    !state.loading && state.phase === 'playing' && !state.confirmingExit,
    actions.handleRequestExit
  );
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  if (state.loading) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View style={styles.screen}>
            <View
              style={[
                styles.padded,
                {
                  paddingBottom:
                    activeTokens.semantic.space.md + insets.bottom,
                },
              ]}
              accessibilityRole="progressbar"
              accessibilityLabel="Carregando Arena de Quiz"
            >
              <Text allowFontScaling style={styles.title}>
                Carregando perguntas do Quiz Relâmpago...
              </Text>
            </View>
          </View>
        }
      />
    );
  }

  if (state.error) {
    return (
      <FadeThroughView>
        <View style={styles.screen}>
          <ScrollView
            contentContainerStyle={[
              styles.stackContent,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <ErrorStateCard
              testID="quiz-error-card"
              title="Não conseguimos carregar o Quiz"
              description={state.error}
              kind={state.errorVisualKind ?? 'generic'}
              onRetry={() => {
                void actions.handleRetry();
              }}
              secondaryActionLabel="Voltar aos Jogos"
              onSecondaryAction={actions.handleConfirmExit}
            />
          </ScrollView>
        </View>
      </FadeThroughView>
    );
  }

  if (state.teams.length < 2) {
    return (
      <FadeThroughView>
        <View style={styles.screen}>
          <ScrollView
            contentContainerStyle={[
              styles.stackContent,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <EmptyStateCard
              title="Equipes Insuficientes"
              description="São necessárias pelo menos 2 equipes para jogar o Quiz Relâmpago."
              badgeLabel="Mínimo 2 equipes"
              tone="warning"
              icon="account-multiple-plus"
            />
            <ExpressiveButton
              label="Configurar Equipes"
              variant="primaryJumbo"
              icon="account-group"
              onPress={actions.handleGoToTeams}
            />
            <ExpressiveButton
              label="Voltar aos Jogos"
              variant="outlined"
              icon="arrow-left"
              onPress={actions.handleConfirmExit}
            />
          </ScrollView>
        </View>
      </FadeThroughView>
    );
  }

  if (state.phase === 'finished') {
    return (
      <FadeThroughView>
        <View style={styles.screen}>
          <ScrollView contentContainerStyle={styles.stackContent}>
            <View style={styles.finishedHeader}>
              <View style={styles.trophyCircle}>
                <MaterialCommunityIcons
                  name="party-popper"
                  size={activeTokens.semantic.icon.lg}
                  color={activeTokens.semantic.color.onHighlight}
                />
              </View>
              <Text allowFontScaling style={styles.title}>
                Quiz Relâmpago Concluído!
              </Text>
              <Text allowFontScaling style={styles.subtitle}>
                Todas as perguntas configuradas foram respondidas pelas equipes.
              </Text>
            </View>

            <StatusBannerCard
              title="Fim de Partida"
              description="Os pontos conquistados nesta rodada já foram creditados para cada equipe participante."
              badgeLabel={`${state.teams.length} equipes`}
              tone="success"
              icon="check-decagram"
            />
          </ScrollView>

          <View
            style={[
              styles.fixedFooter,
              {
                paddingBottom:
                  activeTokens.semantic.space.md + insets.bottom,
              },
            ]}
          >
            <SafeScreenContainer fill={false}>
              <ExpressiveButton
                label="Ir para o Placar Final"
                variant="primaryJumbo"
                icon="trophy"
                onPress={actions.handleGoToScoreboard}
              />
            </SafeScreenContainer>
          </View>
        </View>
      </FadeThroughView>
    );
  }

  if (state.phase === 'pass-turn' && state.preGameStep !== null) {
    return (
      <FadeThroughView>
        <View style={[styles.screen, styles.padded]}>
          <TurnCountdownOverlay
            step={state.preGameStep}
            title={`Vez da equipe ${state.currentTeam?.name ?? 'Equipe'}, vamos lá!`}
            reduceMotion={state.reduceMotion}
          />
        </View>
      </FadeThroughView>
    );
  }

  if (state.phase === 'pass-turn') {
    return (
      <FadeThroughView>
        <View style={styles.screen}>
          <ScrollView
            contentContainerStyle={[
              styles.passTurnScroll,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <View style={styles.topBarWrap}>
              <ArenaTopBar
                exitLabel="Sair"
                onExit={actions.handleRequestExit}
                rightSlot={
                  <ExpressiveTag
                    label={`Pergunta ${state.currentQuestionIndex + 1} de ${state.totalQuestions}`}
                    tone="neutral"
                  />
                }
              />
            </View>

            <ConfirmModal
              visible={state.confirmingExit}
              title="Deseja encerrar a partida do Quiz Relâmpago?"
              description="O progresso desta pergunta será perdido se você sair agora."
              onCancel={actions.handleCancelExit}
              onConfirm={actions.handleConfirmExit}
            />

            <View style={styles.passTurnContent}>
              {state.currentQuestionIndex === 0 && (
                <View style={styles.packsCard}>
                  <Text allowFontScaling style={styles.packsTitle}>
                    Pacotes de Conteúdo
                  </Text>
                  <Text allowFontScaling style={styles.packsCaption}>
                    Toque nos chips para combinar os temas desta partida (mínimo 1 pacote).
                  </Text>
                  <View style={styles.chipsWrap}>
                    {ALL_QUIZ_CATEGORIES.map((category) => {
                      const isSelected = state.selectedCategories.includes(category);
                      return (
                        <ExpressiveChip
                          key={category}
                          label={category}
                          icon={isSelected ? 'check' : undefined}
                          selected={isSelected}
                          accessibilityLabel={`Pacote ${category}`}
                          onPress={() => {
                            void actions.handleToggleCategory(category);
                          }}
                        />
                      );
                    })}
                  </View>
                  {state.categoryWarning && (
                    <FeedbackBanner
                      testID="quiz-category-warning"
                      tone="warning"
                      kind="validation"
                      message={state.categoryWarning}
                      onDismiss={actions.handleDismissCategoryWarning}
                    />
                  )}
                </View>
              )}

              <View style={styles.passTurnCard}>
                <View style={styles.avatarTeam}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={activeTokens.semantic.icon.lg}
                    color={activeTokens.semantic.color.onActionContainer}
                  />
                </View>
                <Text allowFontScaling style={styles.passTurnSubtitle}>
                  Passe o celular para:
                </Text>
                <Text allowFontScaling style={styles.passTurnTeamName}>
                  {state.currentTeam?.name ?? 'Equipe'}
                </Text>
                <Text allowFontScaling style={styles.passTurnScore}>
                  {`${state.currentTeam?.score ?? 0} pts no placar`}
                </Text>
              </View>

              {state.currentQuestionIndex === 0 ? (
                <View style={styles.settingsCard}>
                  <Text allowFontScaling style={styles.settingsTitle}>
                    Regras da Partida
                  </Text>
                  <Text allowFontScaling style={styles.settingsLabel}>
                    Nível de dificuldade
                  </Text>
                  <View style={styles.chipRow}>
                    {DIFFICULTY_CHIPS.map((chip) => {
                      const selected = state.difficulty === chip.value;
                      return (
                        <ExpressiveChip
                          key={chip.value}
                          label={chip.label}
                          icon={selected ? 'check' : undefined}
                          accessibilityLabel={`Nível ${chip.label}`}
                          selected={selected}
                          onPress={() => {
                            void actions.handleSelectDifficulty(chip.value);
                          }}
                        />
                      );
                    })}
                  </View>
                  {state.difficultyWarning && (
                    <FeedbackBanner
                      testID="quiz-difficulty-warning"
                      tone="warning"
                      kind="validation"
                      message={state.difficultyWarning}
                      onDismiss={actions.handleDismissDifficultyWarning}
                    />
                  )}
                  <Text allowFontScaling style={styles.settingsLabel}>
                    Tempo por pergunta
                  </Text>
                  <View style={styles.chipRow}>
                    {QUIZ_DURATIONS.map((seconds) => {
                      const selected = state.turnDurationSeconds === seconds;
                      return (
                        <ExpressiveChip
                          key={seconds}
                          label={`${seconds}s`}
                          icon={selected ? 'check' : undefined}
                          accessibilityLabel={`${seconds} segundos por pergunta`}
                          selected={selected}
                          onPress={() => actions.handleSelectDuration(seconds)}
                        />
                      );
                    })}
                  </View>
                  {state.difficultyWarning && (
                    <FeedbackBanner
                      testID="quiz-difficulty-warning"
                      tone="warning"
                      kind="validation"
                      message={state.difficultyWarning}
                      onDismiss={actions.handleDismissDifficultyWarning}
                    />
                  )}
                  <Text allowFontScaling style={styles.settingsLabel}>
                    Quantidade de perguntas
                  </Text>
                  <View style={styles.chipRow}>
                    {QUIZ_QUESTION_COUNTS.map((count) => {
                      const selected = state.configuredQuestionCount === count;
                      const unavailable = !state.availableQuestionCounts.includes(count);
                      return (
                        <ExpressiveChip
                          key={count}
                          label={`${count}`}
                          icon={selected ? 'check' : undefined}
                          accessibilityLabel={
                            unavailable
                              ? `${count} perguntas, indisponível no pacote atual`
                              : `${count} perguntas`
                          }
                          selected={selected}
                          disabled={unavailable && !selected}
                          onPress={() => actions.handleSelectQuestionCount(count)}
                        />
                      );
                    })}
                  </View>
                  {state.questionCountNotice ? (
                    <Text
                      allowFontScaling
                      accessibilityLiveRegion="polite"
                      style={styles.settingsNotice}
                    >
                      {state.questionCountNotice}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {state.inlineError && (
                <FeedbackBanner
                  testID="quiz-inline-error"
                  message={state.inlineError}
                  kind={state.inlineErrorVisualKind ?? 'generic'}
                  onDismiss={actions.handleDismissInlineError}
                />
              )}
              <Text allowFontScaling style={styles.instructionNotice}>
                {`A equipe terá ${state.turnDurationSeconds} segundos para responder após tocar no botão abaixo.`}
              </Text>
              <ExpressiveButton
                label="Estou Pronto!"
                variant="primaryJumbo"
                icon="play"
                onPress={actions.handleStartTurn}
              />
            </View>
          </ScrollView>
        </View>
      </FadeThroughView>
    );
  }

  const isAnswered = state.phase === 'answered';
  const currentQuestion = state.currentQuestion;

  return (
    <FadeThroughView>
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom: activeTokens.semantic.space.lg + insets.bottom,
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBarWrap}>
            <ArenaTopBar
              exitLabel="Sair"
              onExit={actions.handleRequestExit}
              rightSlot={
                state.currentTeam?.name ? (
                  <ExpressiveTag
                    label={state.currentTeam.name}
                    tone="action"
                  />
                ) : undefined
              }
            />
          </View>

          <ConfirmModal
            visible={state.confirmingExit}
            title="Deseja encerrar a partida do Quiz Relâmpago?"
            description="O progresso desta rodada será perdido se você sair agora."
            onCancel={actions.handleCancelExit}
            onConfirm={actions.handleConfirmExit}
          />

          <View style={styles.timerWrapper}>
            <ExpressiveTimer
              secondsRemaining={state.secondsRemaining}
              reduceMotion={state.reduceMotion}
            />
          </View>

          {state.inlineError && (
            <FeedbackBanner
              testID="quiz-inline-error-playing"
              message={state.inlineError}
              kind={state.inlineErrorVisualKind ?? 'generic'}
              onDismiss={actions.handleDismissInlineError}
            />
          )}

          {currentQuestion && (
            <QuizQuestionCard
              question={currentQuestion.question}
              progressLabel={`Pergunta ${state.currentQuestionIndex + 1}/${state.totalQuestions}`}
            />
          )}

          <View style={styles.optionsList}>
            {currentQuestion?.options.map((option) => {
              let status: 'default' | 'correct' | 'wrong' = 'default';
              if (isAnswered) {
                if (option.key === currentQuestion.correctKey) {
                  status = 'correct';
                } else if (option.key === state.selectedOptionKey) {
                  status = 'wrong';
                }
              }

              return (
                <QuizOption
                  key={option.key}
                  letter={option.key}
                  text={option.text}
                  status={status}
                  disabled={isAnswered}
                  onPress={() => {
                    void actions.handleSelectOption(option.key);
                  }}
                />
              );
            })}
          </View>
        </ScrollView>

        <QuizAnswerModal
          visible={isAnswered && !state.confirmingExit}
          outcome={state.answerOutcome}
          scoreDelta={state.turnScoreDelta}
          correctOption={state.correctOption}
          explanation={currentQuestion?.explanation}
          isLastQuestion={state.isLastQuestion}
          reduceMotion={state.reduceMotion}
          onNext={actions.handleNextQuestion}
        />
      </View>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, layout } = activeTokens.semantic;
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    padded: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
    },
    stackContent: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      gap: space.md,
    },
    scrollContent: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      gap: space.md,
    },
    fixedFooter: {
      paddingHorizontal: space.md,
      paddingTop: space.sm,
      paddingBottom: space.md,
      backgroundColor: color.surface,
    },
    topBarWrap: {
      marginBottom: space.sm,
    },
    title: {
      fontSize: font.title.size,
      fontFamily: font.title.family,
      color: color.onSurface,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: font.body.size,
      fontFamily: font.body.family,
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
      lineHeight: font.body.lineHeight,
      textAlign: 'center',
    },
    timerWrapper: {
      alignItems: 'center',
      marginVertical: space.xs,
    },
    optionsList: {
      gap: space.sm,
    },
    passTurnScroll: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      gap: space.md,
    },
    passTurnContent: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: space.md,
    },
    packsCard: {
      backgroundColor: activeTokens.component.card.bg,
      borderColor: activeTokens.component.card.border,
      borderWidth: border.thin,
      borderRadius: activeTokens.component.card.radius,
      padding: activeTokens.component.card.padding,
      gap: space.sm,
      width: '100%',
    },
    packsTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    packsCaption: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    passTurnCard: {
      backgroundColor: activeTokens.component.card.bg,
      padding: space.xl,
      borderRadius: activeTokens.component.card.radius,
      alignItems: 'center',
      borderWidth: border.thin,
      borderColor: activeTokens.component.card.border,
      gap: space.sm,
      width: '100%',
    },
    avatarTeam: {
      width: space['3xl'],
      height: space['3xl'],
      borderRadius: radius.full,
      backgroundColor: color.actionContainer,
      justifyContent: 'center',
      alignItems: 'center',
    },
    passTurnSubtitle: {
      fontSize: font.subtitle.size,
      fontFamily: font.subtitle.family,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurfaceMuted,
    },
    passTurnTeamName: {
      fontSize: font.title.size,
      fontFamily: font.title.family,
      color: color.onSurface,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      textAlign: 'center',
    },
    passTurnScore: {
      fontSize: font.body.size,
      fontFamily: font.body.family,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    instructionNotice: {
      fontSize: font.body.size,
      fontFamily: font.body.family,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
      paddingHorizontal: space.md,
    },
    finishedHeader: {
      alignItems: 'center',
      gap: space.sm,
      marginVertical: space.md,
    },
    trophyCircle: {
      width: space['3xl'],
      height: space['3xl'],
      borderRadius: radius.full,
      backgroundColor: color.highlight,
      justifyContent: 'center',
      alignItems: 'center',
    },
    settingsCard: {
      width: '100%',
      backgroundColor: activeTokens.component.card.bg,
      borderColor: activeTokens.component.card.border,
      borderWidth: border.thin,
      borderRadius: activeTokens.component.card.radius,
      padding: activeTokens.component.card.padding,
      gap: space.sm,
    },
    settingsTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    settingsLabel: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurfaceMuted,
    },
    settingsNotice: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
  });
};

export default QuizScreen;
