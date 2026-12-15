import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/view/components/appHeader';
import { ConfirmModal } from '@/view/components/confirmModal';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { RankingTeamRow } from '@/view/components/rankingTeamRow';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import { useTheme, type AppTokens } from '@/view/theme';
import { useScoreboardViewModel } from '@/viewmodel/useScoreboardViewModel';

export const ScoreboardScreen = () => {
  const [state, actions] = useScoreboardViewModel();
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  // Estado de carregamento dentro da área de conteúdo: a barra inferior
  // fica montada e o texto só aparece se a leitura passar de 300 ms (#114).
  const loadingFallback = (
    <View
      style={styles.centerScreen}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando Placar e Ranking do Encontro"
    >
      <Text
        allowFontScaling
        maxFontSizeMultiplier={maxScale}
        style={styles.title}
      >
        Calculando o Ranking do Encontro...
      </Text>
    </View>
  );

  if (state.error) {
    return (
      <View style={styles.root}>
        <FadeThroughView ready={!state.loading} fallback={loadingFallback}>
          <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <AppHeader />
            <ErrorStateCard
              testID="scoreboard-error-card"
              title="Não conseguimos carregar o placar"
              description={state.error}
              kind={state.errorVisualKind ?? 'generic'}
              onRetry={() => {
                void actions.handleRetry();
              }}
              secondaryActionLabel="Escolher Jogo"
              secondaryActionIcon="gamepad-variant"
              onSecondaryAction={actions.handleChooseAnotherGame}
            />
          </ScrollView>
        </FadeThroughView>

        <ShortNavigationBar
          activeKey="scoreboard"
          onSelect={actions.handleSelectNav}
        />
      </View>
    );
  }

  if (state.teams.length === 0) {
    return (
      <View style={styles.root}>
        <FadeThroughView ready={!state.loading} fallback={loadingFallback}>
          <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <AppHeader />
            <EmptyStateCard
              title="Nenhuma Equipe no Placar"
              description="Cadastre equipes e jogue uma rodada para visualizar o Ranking do Encontro."
              badgeLabel="0 equipes"
              icon="account-group-outline"
            />
            <ExpressiveButton
              label="Escolher Jogo"
              variant="primaryJumbo"
              icon="gamepad-variant"
              onPress={actions.handleChooseAnotherGame}
            />
          </ScrollView>
        </FadeThroughView>

        <ShortNavigationBar
          activeKey="scoreboard"
          onSelect={actions.handleSelectNav}
        />
      </View>
    );
  }

  const teamsCountLabel =
    state.teams.length === 1 ? '1 equipe' : `${state.teams.length} equipes`;
  const summaryStatus = state.leaderTeam
    ? null
    : state.totalPoints > 0
      ? 'Empate na liderança'
      : 'Jogue uma dinâmica para começar a pontuar';

  return (
    <View style={styles.root}>
      <FadeThroughView ready={!state.loading} fallback={loadingFallback}>
        <ScrollView
          style={styles.screen}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topSection}>
            <AppHeader />

            <View style={styles.header}>
              <View style={styles.trophyBadge}>
                <MaterialCommunityIcons
                  name="trophy-award"
                  size={activeTokens.semantic.icon.lg}
                  color={activeTokens.semantic.color.onHighlight}
                />
              </View>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                accessibilityRole="header"
                style={styles.title}
              >
                Ranking do Encontro
              </Text>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.subtitle}
              >
                Pontuação oficial das dinâmicas de hoje!
              </Text>
            </View>

            {state.actionError ? (
              <FeedbackBanner
                testID="scoreboard-action-error-banner"
                message={state.actionError}
                kind={state.actionErrorKind ?? 'generic'}
                onDismiss={actions.handleDismissActionError}
                primaryActionLabel="Tentar novamente"
                onPrimaryAction={() => {
                  void actions.handleResetScoreboard();
                }}
              />
            ) : null}

            <View style={styles.summaryCard}>
              <Text allowFontScaling style={styles.summaryMetric}>
                {`${teamsCountLabel} · ${state.totalPoints} pts no encontro`}
              </Text>
              {summaryStatus ? (
                <Text allowFontScaling style={styles.summaryStatus}>
                  {summaryStatus}
                </Text>
              ) : null}
            </View>

            <View style={styles.list}>
              {state.teams.map((team, index) => {
                const isLeader = state.leaderTeam?.id === team.id;
                return (
                  <RankingTeamRow
                    key={team.id}
                    position={index + 1}
                    teamName={team.name}
                    score={team.score}
                    isLeader={isLeader}
                    maxScore={state.teams[0]?.score ?? 0}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.actions}>
            <ExpressiveButton
              label="Escolher Outro Jogo"
              icon="gamepad-variant"
              variant="primaryJumbo"
              onPress={actions.handleChooseAnotherGame}
            />
            <ExpressiveButton
              label="Zerar Placar do PG"
              icon="refresh"
              variant="outlined"
              disabled={state.totalPoints === 0}
              onPress={actions.handleRequestReset}
            />
          </View>

          <ConfirmModal
            visible={state.confirmingReset}
            title="Zerar o placar do PG?"
            description="Todas as equipes voltam a 0 pts. Essa ação não pode ser desfeita."
            cancelLabel="Cancelar"
            confirmLabel="Confirmar e Zerar"
            confirmIcon="refresh"
            icon="refresh"
            onCancel={actions.handleCancelReset}
            onConfirm={() => {
              void actions.handleResetScoreboard();
            }}
          />
        </ScrollView>
      </FadeThroughView>

      <ShortNavigationBar
        activeKey="scoreboard"
        onSelect={actions.handleSelectNav}
      />
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, layout } = activeTokens.semantic;
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: color.surface,
    },
    screen: {
      flex: 1,
    },
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      justifyContent: 'center',
      gap: space.md,
    },
    scrollContent: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: space.md,
      paddingTop: space.md,
      paddingBottom: space['3xl'],
      gap: space.xl,
    },
    topSection: {
      gap: space.lg,
    },
    header: {
      alignItems: 'center',
      gap: space.sm,
      paddingVertical: space.sm,
    },
    summaryCard: {
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.lg,
      paddingVertical: space.md,
      paddingHorizontal: space.lg,
      alignItems: 'center',
      gap: space.xs,
    },
    summaryMetric: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    summaryStatus: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    trophyBadge: {
      width: space['3xl'],
      height: space['3xl'],
      borderRadius: radius.full,
      backgroundColor: color.highlight,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: space.xs,
    },
    title: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    subtitle: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    list: {
      gap: space.sm,
    },
    actions: {
      gap: space.md,
      paddingTop: space.md,
    },
  });
};

export default ScoreboardScreen;
