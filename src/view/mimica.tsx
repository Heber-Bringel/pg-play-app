import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ConfirmModal } from '@/view/components/confirmModal';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { FeedbackBurst } from '@/view/components/feedbackBurst';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { useAppBackgroundPause } from '@/view/components/useAppBackgroundPause';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  ALL_MIMICA_CATEGORIES,
  MIMICA_FEEDBACK_DURATION_MS,
  useMimicaViewModel,
  type MimicaDurationOption,
  type MimicaFeedback,
} from '@/viewmodel/useMimicaViewModel';

const formatPoints = (points: number): string =>
  points >= 0 ? `+${points}` : `${points}`;

const describeFeedback = (feedback: MimicaFeedback) => {
  const points = Math.abs(feedback.pointsDelta);
  const unit = points === 1 ? 'ponto' : 'pontos';
  if (feedback.outcome === 'hit') {
    return {
      label: `ACERTOU! ${formatPoints(feedback.pointsDelta)} pts`,
      accessibilityLabel: `Acertou! Mais ${points} ${unit}`,
      icon: 'check-circle' as const,
      tone: 'success' as const,
    };
  }
  return {
    label:
      feedback.pointsDelta === 0
        ? 'PULOU'
        : `PULOU ${formatPoints(feedback.pointsDelta)} pts`,
    accessibilityLabel:
      feedback.pointsDelta === 0
        ? 'Pulou a palavra'
        : `Pulou a palavra. Menos ${points} ${unit}`,
    icon: 'skip-next' as const,
    tone: 'highlight' as const,
  };
};

const MIMICA_DURATIONS: MimicaDurationOption[] = [45, 60, 90];
const MIMICA_ROUNDS = [1, 2, 3, 4, 5];

