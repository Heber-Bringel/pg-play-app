import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { GameModalityFilter } from '@/model/entities/minigame';
import { AppHeader } from '@/view/components/appHeader';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { GameCard } from '@/view/components/gameCard';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import { useTheme, type AppTokens } from '@/view/theme';
import { useHubViewModel } from '@/viewmodel/useHubViewModel';

type ModalityOption = {
  value: GameModalityFilter;
  label: string;
  iconName: keyof typeof MaterialCommunityIcons.glyphMap;
};

const MODALITY_OPTIONS: ModalityOption[] = [
  { value: 'Todos', label: 'Todos', iconName: 'apps' },
  { value: '1 Celular', label: '1 Celular', iconName: 'cellphone' },
  {
    value: 'Multi-Celular',
    label: 'Multi-Celular',
    iconName: 'cellphone-link',
  },
];

export const HubScreen = () => {
  const [state, actions] = useHubViewModel();
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const maxScale = activeTokens.semantic.typography.maxScale;

  // Estado de carregamento dentro da área de conteúdo: a barra inferior
  // fica montada e o texto só aparece se a leitura passar de 300 ms (#114).
  const loadingFallback = (
    <View
      style={styles.centerScreen}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando Catálogo de Jogos do PG"
    >
      <Text
        allowFontScaling
        maxFontSizeMultiplier={maxScale}
        style={styles.loadingTitle}
      >
        Carregando Jogos do PG...
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FadeThroughView ready={!state.loading} fallback={loadingFallback}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <AppHeader />

          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            accessibilityRole="header"
            style={styles.pageTitle}
          >
            Jogos do Encontro
          </Text>

          {state.error ? (
            <ErrorStateCard
              testID="hub-error-card"
              title="Não conseguimos carregar os jogos"
              description={state.error}
              kind={state.errorVisualKind ?? 'generic'}
              onRetry={() => {
                void actions.handleRetry();
              }}
            />
          ) : (
            <>
              <View style={styles.chipsRow}>
                {MODALITY_OPTIONS.map((option) => {
                  const selected = state.selectedModality === option.value;
                  return (
                    <ExpressiveChip
                      key={option.value}
                      label={option.label}
                      icon={selected ? 'check-circle' : option.iconName}
                      selected={selected}
                      accessibilityLabel={`Filtrar por ${option.label}`}
                      onPress={() => {
                        void actions.setSelectedModality(option.value);
                      }}
                    />
                  );
                })}
              </View>

              {state.filterError ? (
                <FeedbackBanner
                  testID="hub-filter-error-banner"
                  message={state.filterError}
                  onDismiss={actions.handleDismissFilterError}
                />
              ) : null}

              {state.games.length === 0 ? (
                <EmptyStateCard
                  title="Nenhum minigame encontrado"
                  description="Nenhum jogo disponível para esta modalidade."
                  icon="magnify-close"
                  action={
                    <ExpressiveButton
                      label="Limpar filtros"
                      variant="tonal"
                      icon="filter-remove"
                      onPress={() => {
                        void actions.handleClearFilters();
                      }}
                    />
                  }
                />
              ) : (
                <View style={styles.gamesList}>
                  {state.games.map((game) => (
                    <GameCard
                      key={game.id}
                      title={game.title}
                      description={game.description}
                      playersTag={game.playersTag}
                      icon={game.icon}
                      disabled={!game.available}
                      onPress={
                        game.available
                          ? () => actions.handleSelectGame(game)
                          : undefined
                      }
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </FadeThroughView>

      <ShortNavigationBar
        activeKey="games"
        onSelect={actions.handleSelectNav}
      />
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, layout } = activeTokens.semantic;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: color.surface,
    },
    scroll: {
      flex: 1,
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
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      justifyContent: 'center',
      gap: space.md,
    },
    loadingTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    pageTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    gamesList: {
      gap: space.md,
    },
  });
};

export default HubScreen;
