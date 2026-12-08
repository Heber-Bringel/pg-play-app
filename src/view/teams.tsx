import React, { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/view/components/appHeader';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import { useTheme, type AppTokens } from '@/view/theme';
import { useTeamsViewModel } from '@/viewmodel/useTeamsViewModel';
import type { Team } from '@/model/entities/team';

export const TeamsScreen = () => {
  const [state, actions] = useTeamsViewModel();
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  // Estado de carregamento dentro da área de conteúdo: a barra inferior
  // fica montada e o texto só aparece se a leitura passar de 300 ms (#114).
  const loadingFallback = (
    <View
      style={styles.centerScreen}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando Equipes da Sessão"
    >
      <Text allowFontScaling style={styles.title}>
        Carregando equipes do Pequeno Grupo...
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FadeThroughView ready={!state.loading} fallback={loadingFallback}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior="padding"
        >
          <ScrollView
            style={styles.fill}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            <AppHeader />

            <View style={styles.header}>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                accessibilityRole="header"
                style={styles.title}
              >
                Equipes do Encontro
              </Text>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.subtitle}
              >
                Cadastre de 2 a 6 equipes para pontuar nas dinâmicas.
              </Text>
            </View>

            {state.error && !(state.loadFailed && state.teams.length === 0) ? (
              <FeedbackBanner
                testID="teams-error-banner"
                message={state.error}
                kind={state.errorVisualKind ?? 'generic'}
                onDismiss={actions.clearError}
                primaryActionLabel={
                  state.loadFailed ? 'Tentar novamente' : undefined
                }
                onPrimaryAction={
                  state.loadFailed
                    ? () => {
                        void actions.handleRetry();
                      }
                    : undefined
                }
              />
            ) : null}

            <View style={styles.formCard}>
              <ExpressiveTextField
                testID="team-name-input"
                label="Nome da Equipe"
                placeholder="Ex.: Tribo de Judá"
                value={state.newTeamName}
                onChangeText={actions.setNewTeamName}
                onSubmitEditing={() => {
                  void actions.handleAddTeam();
                }}
                maxLength={20}
                errorText={state.errorMessage ?? undefined}
                helperText={
                  state.teams.length >= 6
                    ? 'Limite máximo de 6 equipes atingido'
                    : 'Mínimo de 2 letras e máximo de 20 caracteres'
                }
                icon="account-multiple-plus"
                disabled={state.teams.length >= 6}
              />

              <ExpressiveButton
                label="Adicionar Equipe"
                variant="tonal"
                icon="plus"
                disabled={
                  state.teams.length >= 6 || state.newTeamName.trim().length === 0
                }
                onPress={() => {
                  void actions.handleAddTeam();
                }}
              />
            </View>

            <View style={styles.listSection}>
              <View style={styles.listHeader}>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                  accessibilityRole="header"
                  style={styles.sectionTitle}
                >
                  Equipes Cadastradas
                </Text>
                <ExpressiveTag
                  label={`${state.teams.length}/6`}
                  tone="action"
                  accessibilityLabel={`${state.teams.length} de 6 equipes cadastradas`}
                />
              </View>

              {state.loadFailed && state.teams.length === 0 ? (
                <ErrorStateCard
                  testID="teams-error-card"
                  title="Não conseguimos carregar as equipes"
                  description={
                    state.error ??
                    'Não foi possível ler as equipes salvas neste aparelho. Tente novamente.'
                  }
                  kind={state.errorVisualKind ?? 'storage'}
                  onRetry={() => {
                    void actions.handleRetry();
                  }}
                />
              ) : state.teams.length === 0 ? (
                <EmptyStateCard
                  title="Nenhuma equipe cadastrada ainda"
                  description="Adicione pelo menos 2 equipes acima para liberar a escolha de jogos."
                  icon="account-group-outline"
                />
              ) : (
                state.teams.map((team: Team, index: number) => (
                  <View key={team.id} style={styles.teamCard}>
                    <View style={styles.teamInfo}>
                      <View style={styles.avatarCircle}>
                        <Text allowFontScaling style={styles.avatarText}>
                          {index + 1}
                        </Text>
                      </View>
                      <View style={styles.teamTextWrapper}>
                        <Text allowFontScaling style={styles.teamName}>
                          {team.name}
                        </Text>
                        <Text allowFontScaling style={styles.teamScore}>
                          {`${team.score} pts acumulados`}
                        </Text>
                      </View>
                    </View>

                    <ExpressiveButton
                      variant="icon"
                      tone="danger"
                      icon="trash-can-outline"
                      accessibilityLabel={`Remover equipe ${team.name}`}
                      onPress={() => {
                        void actions.handleRemoveTeam(team.id);
                      }}
                    />
                  </View>
                ))
              )}
            </View>

            <View style={styles.footerSection}>
              <ExpressiveButton
                label="Escolher Jogo"
                variant="primaryJumbo"
                icon="gamepad-variant"
                disabled={!state.canStartRound}
                onPress={actions.handleStartRound}
              />
              {!state.canStartRound && (
                <Text allowFontScaling style={styles.helperNotice}>
                  Cadastre pelo menos 2 equipes para habilitar a partida.
                </Text>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </FadeThroughView>

      <ShortNavigationBar
        activeKey="teams"
        onSelect={actions.handleSelectNav}
      />
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, layout } = activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: color.surface,
    },
    fill: {
      flex: 1,
    },
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scrollContent: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: space.md,
      paddingTop: space.md,
      paddingBottom: space.xl,
      gap: space.md,
    },
    header: {
      gap: space.xs,
    },
    title: {
      fontSize: font.title.size,
      fontFamily: font.title.family,
      color: color.onSurface,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
    },
    subtitle: {
      fontSize: font.body.size,
      fontFamily: font.body.family,
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
      lineHeight: font.body.lineHeight,
    },
    formCard: {
      backgroundColor: card.bg,
      padding: card.padding,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.border,
      gap: space.sm,
    },
    listSection: {
      gap: space.sm,
    },
    listHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
    },
    sectionTitle: {
      fontSize: font.subtitle.size,
      fontFamily: font.subtitle.family,
      color: color.onSurface,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    teamCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.border,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      minHeight: space.container,
    },
    teamInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    avatarCircle: {
      width: space.xl,
      height: space.xl,
      borderRadius: radius.full,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onActionContainer,
    },
    teamTextWrapper: {
      flex: 1,
    },
    teamName: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    teamScore: {
      fontSize: font.tag.size,
      fontFamily: font.tag.family,
      fontWeight: font.tag.weight,
      color: color.onSurfaceMuted,
      lineHeight: font.tag.lineHeight,
    },
    footerSection: {
      marginTop: space.sm,
      gap: space.xs,
    },
    helperNotice: {
      fontSize: font.body.size,
      fontFamily: font.body.family,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
  });
};

export default TeamsScreen;