export const MimicaScreen = () => {
  const [state, actions] = useMimicaViewModel();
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
    !state.loading &&
      !state.error &&
      state.phase === 'playing' &&
      !state.confirmingExit,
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
          <View style={styles.scroll}>
            <View
              style={[
                styles.screen,
                {
                  paddingBottom:
                    activeTokens.semantic.space.lg + insets.bottom,
                },
              ]}
              accessibilityRole="progressbar"
              accessibilityLabel="Carregando Arena de Mímica Expressiva"
            >
              <Text allowFontScaling style={styles.titleText}>
                Preparando a Arena de Mímica...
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
        <View style={styles.scroll}>
          <View
            style={[
              styles.screen,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <ErrorStateCard
              testID="mimica-error-card"
              title="Não conseguimos carregar a Mímica"
              description={state.error}
              kind={state.errorVisualKind ?? 'generic'}
              onRetry={() => {
                void actions.handleRetry();
              }}
              secondaryActionLabel="Voltar aos Jogos"
              onSecondaryAction={actions.handleConfirmExit}
            />
          </View>
        </View>
      </FadeThroughView>
    );
  }

  if (state.teams.length < 2) {
    return (
      <FadeThroughView>
        <View style={styles.scroll}>
          <View
            style={[
              styles.screen,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <EmptyStateCard
              title="Equipes Insuficientes"
              description="Cadastre pelo menos 2 equipes para iniciar uma partida de Mímica Expressiva."
              badgeLabel="Mínimo 2 equipes"
              tone="warning"
              icon="account-multiple-plus"
            />
            <ExpressiveButton
              label="Cadastrar Equipes"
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
          </View>
        </View>
      </FadeThroughView>
    );
  }

  const teamName = state.currentTeam?.name ?? 'Equipe';
  const teamScore = state.currentTeam?.score ?? 0;

  return (
    <FadeThroughView>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.screen,
          {
            paddingBottom: activeTokens.semantic.space.lg + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ArenaTopBar
          exitLabel="Sair"
          onExit={actions.handleRequestExit}
          rightSlot={
            <ExpressiveTag
              label={`Rodada ${state.currentRound}/${state.totalRounds}`}
              tone="neutral"
            />
          }
        />

        <ConfirmModal
          visible={state.confirmingExit}
          title="Deseja encerrar a partida de Mímica?"
          description="O progresso desta rodada será encerrado para o grupo."
          onCancel={actions.handleCancelExit}
          onConfirm={actions.handleConfirmExit}
        />

        <View
          style={styles.teamHeader}
          accessible
          accessibilityLabel={`Vez da equipe ${teamName}, ${teamScore} pontos`}
          accessibilityLiveRegion="polite"
        >
          <View style={styles.teamInfo}>
            <Text allowFontScaling style={styles.teamCaption}>
              Vez da equipe
            </Text>
            <Text allowFontScaling numberOfLines={2} style={styles.teamLabel}>
              {teamName}
            </Text>
          </View>
          <Text allowFontScaling numberOfLines={1} style={styles.scoreLabel}>
            {`${teamScore} pts`}
          </Text>
        </View>

        {state.phase === 'pass-turn' && state.preGameStep !== null && (
          <View style={styles.phaseContainer}>
            <TurnCountdownOverlay
              step={state.preGameStep}
              title={`Vez da equipe ${teamName}, vamos lá!`}
              reduceMotion={state.reduceMotion}
            />
          </View>
        )}

        {state.phase === 'pass-turn' && state.preGameStep === null && (
          <View style={styles.phaseContainer}>
            {state.currentRound === 1 && state.currentTeamIndex === 0 && (
              <View style={styles.packsCard}>
                <Text allowFontScaling style={styles.packsTitle}>
                  Pacotes de Conteúdo
                </Text>
                <Text allowFontScaling style={styles.packsCaption}>
                  Toque nos chips para combinar os temas desta partida (mínimo 1 pacote).
                </Text>
                <View style={styles.chipsWrap}>
                  {ALL_MIMICA_CATEGORIES.map((category) => {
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
                    testID="mimica-category-warning"
                    tone="warning"
                    kind="validation"
                    message={state.categoryWarning}
                    onDismiss={actions.handleDismissCategoryWarning}
                  />
                )}
              </View>
            )}
            {state.inlineError && (
              <FeedbackBanner
                testID="mimica-inline-error"
                message={state.inlineError}
                kind={state.inlineErrorVisualKind ?? 'generic'}
                onDismiss={actions.handleDismissInlineError}
              />
            )}
            <StatusBannerCard
              title="Passe o celular ao representante"
              description="A palavra secreta só aparecerá após tocar no botão abaixo!"
              badgeLabel={`${state.turnDurationSeconds}s por turno`}
              tone="info"
              icon="drama-masks"
            />
            {state.currentRound === 1 && state.currentTeamIndex === 0 ? (
              <View style={styles.settingsCard}>
                <Text allowFontScaling style={styles.settingsTitle}>
                  Regras da Partida
                </Text>
                <Text allowFontScaling style={styles.settingsLabel}>
                  Tempo por turno
                </Text>
                <View style={styles.chipRow}>
                  {MIMICA_DURATIONS.map((seconds) => {
                    const isSelected = state.turnDurationSeconds === seconds;
                    return (
                      <ExpressiveChip
                        key={seconds}
                        label={`${seconds}s`}
                        icon={isSelected ? 'check' : undefined}
                        accessibilityLabel={`${seconds} segundos por turno`}
                        selected={isSelected}
                        onPress={() => actions.handleSelectDuration(seconds)}
                      />
                    );
                  })}
                </View>
                <Text allowFontScaling style={styles.settingsLabel}>
                  Rodadas
                </Text>
                <View style={styles.chipRow}>
                  {MIMICA_ROUNDS.map((rounds) => {
                    const isSelected = state.totalRounds === rounds;
                    return (
                      <ExpressiveChip
                        key={rounds}
                        label={`${rounds}`}
                        icon={isSelected ? 'check' : undefined}
                        accessibilityLabel={`${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'}`}
                        selected={isSelected}
                        onPress={() => actions.handleSelectRounds(rounds)}
                      />
                    );
                  })}
                </View>
              </View>
            ) : null}
            <ExpressiveButton
              label="Estou Pronto!"
              variant="primaryJumbo"
              icon="play"
              onPress={actions.handleStartTurn}
            />
          </View>
        )}

        {state.phase === 'playing' && (
          <View style={styles.playingContainer}>
            <ExpressiveTimer
              secondsRemaining={state.secondsRemaining}
              reduceMotion={state.reduceMotion}
            />

            <View style={styles.wordStage}>
              <View
                style={[
                  styles.wordCard,
                  state.lastFeedback?.outcome === 'hit' ? styles.wordCardHit : null,
                  state.lastFeedback?.outcome === 'skip' ? styles.wordCardSkip : null,
                ]}
                accessible
                accessibilityLabel={
                  state.wordVisible && state.currentCard
                    ? `Palavra secreta: ${state.currentCard.word}. Categoria: ${state.currentCard.category}`
                    : 'Palavra secreta escondida do grupo'
                }
              >
                <ExpressiveTag
                  label={state.currentCard?.category ?? 'Misto'}
                  tone="secondary"
                />
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                  style={styles.secretWord}
                >
                  {state.wordVisible && state.currentCard
                    ? state.currentCard.word
                    : 'Palavra escondida'}
                </Text>
              </View>

              {state.lastFeedback ? (
                <FeedbackBurst
                  key={state.lastFeedback.seq}
                  triggerKey={state.lastFeedback.seq}
                  durationMs={MIMICA_FEEDBACK_DURATION_MS}
                  reduceMotion={state.reduceMotion}
                  {...describeFeedback(state.lastFeedback)}
                />
              ) : null}
            </View>

            <ExpressiveButton
              label={state.wordVisible ? 'Esconder do Grupo' : 'Revelar Palavra'}
              variant="tonal"
              icon={state.wordVisible ? 'eye-off' : 'eye'}
              onPress={actions.handleToggleWordVisibility}
            />

            {state.inlineError && (
              <FeedbackBanner
                testID="mimica-inline-error-playing"
                message={state.inlineError}
                kind={state.inlineErrorVisualKind ?? 'generic'}
                onDismiss={actions.handleDismissInlineError}
              />
            )}

            <View style={styles.actionGroup}>
              <ExpressiveButton
                label="Acertaram! (+20 pts)"
                variant="successJumbo"
                icon="check"
                onPress={() => {
                  void actions.handleHit();
                }}
              />
              <ExpressiveButton
                label="Pular (-5 pts)"
                variant="secondary"
                icon="skip-next"
                onPress={() => {
                  void actions.handleSkip();
                }}
              />
            </View>
          </View>
        )}

        {state.phase === 'turn-summary' && (
          <View style={styles.phaseContainer} accessibilityLiveRegion="assertive">
            <StatusBannerCard
              title={`Fim do Turno — ${teamName}`}
              description={`Acertos: ${state.turnHits} | Pulos: ${state.turnSkips} | Saldo do turno: ${
                state.turnPointsDelta >= 0 ? `+${state.turnPointsDelta}` : state.turnPointsDelta
              } pts`}
              badgeLabel={`Total: ${teamScore} pts`}
              tone="neutral"
              icon="timer-outline"
            />
            <ExpressiveButton
              label={state.isLastTurn ? 'Ver Resultado' : 'Próxima Equipe'}
              variant="primaryJumbo"
              icon={state.isLastTurn ? 'flag-checkered' : 'play'}
              onPress={actions.handleNextTurn}
            />
          </View>
        )}

        {state.phase === 'finished' && (
          <View style={styles.phaseContainer} accessibilityLiveRegion="polite">
            <StatusBannerCard
              title="Partida de Mímica Concluída!"
              description="Todas as rodadas ou palavras do pacote atual foram finalizadas. Confira a classificação geral do PG!"
              badgeLabel="Concluído"
              tone="success"
              icon="party-popper"
            />
            <ExpressiveButton
              label="Ir para o Placar Final"
              variant="primaryJumbo"
              icon="trophy"
              onPress={actions.handleGoToScoreboard}
            />
          </View>
        )}
      </ScrollView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    scroll: {
      flex: 1,
    },
    screen: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      gap: space.md,
    },
    teamHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.md,
      backgroundColor: color.actionContainer,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.lg,
    },
    teamInfo: {
      flex: 1,
    },
    teamCaption: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: color.onActionContainer,
    },
    teamLabel: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onActionContainer,
    },
    scoreLabel: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onActionContainer,
      flexShrink: 0,
    },
    phaseContainer: {
      flex: 1,
      gap: space.md,
      justifyContent: 'center',
    },
    playingContainer: {
      flex: 1,
      gap: space.md,
      justifyContent: 'flex-start',
    },
    packsCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.sm,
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
    wordCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      elevation: elevation.card,
      alignItems: 'center',
      gap: space.sm,
    },
    wordStage: {
      position: 'relative',
    },
    wordCardHit: {
      backgroundColor: card.bgSuccess,
      borderColor: card.borderSuccess,
      borderWidth: border.focus,
    },
    wordCardSkip: {
      backgroundColor: card.bgHighlight,
      borderColor: card.borderHighlight,
      borderWidth: border.focus,
    },
    secretWord: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    actionGroup: {
      gap: space.sm,
    },
    titleText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    settingsCard: {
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
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
  });
};

export default MimicaScreen;
