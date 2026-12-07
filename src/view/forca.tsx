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
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { GameCard } from '@/view/components/gameCard';
import { HangmanFigure } from '@/view/components/hangmanFigure';
import { LetterKey } from '@/view/components/letterKey';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { FadeThroughView } from '@/view/components/fadeThroughView';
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
            accessibilityLiveRegion="assertive"
          >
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
        </View>
      </FadeThroughView>
    );
  }

  const teamName = state.currentTeam?.name ?? 'Equipe';
  const teamInitial = getTeamInitial(teamName);
  const maxScale = activeTokens.semantic.typography.maxScale;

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
          <View style={styles.phaseGrowSection}>
            <View style={styles.contentSection}>
              <View style={styles.surfaceCard}>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.sectionTitle}
                >
                  Pacotes de Conteúdo
                </Text>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.sectionCaption}
                >
                  Combine um ou mais temas para esta partida.
                </Text>
                <View style={styles.chipsWrap}>
                  {ALL_FORCA_CATEGORIES.map((category) => {
                    const isSelected =
                      state.selectedCategories.includes(category);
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
                  <View
                    style={styles.warningBanner}
                    accessibilityLiveRegion="polite"
                  >
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.warningText}
                    >
                      {state.categoryWarning}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.surfaceCard}>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.settingsLabel}
                >
                  Nível de dificuldade
                </Text>
                <View style={styles.chipRow}>
                  {DIFFICULTY_CHIPS.map((chip) => {
                    const isSelected = state.difficulty === chip.value;
                    return (
                      <ExpressiveChip
                        key={chip.value}
                        label={chip.label}
                        icon={isSelected ? 'check' : undefined}
                        accessibilityLabel={`Nível ${chip.label}`}
                        selected={isSelected}
                        onPress={() => {
                          void actions.handleSelectDifficulty(chip.value);
                        }}
                      />
                    );
                  })}
                </View>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.settingsLabel}
                >
                  Tentativas por palavra
                </Text>
                <View style={styles.chipRow}>
                  {FORCA_ATTEMPTS.map((attempts) => {
                    const isSelected = state.maxAttempts === attempts;
                    return (
                      <ExpressiveChip
                        key={attempts}
                        label={`${attempts}`}
                        icon={isSelected ? 'check' : undefined}
                        accessibilityLabel={`${attempts} tentativas por palavra`}
                        selected={isSelected}
                        onPress={() => {
                          void actions.handleSelectAttempts(attempts);
                        }}
                      />
                    );
                  })}
                </View>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.settingsLabel}
                >
                  Palavras por equipe
                </Text>
                <View style={styles.chipRow}>
                  {FORCA_ROUNDS.map((rounds) => {
                    const isSelected = state.totalRounds === rounds;
                    return (
                      <ExpressiveChip
                        key={rounds}
                        label={`${rounds}`}
                        icon={isSelected ? 'check' : undefined}
                        accessibilityLabel={`${rounds} ${rounds === 1 ? 'palavra' : 'palavras'} por equipe`}
                        selected={isSelected}
                        onPress={() => {
                          void actions.handleSelectRounds(rounds);
                        }}
                      />
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.bottomAction}>
              <ExpressiveButton
                label="Começar Partida"
                variant="primaryJumbo"
                icon="play"
                onPress={actions.handleStartMatch}
              />
            </View>
          </View>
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

        {state.phase === 'pass-turn' && state.preGameStep === null && (
          <View style={styles.phaseGrowSection}>
            <View style={styles.handoffCenter}>
              <View style={styles.handoffCard}>
                <View style={styles.teamAvatarBadge}>
                  <Text
                    allowFontScaling
                    maxFontSizeMultiplier={maxScale}
                    style={styles.teamAvatarText}
                  >
                    {teamInitial}
                  </Text>
                </View>
                <ExpressiveTag
                  label={`Passa-Celular · Rodada ${state.currentRound} de ${state.totalRounds}`}
                  tone="action"
                  align="center"
                />
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.handoffPrefix}
                >
                  Passe o celular para
                </Text>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.handoffTeamName}
                >
                  {teamName}
                </Text>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.handoffInstruction}
                >
                  Leiam a dica em voz alta e escolham as letras juntos.
                </Text>
              </View>
            </View>

            <View style={styles.bottomAction}>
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
          <View style={styles.phaseGrowSection}>
            <View style={styles.arenaCard}>
              <ExpressiveTag
                label={state.currentPuzzle.category}
                tone="secondary"
                align="center"
              />
              <Text
                allowFontScaling
                maxFontSizeMultiplier={maxScale}
                style={styles.hintLabel}
              >
                {state.currentPuzzle.hint}
              </Text>
              <HangmanFigure
                remainingAttempts={state.remainingAttempts}
                maxAttempts={state.maxAttempts}
              />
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
                            <Text
                              allowFontScaling
                              maxFontSizeMultiplier={maxScale}
                              style={styles.hyphenText}
                            >
                              -
                            </Text>
                          </View>
                        );
                      }
                      return (
                        <View key={`slot-${index}`} style={styles.slotWrapper}>
                          <View
                            style={[
                              styles.letterSlot,
                              isCompactWord ? styles.letterSlotCompact : null,
                              letter.revealed ? styles.letterSlotRevealed : null,
                            ]}
                          >
                            <Text
                              allowFontScaling
                              maxFontSizeMultiplier={maxScale}
                              style={[
                                styles.slotText,
                                isCompactWord ? styles.slotTextCompact : null,
                              ]}
                            >
                              {letter.revealed ? letter.original : ' '}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.slotUnderline,
                              letter.revealed
                                ? styles.slotUnderlineRevealed
                                : null,
                            ]}
                          />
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
          </View>
        )}

        {state.phase === 'word-result' && (
          <View style={styles.phaseGrowSection}>
            <View style={styles.contentSection}>
              <View
                style={[
                  styles.resultHeroCard,
                  state.wordWon
                    ? styles.resultHeroCardWin
                    : styles.resultHeroCardLoss,
                ]}
              >
                {state.wordWon ? (
                  <>
                    <View style={styles.centeredTagWrap}>
                      <ExpressiveTag
                        label="Palavra Descoberta!"
                        icon="check"
                        tone="success"
                        align="center"
                      />
                    </View>
                    <View
                      accessible
                      accessibilityRole="text"
                      accessibilityLabel={state.currentPuzzle?.word ?? ''}
                      style={styles.resultWordTilesGroup}
                    >
                      {resultWordSegments.map((wordSegment, wordIdx) => (
                        <View
                          key={`${wordIdx}-${wordSegment}`}
                          style={[
                            styles.resultWordRow,
                            isCompactResultWord
                              ? styles.resultWordRowCompact
                              : null,
                            wordSegment.length <= 10
                              ? styles.resultWordRowSingleLine
                              : null,
                          ]}
                        >
                          {wordSegment.split('').map((char, charIdx) => (
                            <View
                              key={`${charIdx}-${char}`}
                              style={[
                                styles.resultWordTile,
                                isCompactResultWord
                                  ? styles.resultWordTileCompact
                                  : null,
                                styles.resultWordTileWin,
                              ]}
                            >
                              <Text
                                allowFontScaling
                                maxFontSizeMultiplier={maxScale}
                                style={[
                                  styles.resultWordTileText,
                                  isCompactResultWord
                                    ? styles.resultWordTileTextCompact
                                    : null,
                                  styles.resultWordTileTextWin,
                                ]}
                              >
                                {char}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.earnedPointsText}
                    >
                      {`+${state.earnedPoints} pts`}
                    </Text>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.resultBreakdownText}
                    >
                      {`30 base + ${state.bonusPoints} de bônus · ${remainingText}`}
                    </Text>
                    {state.currentPuzzle?.category ? (
                      <View style={styles.centeredTagWrap}>
                        <ExpressiveTag
                          label={state.currentPuzzle.category}
                          tone="secondary"
                          align="center"
                        />
                      </View>
                    ) : null}
                  </>
                ) : (
                  <>
                    <View style={styles.centeredTagWrap}>
                      <ExpressiveTag
                        label="Tentativas Esgotadas"
                        icon="close"
                        tone="error"
                        align="center"
                      />
                    </View>
                    <HangmanFigure
                      remainingAttempts={0}
                      maxAttempts={state.maxAttempts}
                      compact
                    />
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.resultBreakdownText}
                    >
                      A palavra secreta era:
                    </Text>
                    <View
                      accessible
                      accessibilityRole="text"
                      accessibilityLabel={state.currentPuzzle?.word ?? ''}
                      style={styles.resultWordTilesGroup}
                    >
                      {resultWordSegments.map((wordSegment, wordIdx) => (
                        <View
                          key={`${wordIdx}-${wordSegment}`}
                          style={[
                            styles.resultWordRow,
                            isCompactResultWord
                              ? styles.resultWordRowCompact
                              : null,
                            wordSegment.length <= 10
                              ? styles.resultWordRowSingleLine
                              : null,
                          ]}
                        >
                          {wordSegment.split('').map((char, charIdx) => (
                            <View
                              key={`${charIdx}-${char}`}
                              style={[
                                styles.resultWordTile,
                                isCompactResultWord
                                  ? styles.resultWordTileCompact
                                  : null,
                                styles.resultWordTileLoss,
                              ]}
                            >
                              <Text
                                allowFontScaling
                                maxFontSizeMultiplier={maxScale}
                                style={[
                                  styles.resultWordTileText,
                                  isCompactResultWord
                                    ? styles.resultWordTileTextCompact
                                    : null,
                                  styles.resultWordTileTextLoss,
                                ]}
                              >
                                {char}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={maxScale}
                      style={styles.resultBreakdownText}
                    >
                      Sem pontos nesta rodada
                    </Text>
                    {state.currentPuzzle?.category ? (
                      <View style={styles.centeredTagWrap}>
                        <ExpressiveTag
                          label={state.currentPuzzle.category}
                          tone="secondary"
                          align="center"
                        />
                      </View>
                    ) : null}
                  </>
                )}
              </View>

              <View style={styles.resultScoreCard}>
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={maxScale}
                  style={styles.sectionTitle}
                >
                  Placar Parcial
                </Text>
                <View style={styles.scoreList}>
                  {state.sortedTeams.map((team, index) => {
                    const isLeader = leaderScore > 0 && team.score === leaderScore;
                    return (
                      <View
                        key={team.id}
                        style={[
                          styles.scoreRow,
                          isLeader ? styles.scoreRowLeader : null,
                        ]}
                      >
                        <View style={styles.scoreRowLeft}>
                          <Text
                            allowFontScaling
                            maxFontSizeMultiplier={maxScale}
                            style={[
                              styles.scorePosition,
                              isLeader ? styles.scorePositionLeader : null,
                            ]}
                          >
                            {`${index + 1}º`}
                          </Text>
                          <Text
                            allowFontScaling
                            maxFontSizeMultiplier={maxScale}
                            numberOfLines={1}
                            style={styles.scoreTeamName}
                          >
                            {team.name}
                          </Text>
                        </View>
                        <View style={styles.scoreRowRight}>
                          <Text
                            allowFontScaling
                            maxFontSizeMultiplier={maxScale}
                            style={styles.scorePoints}
                          >
                            {`${team.score} pts`}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.bottomAction}>
              <ExpressiveButton
                label={nextWordLabel}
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
            <View style={styles.bottomAction}>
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
  const { color, font, radius, space, border, layout } = activeTokens.semantic;
  const { card } = activeTokens.component;

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: color.surface,
    },
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      backgroundColor: color.surface,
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
    phaseGrowSection: {
      flex: 1,
      justifyContent: 'space-between',
      gap: space.md,
    },
    contentSection: {
      gap: space.md,
    },
    surfaceCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.sm,
    },
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    sectionCaption: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    settingsLabel: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
      marginTop: space.xs,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    chipRow: {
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
    handoffCenter: {
      flex: 1,
      justifyContent: 'center',
    },
    handoffCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.sm,
      alignItems: 'center',
    },
    teamAvatarBadge: {
      width: card.badgeSize,
      height: card.badgeSize,
      borderRadius: radius.lg,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: space.xs,
    },
    teamAvatarText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onActionContainer,
    },
    handoffPrefix: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    handoffTeamName: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.action,
      textAlign: 'center',
    },
    handoffInstruction: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    arenaCard: {
      backgroundColor: card.bg,
      borderRadius: card.radius,
      padding: space.md,
      borderWidth: border.thin,
      borderColor: card.border,
      gap: space.sm,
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
      paddingTop: space.xs,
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
    letterSlotCompact: {
      minWidth: space.lg,
      minHeight: space.xl,
    },
    letterSlotRevealed: {
      backgroundColor: card.bg,
    },
    slotText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
    slotTextCompact: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
    },
    slotUnderline: {
      height: space.xs,
      width: '100%',
      backgroundColor: color.outline,
      borderRadius: radius.sm,
    },
    slotUnderlineRevealed: {
      backgroundColor: color.action,
    },
    hyphenSlot: {
      minWidth: space.md,
      minHeight: space.xl,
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
      paddingTop: space.xs,
    },
    keyboardRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resultHeroCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      alignItems: 'center',
    },
    resultHeroCardWin: {
      borderColor: card.borderSuccess,
    },
    resultHeroCardLoss: {
      borderColor: card.borderError,
    },
    resultScoreCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
    },
    centeredTagWrap: {
      alignItems: 'center',
    },
    resultWordTilesGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resultWordRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: space.sm,
    },
    resultWordRowCompact: {
      gap: space.xs,
    },
    resultWordRowSingleLine: {
      flexWrap: 'nowrap',
    },
    resultWordTile: {
      minWidth: space.xl + space.sm,
      height: activeTokens.component.key.size,
      borderRadius: radius.md,
      paddingHorizontal: space.xs,
      alignItems: 'center',
      justifyContent: 'center',
    },
    resultWordTileCompact: {
      minWidth: space.lg + space.xs,
      height: space.xl + space.xs,
      borderRadius: radius.sm,
      paddingHorizontal: space.xs,
    },
    resultWordTileWin: {
      backgroundColor: color.success,
    },
    resultWordTileLoss: {
      backgroundColor: activeTokens.component.tag.error.bg,
      borderColor: card.borderError,
      borderWidth: border.thin,
    },
    resultWordTileText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      textAlign: 'center',
    },
    resultWordTileTextCompact: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
    },
    resultWordTileTextWin: {
      color: color.onSuccess,
    },
    resultWordTileTextLoss: {
      color: color.onErrorContainer,
    },
    earnedPointsText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.success,
      textAlign: 'center',
    },
    resultBreakdownText: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    scoreList: {
      gap: space.sm,
    },
    scoreRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: color.surfaceVariant,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      gap: space.sm,
    },
    scoreRowLeader: {
      backgroundColor: color.highlightContainer,
      borderColor: card.borderLeader,
    },
    scoreRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    scoreRowRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    scorePosition: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurfaceMuted,
    },
    scorePositionLeader: {
      color: color.onHighlightContainer,
    },
    scoreTeamName: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
      flexShrink: 1,
    },
    scorePoints: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    bottomAction: {
      gap: space.sm,
      paddingTop: space.xs,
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
