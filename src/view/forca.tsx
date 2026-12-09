import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ConfirmModal } from '@/view/components/confirmModal';
import { EmptyStateCard } from '@/view/components/emptyStateCard';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ForcaPlaySection } from '@/view/components/forcaPlaySection';
import { ForcaResultSection } from '@/view/components/forcaResultSection';
import { ForcaSetupSection } from '@/view/components/forcaSetupSection';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  ALL_FORCA_CATEGORIES,
  DIFFICULTY_CHIPS,
  normalizeChar,
  useForcaViewModel,
  type ForcaAttemptsOption,
  type MaskedLetter,
} from '@/viewmodel/useForcaViewModel';

const FORCA_ATTEMPTS: ForcaAttemptsOption[] = [5, 6, 8];
const FORCA_ROUNDS = [1, 2, 3, 4, 5];

const ALL_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F',
  'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R',
  'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

const getTeamInitial = (name: string): string => {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length >= 2 && words[0].toLowerCase() === 'equipe') {
    return words[1].charAt(0).toUpperCase();
  }
  return (words[0] ?? 'E').charAt(0).toUpperCase();
};

export const ForcaScreen = () => {
  const [state, actions] = useForcaViewModel();
  useReduceMotion(actions.handleSetReduceMotion);
  useHardwareBackGuard(
    !state.loading &&
      !state.error &&
      state.phase !== 'setup' &&
      state.phase !== 'finished' &&
      !state.confirmingExit,
    actions.handleRequestExit
  );
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { width } = useWindowDimensions();

  const availableWidth =
    Math.min(width, activeTokens.semantic.layout.maxContentWidth) -
    activeTokens.semantic.space.md * 2;
  const keyUnitWidth =
    activeTokens.component.key.size + activeTokens.semantic.space.sm;
  const keysPerRow = Math.max(
    1,
    Math.floor((availableWidth + activeTokens.semantic.space.sm) / keyUnitWidth)
  );

  const keyboardRows = useMemo(() => {
    const rows: string[][] = [];
    for (let i = 0; i < ALL_LETTERS.length; i += keysPerRow) {
      rows.push(ALL_LETTERS.slice(i, i + keysPerRow));
    }
    return rows;
  }, [keysPerRow]);

  const wordGroups = useMemo(() => {
    const groups: { letter: MaskedLetter; index: number }[][] = [];
    let currentGroup: { letter: MaskedLetter; index: number }[] = [];
    state.maskedWord.forEach((letter, index) => {
      if (letter.original === ' ') {
        if (currentGroup.length > 0) {
          groups.push(currentGroup);
          currentGroup = [];
        }
      } else {
        currentGroup.push({ letter, index });
      }
    });
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }
    return groups;
  }, [state.maskedWord]);

  const isCompactWord = useMemo(() => {
    const nonSpaceCount = state.maskedWord.filter(
      (l) => l.original !== ' '
    ).length;
    return nonSpaceCount >= 8 || wordGroups.length > 1;
  }, [state.maskedWord, wordGroups.length]);

  const resultWordSegments = useMemo(
    () =>
      (state.currentPuzzle?.word ?? '')
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    [state.currentPuzzle?.word]
  );

  const isCompactResultWord = useMemo(
    () => resultWordSegments.some((segment) => segment.length >= 7),
    [resultWordSegments]
  );

  const maskedWordAccessibilityLabel = useMemo(() => {
    if (state.maskedWord.length === 0) {
      return 'Palavra secreta';
    }
    const items = state.maskedWord.map((letter) => {
      if (letter.original === ' ') return 'espaço';
      if (letter.original === '-') return 'hífen';
      return letter.revealed ? letter.original : 'lacuna';
    });
    return `Palavra secreta: ${items.join(', ')}`;
  }, [state.maskedWord]);

  if (state.loading) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View style={styles.screen}>
            <View
              style={[
                styles.centerScreen,
                {
                  paddingBottom:
                    activeTokens.semantic.space.lg + insets.bottom,
                },
              ]}
              accessibilityRole="progressbar"
              accessibilityLabel="Carregando Arena do Jogo da Forca"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.titleText}
              >
                Preparando a Arena da Forca...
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
          <View
            style={[
              styles.centerScreen,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
          >
            <ErrorStateCard
              testID="forca-error-card"
              title="Não conseguimos carregar a Forca"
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
        <View style={styles.screen}>
          <View
            style={[
              styles.centerScreen,
              {
                paddingBottom:
                  activeTokens.semantic.space.lg + insets.bottom,
              },
            ]}
            accessibilityLabel="Aviso de equipes insuficientes no Jogo da Forca"
          >
            <EmptyStateCard
              title="Equipes Insuficientes"
              description="Cadastre pelo menos 2 equipes para iniciar o Jogo da Forca."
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
  const teamInitial = getTeamInitial(teamName);

  const topBarTitle =
    state.phase === 'playing' || state.phase === 'word-result'
      ? teamName
      : 'Jogo da Forca';
  const topBarSubtitle =
    state.phase === 'setup'
      ? 'Configurar partida'
      : state.phase === 'playing' || state.phase === 'word-result'
        ? `Rodada ${state.currentRound} de ${state.totalRounds}`
        : state.phase === 'finished'
          ? 'Partida concluída'
          : null;

  const leaderScore =
    state.sortedTeams.length > 0 ? state.sortedTeams[0].score : 0;

  const nextWordLabel = state.isLastTurn
    ? 'Ver Placar Final'
    : state.nextTeamName
      ? `Passar para ${state.nextTeamName}`
      : 'Próxima Palavra';

  const remainingText =
    state.remainingAttempts === 1
      ? '1 tentativa restante'
      : `${state.remainingAttempts} tentativas restantes`;

  return (
    <FadeThroughView>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: activeTokens.semantic.space.xl + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ArenaTopBar
          exitLabel="Sair"
          onExit={actions.handleRequestExit}
          title={topBarTitle}
          subtitle={topBarSubtitle ?? undefined}
          rightSlot={
            state.phase === 'playing' ? (
              <ExpressiveButton
                variant="outlined"
                icon="refresh"
                disabled={!state.canSwapWord}
                accessibilityLabel={
                  state.canSwapWord
                    ? 'Trocar palavra'
                    : 'Troca de palavra indisponível'
                }
                onPress={actions.handleRequestSwapWord}
              />
            ) : undefined
          }
        />

        <ConfirmModal
          visible={state.confirmingExit}
          title="Deseja encerrar a partida do Jogo da Forca?"
          description="O progresso desta palavra será perdido se você sair agora."
          onCancel={actions.handleCancelExit}
          onConfirm={actions.handleConfirmExit}
        />

        <ConfirmModal
          visible={state.confirmingSwap}
          icon="refresh"
          title="Trocar a palavra desta rodada?"
          description="A palavra atual será descartada e uma nova será sorteada com tentativas zeradas. Cada equipe pode trocar 1 vez por partida."
          cancelLabel="Continuar Jogando"
          confirmLabel={`Trocar Palavra (${state.remainingSwapsForCurrentTeam} restante)`}
          confirmIcon="refresh"
          confirmVariant="secondary"
          onCancel={actions.handleCancelSwapWord}
          onConfirm={actions.handleConfirmSwapWord}
        />

        {state.phase === 'setup' && (
          <ForcaSetupSection
            categories={ALL_FORCA_CATEGORIES}
            selectedCategories={state.selectedCategories}
            categoryWarning={state.categoryWarning}
            difficultyWarning={state.difficultyWarning}
            inlineError={state.inlineError}
            inlineErrorVisualKind={state.inlineErrorVisualKind}
            difficulty={state.difficulty}
            difficultyChips={DIFFICULTY_CHIPS}
            maxAttempts={state.maxAttempts}
            attemptsOptions={FORCA_ATTEMPTS}
            totalRounds={state.totalRounds}
            roundsOptions={FORCA_ROUNDS}
            onToggleCategory={(category) => {
              void actions.handleToggleCategory(category);
            }}
            onSelectDifficulty={(value) => {
              void actions.handleSelectDifficulty(value);
            }}
            onSelectAttempts={(attempts) => {
              void actions.handleSelectAttempts(attempts as ForcaAttemptsOption);
            }}
            onSelectRounds={(rounds) => {
              void actions.handleSelectRounds(rounds);
            }}
            onDismissCategoryWarning={actions.handleDismissCategoryWarning}
            onDismissDifficultyWarning={actions.handleDismissDifficultyWarning}
            onDismissInlineError={actions.handleDismissInlineError}
            onStartMatch={actions.handleStartMatch}
          />
        )}

        {state.phase !== 'setup' && state.inlineError && (
          <FeedbackBanner
            testID="forca-inline-error"
            message={state.inlineError}
            kind={state.inlineErrorVisualKind ?? 'generic'}
            onDismiss={actions.handleDismissInlineError}
          />
        )}

        {(state.phase === 'playing' || state.phase === 'word-result') &&
          state.currentPuzzle === null && (
            <ErrorStateCard
              testID="forca-missing-puzzle-card"
              title="Palavra indisponível"
              description="Não há uma palavra ativa para esta rodada. Recarregue a arena ou volte aos jogos."
              kind="validation"
              onRetry={() => {
                void actions.handleRetry();
              }}
              secondaryActionLabel="Voltar aos Jogos"
              onSecondaryAction={actions.handleConfirmExit}
            />
          )}

        {state.phase === 'pass-turn' && state.preGameStep !== null && (
          <View style={styles.contentSection}>
            <TurnCountdownOverlay
              step={state.preGameStep}
              title={`Vez da equipe ${teamName}, vamos lá!`}
              reduceMotion={state.reduceMotion}
            />
          </View>
        )}

        {((state.phase === 'pass-turn' && state.preGameStep === null) ||
          (state.phase === 'playing' && state.currentPuzzle !== null)) && (
          <ForcaPlaySection
            mode={state.phase === 'pass-turn' ? 'pass-turn' : 'playing'}
            teamName={teamName}
            teamInitial={teamInitial}
            currentRound={state.currentRound}
            totalRounds={state.totalRounds}
            currentPuzzle={state.currentPuzzle}
            remainingAttempts={state.remainingAttempts}
            maxAttempts={state.maxAttempts}
            guessedLetters={state.guessedLetters}
            wordGroups={wordGroups}
            isCompactWord={isCompactWord}
            maskedWordAccessibilityLabel={maskedWordAccessibilityLabel}
            keyboardRows={keyboardRows}
            normalizeLetter={normalizeChar}
            onStartTurn={actions.handleStartTurn}
            onGuessLetter={(l) => {
              void actions.handleGuessLetter(l);
            }}
          />
        )}

        {(state.phase === 'word-result' && state.currentPuzzle !== null ||
          state.phase === 'finished') && (
          <ForcaResultSection
            mode={state.phase === 'finished' ? 'finished' : 'word-result'}
            wordWon={state.wordWon}
            currentPuzzle={state.currentPuzzle}
            resultWordSegments={resultWordSegments}
            isCompactResultWord={isCompactResultWord}
            earnedPoints={state.earnedPoints}
            bonusPoints={state.bonusPoints}
            remainingText={remainingText}
            maxAttempts={state.maxAttempts}
            sortedTeams={state.sortedTeams}
            leaderScore={leaderScore}
            nextWordLabel={nextWordLabel}
            onNextWord={actions.handleNextWord}
            onGoToScoreboard={actions.handleGoToScoreboard}
          />
        )}
      </ScrollView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, layout } = activeTokens.semantic;

  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.lg,
      gap: space.md,
      justifyContent: 'center',
    },
    scrollContent: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      gap: space.md,
      paddingBottom: space.xl,
    },
    contentSection: {
      gap: space.md,
    },
    titleText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
  });
};

export default ForcaScreen;
