import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ConfirmModal } from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { GameCard } from '@/view/components/gameCard';
import { LetterKey } from '@/view/components/letterKey';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  ALL_FORCA_CATEGORIES,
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

export const ForcaScreen = () => {
  const [state, actions] = useForcaViewModel();
  useReduceMotion(actions.handleSetReduceMotion);
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { width } = useWindowDimensions();

  const availableWidth = width - activeTokens.semantic.space.md * 2;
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
          <View
            style={styles.centerScreen}
            accessibilityRole="progressbar"
            accessibilityLabel="Carregando Arena do Jogo da Forca"
          >
            <Text allowFontScaling style={styles.titleText}>
              Preparando a Arena da Forca...
            </Text>
          </View>
        }
      />
    );
  }

  if (state.error) {
    return (
      <FadeThroughView>
        <View style={styles.centerScreen} accessibilityLiveRegion="assertive">
          <GameCard
            title="Atenção na Arena"
            description={state.error}
            playersTag="Erro"
            playersTagTone="error"
            icon="alert-circle"
          />
          <ExpressiveButton
            label="Tentar Novamente"
            variant="primary"
            icon="play"
            onPress={() => {
              void actions.handleRetry();
            }}
          />
        </View>
      </FadeThroughView>
    );
  }

  if (state.teams.length < 2) {
    return (
      <FadeThroughView>
        <View
          style={styles.centerScreen}
          accessibilityLabel="Aviso de equipes insuficientes no Jogo da Forca"
        >
          <GameCard
            title="Equipes Insuficientes"
            description="Cadastre pelo menos 2 equipes para iniciar o Jogo da Forca."
            playersTag="Mínimo 2 equipes"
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
      </FadeThroughView>
    );
  }

  const teamName = state.currentTeam?.name ?? 'Equipe';
  const teamScore = state.currentTeam?.score ?? 0;

  return (
    <FadeThroughView>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <ExpressiveButton
            label="Sair"
            variant="outlined"
            icon="arrow-left"
            onPress={actions.handleRequestExit}
          />
          <View style={styles.headerInfo}>
            <ExpressiveTag label={teamName} tone="action" />
            <ExpressiveTag
              label={`${state.remainingAttempts} tentativas`}
              icon="heart"
              tone={state.remainingAttempts <= 2 ? 'error' : 'secondary'}
              accessibilityLabel={`${state.remainingAttempts} tentativas restantes`}
            />
          </View>
        </View>

        <ConfirmModal
          visible={state.confirmingExit}
          title="Deseja encerrar a partida do Jogo da Forca?"
          description="O progresso desta palavra será perdido se você sair agora."
          onCancel={actions.handleCancelExit}
          onConfirm={actions.handleConfirmExit}
        />

        {state.phase === 'pass-turn' && state.preGameStep !== null && (
          <View style={styles.contentSection}>
            <TurnCountdownOverlay
              step={state.preGameStep}
              title={`Vez da equipe ${teamName}, vamos lá!`}
              reduceMotion={state.reduceMotion}
            />
          </View>
        )}

        {state.phase === 'pass-turn' && state.preGameStep === null && (
          <View style={styles.contentSection}>
            {state.currentRound === 1 && state.currentTeamIndex === 0 && (
              <View style={styles.packsCard}>
                <Text allowFontScaling style={styles.packsTitle}>
                  Pacotes de Conteúdo
                </Text>
                <Text allowFontScaling style={styles.packsCaption}>
                  Toque nos chips para combinar os temas desta partida (mínimo 1 pacote).
                </Text>
                <View style={styles.chipsWrap}>
                  {ALL_FORCA_CATEGORIES.map((category) => {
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
                  <View style={styles.warningBanner} accessibilityLiveRegion="polite">
                    <Text allowFontScaling style={styles.warningText}>
                      {state.categoryWarning}
                    </Text>
                  </View>
                )}
              </View>
            )}
            <GameCard
              title={`Vez da Equipe ${teamName}`}
              description={`Palavra ${state.currentRound} de ${state.totalRounds}. A equipe possui ${teamScore} pts. Reúnam o grupo e preparem-se para adivinhar!`}
              playersTag="Passa-Celular"
              icon="account-group"
            />
            {state.currentRound === 1 && state.currentTeamIndex === 0 ? (
              <View style={styles.settingsCard}>
                <Text allowFontScaling style={styles.settingsTitle}>
                  Parâmetros da Partida
                </Text>
                <Text allowFontScaling style={styles.settingsLabel}>
                  Tentativas por palavra
                </Text>
                <View style={styles.chipRow}>
                  {FORCA_ATTEMPTS.map((attempts) => (
                    <ExpressiveChip
                      key={attempts}
                      label={`${attempts}`}
                      accessibilityLabel={`${attempts} tentativas por palavra`}
                      selected={state.maxAttempts === attempts}
                      onPress={() => actions.handleSelectAttempts(attempts)}
                    />
                  ))}
                </View>
                <Text allowFontScaling style={styles.settingsLabel}>
                  Palavras por equipe
                </Text>
                <View style={styles.chipRow}>
                  {FORCA_ROUNDS.map((rounds) => (
                    <ExpressiveChip
                      key={rounds}
                      label={`${rounds}`}
                      accessibilityLabel={`${rounds} ${rounds === 1 ? 'palavra' : 'palavras'} por equipe`}
                      selected={state.totalRounds === rounds}
                      onPress={() => actions.handleSelectRounds(rounds)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            <View style={styles.actionBlock}>
              <ExpressiveButton
                label="Estou Pronto!"
                variant="primaryJumbo"
                icon="play"
                onPress={actions.handleStartTurn}
              />
            </View>
          </View>
        )}

        {state.phase === 'playing' && state.currentPuzzle && (
          <View style={styles.contentSection}>
            <View style={styles.cardContainer}>
              <Text allowFontScaling style={styles.hintLabel}>
                {`DICA: ${state.currentPuzzle.hint}`}
              </Text>
              <View
                style={styles.slotsRow}
                accessibilityLabel={maskedWordAccessibilityLabel}
              >
                {wordGroups.map((group, groupIndex) => (
                  <View key={`word-${groupIndex}`} style={styles.wordGroup}>
                    {group.map(({ letter, index }) => {
                      if (letter.original === '-') {
                        return (
                          <View key={`slot-${index}`} style={styles.hyphenSlot}>
                            <Text allowFontScaling style={styles.hyphenText}>
                              -
                            </Text>
                          </View>
                        );
                      }
                      return (
                        <View key={`slot-${index}`} style={styles.slotWrapper}>
                          <View style={styles.letterSlot}>
                            <Text allowFontScaling style={styles.slotText}>
                              {letter.revealed ? letter.original : ' '}
                            </Text>
                          </View>
                          <View style={styles.slotUnderline} />
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.keyboardContainer}>
              {keyboardRows.map((row, rowIndex) => (
                <View key={`row-${rowIndex}`} style={styles.keyboardRow}>
                  {row.map((char) => {
                    const norm = normalizeChar(char);
                    const isGuessed = state.guessedLetters.some(
                      (l) => normalizeChar(l) === norm
                    );
                    let keyStatus: 'available' | 'hit' | 'miss' = 'available';
                    if (isGuessed) {
                      const isHit = state.currentPuzzle?.word
                        .split('')
                        .some((c) => normalizeChar(c) === norm);
                      keyStatus = isHit ? 'hit' : 'miss';
                    }

                    return (
                      <LetterKey
                        key={char}
                        letter={char}
                        status={keyStatus}
                        onPress={(l) => {
                          void actions.handleGuessLetter(l);
                        }}
                      />
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.resetButtonContainer}>
              <ExpressiveButton
                label="Reiniciar Palavra"
                variant="tonal"
                icon="refresh"
                onPress={actions.handleResetWord}
              />
            </View>
          </View>
        )}

        {state.phase === 'word-result' && (
          <View style={styles.contentSection}>
            {state.wordWon ? (
              <GameCard
                title="Palavra Descoberta!"
                description={`A equipe ${teamName} acertou "${state.currentPuzzle?.word}" e somou +${state.earnedPoints} pts (+30 pts + bônus de ${state.bonusPoints} pts por tentativas restantes)!`}
                playersTag={`+${state.earnedPoints} pts`}
                playersTagTone="success"
                icon="trophy"
              />
            ) : (
              <GameCard
                title="Tentativas Esgotadas!"
                description={`A palavra secreta era "${state.currentPuzzle?.word}". A equipe não pontuou nesta rodada.`}
                playersTag="0 pts"
                playersTagTone="error"
                icon="close-circle"
              />
            )}

            <View style={styles.actionBlock}>
              <ExpressiveButton
                label="Próxima Palavra"
                variant="primaryJumbo"
                icon="play"
                onPress={actions.handleNextWord}
              />
            </View>
          </View>
        )}

        {state.phase === 'finished' && (
          <View style={styles.contentSection}>
            <GameCard
              title="Fim da Partida da Forca!"
              description="Todas as rodadas do Jogo da Forca foram concluídas pelas equipes participantes."
              playersTag="Partida Concluída"
              playersTagTone="success"
              icon="trophy"
            />
            <View style={styles.actionBlock}>
              <ExpressiveButton
                label="Ir para o Placar Final"
                variant="successJumbo"
                icon="trophy"
                onPress={actions.handleGoToScoreboard}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: color.surface,
    },
    centerScreen: {
      flex: 1,
      backgroundColor: color.surface,
      padding: space.lg,
      gap: space.md,
      justifyContent: 'center',
    },
    scrollContent: {
      flexGrow: 1,
      padding: space.md,
      gap: space.md,
      paddingBottom: space['2xl'],
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    headerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      gap: space.xs,
      flexShrink: 1,
    },
    contentSection: {
      gap: space.md,
    },
    packsCard: {
      backgroundColor: activeTokens.component.card.bg,
      borderColor: activeTokens.component.card.border,
      borderWidth: border.thin,
      borderRadius: radius.lg,
      padding: space.md,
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
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    warningBanner: {
      backgroundColor: color.errorContainer,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
    },
    warningText: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onErrorContainer,
    },
    cardContainer: {
      backgroundColor: activeTokens.component.card.bg,
      borderRadius: activeTokens.component.card.radius,
      padding: space.md,
      borderWidth: border.thin,
      borderColor: activeTokens.component.card.border,
      gap: space.md,
      alignItems: 'center',
    },
    hintLabel: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    slotsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      columnGap: space.md,
      rowGap: space.sm,
    },
    wordGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.xs,
    },
    slotWrapper: {
      alignItems: 'center',
      gap: space.xs,
    },
    letterSlot: {
      minWidth: space.xl,
      minHeight: space['2xl'],
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.xs,
    },
    slotText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
    slotUnderline: {
      height: space.xs,
      width: '100%',
      backgroundColor: color.action,
      borderRadius: radius.sm,
    },
    hyphenSlot: {
      minWidth: space.md,
      minHeight: space['2xl'],
      alignItems: 'center',
      justifyContent: 'center',
    },
    hyphenText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurfaceMuted,
    },
    keyboardContainer: {
      gap: space.sm,
      alignItems: 'center',
    },
    keyboardRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resetButtonContainer: {
      alignItems: 'center',
      marginTop: space.sm,
    },
    actionBlock: {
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

export default ForcaScreen;
