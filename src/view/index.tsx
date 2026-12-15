import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/view/components/appHeader';
import { ConfirmModal } from '@/view/components/confirmModal';
import { EncounterPodium } from '@/view/components/encounterPodium';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { WelcomeSplashOverlay } from '@/view/components/welcomeSplashOverlay';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import { useWelcomeViewModel } from '@/viewmodel/useWelcomeViewModel';

const WelcomeScreen = () => {
  const [state, actions] = useWelcomeViewModel();
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  return (
    <View style={styles.root}>
      <FadeThroughView
        // Depois do splash de abertura e com os dados prontos (#100/#114).
        ready={!state.splashVisible && !state.loading}
        fallback={
          <View
            style={[
              styles.centerCard,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
            accessibilityRole="progressbar"
            accessibilityLabel="Carregando Painel do Encontro"
          >
            <Text allowFontScaling style={styles.loadingText}>
              Preparando o Painel do Encontro...
            </Text>
          </View>
        }
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                activeTokens.semantic.space.lg + insets.bottom,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <AppHeader />

          {/* Saudação fixa (spec 082): sem bom dia/boa noite para não depender
              do relógio do aparelho nem mudar de texto entre encontros. */}
          <View style={styles.greetingBlock}>
            <Text allowFontScaling style={styles.greetingTitle}>
              Boas-vindas ao PG!
            </Text>
            <Text allowFontScaling style={styles.greetingSubtitle}>
              Tudo pronto para abrir o encontro.
            </Text>
          </View>

          {state.error ? (
            <View style={styles.errorBlock}>
              <ErrorStateCard
                testID="welcome-error-card"
                title="Não conseguimos carregar o encontro"
                description={state.error}
                kind={state.errorVisualKind ?? 'generic'}
                onRetry={() => {
                  void actions.handleRetry();
                }}
              />
            </View>
          ) : state.teams.length === 0 ? (
            <View style={styles.emptySection}>
              <Text allowFontScaling style={styles.sectionTitle}>
                Ranking do Encontro
              </Text>
              <View style={styles.emptyOuterCard}>
                <View style={styles.emptyInnerBox}>
                  <View style={styles.emptyIconCircle}>
                    <MaterialCommunityIcons
                      name="account-group"
                      size={activeTokens.semantic.icon.lg}
                      color={activeTokens.semantic.color.onActionContainer}
                    />
                  </View>
                  <Text allowFontScaling style={styles.emptyTitle}>
                    Monte as equipes do encontro
                  </Text>
                  <Text allowFontScaling style={styles.emptyDescription}>
                    Cadastre de 2 a 6 equipes para acompanhar o pódio ao vivo entre
                    as dinâmicas.
                  </Text>
                </View>
                <ExpressiveButton
                  label="Cadastrar Equipes"
                  variant="tonal"
                  icon="plus"
                  onPress={actions.handleOpenTeams}
                />
              </View>
            </View>
          ) : (
            <View style={styles.errorBlock}>
              {state.actionError ? (
                <FeedbackBanner
                  testID="welcome-action-error-banner"
                  message={state.actionError}
                  kind={state.actionErrorKind ?? 'generic'}
                  onDismiss={actions.handleDismissActionError}
                  primaryActionLabel="Tentar novamente"
                  onPrimaryAction={() => {
                    void actions.handleResetScoreboard();
                  }}
                />
              ) : null}
              <EncounterPodium
                teams={state.podiumTeams}
                totalPoints={state.totalPoints}
                onOpenScoreboard={actions.handleOpenScoreboard}
                onRequestReset={actions.handleRequestReset}
              />
            </View>
          )}

          <View style={styles.ctaGroup}>
            <ExpressiveButton
              label="Iniciar Jogos"
              variant="primaryJumbo"
              icon="play-circle"
              onPress={actions.handleStartGames}
            />
            <ExpressiveButton
              label="Sala Multiplayer (PIN)"
              variant="tonal"
              icon="cellphone-link"
              onPress={actions.handleOpenMultiplayer}
            />
          </View>
        </ScrollView>
      </FadeThroughView>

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

      <WelcomeSplashOverlay
        visible={state.splashVisible}
        onFinish={actions.handleDismissSplash}
      />
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, layout } = activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: color.surface,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.md,
      paddingTop: space.md,
      paddingBottom: space.lg,
      gap: space.lg,
    },
    centerCard: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.lg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    greetingBlock: {
      gap: space.xs,
    },
    greetingTitle: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
      color: color.onSurface,
    },
    greetingSubtitle: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    loadingText: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    errorBlock: {
      gap: space.md,
    },
    emptySection: {
      gap: space.md,
      alignItems: 'center',
    },
    sectionTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    emptyOuterCard: {
      width: '100%',
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.md,
    },
    emptyInnerBox: {
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.lg,
      paddingHorizontal: space.md,
      paddingVertical: space.lg,
      alignItems: 'center',
      gap: space.sm,
    },
    emptyIconCircle: {
      width: space.container,
      height: space.container,
      borderRadius: radius.full,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    emptyDescription: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    ctaGroup: {
      gap: space.sm,
    },
  });
};

export default WelcomeScreen;
