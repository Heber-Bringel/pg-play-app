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
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { useAppBackgroundPause } from '@/view/components/useAppBackgroundPause';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { FraseOptionTile } from '@/view/components/fraseOptionTile';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  useFraseViewModel,
  PHRASE_DURATION_OPTIONS,
  PHRASE_ROUNDS_OPTIONS,
  BIBLE_TRANSLATION_OPTIONS,
} from '@/viewmodel/useFraseViewModel';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const BLANK_TOKEN_REGEX = /(______ \(\d+\))/g;
const BLANK_INDEX_REGEX = /^______ \((\d+)\)$/;

const FraseScreen = () => {
  const [state, actions] = useFraseViewModel();
  useReduceMotion(actions.setReduceMotion);
  useHardwareBackGuard(
    !state.loading &&
      !state.loadError &&
      state.phase !== 'setup' &&
      state.phase !== 'finished' &&
      !state.exitConfirmVisible,
    actions.requestExit
  );
  useAppBackgroundPause(
    !state.loading && state.phase === 'playing' && !state.exitConfirmVisible,
    actions.requestExit
  );
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const hasEnoughTeams = state.teams.length >= 2;
  const activeBlank =
    state.currentPhrase?.blanks.find(
      (b) => b.index === state.activeBlankIndex
    ) ??
    state.currentPhrase?.blanks[0] ??
    null;
  const activeHint =
    state.hints.find((h) => h.index === activeBlank?.index) ?? null;

  const selectedTranslationLabel =
    BIBLE_TRANSLATION_OPTIONS.find((item) => item.id === state.translationId)
      ?.label ?? 'Nova Bíblia Viva (NBV)';

  const hasAnyFilledBlank = Object.values(state.answersByIndex).some(
    (value) => value.trim().length > 0
  );

  const rankedTeams = useMemo(
    () =>
      [...state.teams].sort(
        (a, b) =>
          (state.sessionScoresByTeamId[b.id] ?? 0) -
          (state.sessionScoresByTeamId[a.id] ?? 0)
      ),
    [state.sessionScoresByTeamId, state.teams]
  );

  const renderPhraseBody = (textWithBlanks: string) => {
    if (!hasAnyFilledBlank) {
      return textWithBlanks;
    }

    const parts = textWithBlanks.split(BLANK_TOKEN_REGEX);
    return parts.map((part, idx) => {
      const match = part.match(BLANK_INDEX_REGEX);
      if (!match) {
        return <Text key={`txt-${idx}`}>{part}</Text>;
      }
      const blankIndex = Number(match[1]);
      const chosen = (state.answersByIndex[blankIndex] ?? '').trim();
      if (chosen) {
        return (
          <Text key={`blank-${idx}`} style={styles.phraseBlankFilled}>
            {`${chosen} (${blankIndex})`}
          </Text>
        );
      }
      return (
        <Text key={`blank-${idx}`} style={styles.phraseBlankEmpty}>
          {part}
        </Text>
      );
    });
  };

  const resolveSubtitle = (): string | null => {
    if (state.phase === 'setup') return 'Preparar Partida';
    if (
      (state.phase === 'handoff' ||
        state.phase === 'playing' ||
        state.phase === 'review') &&
      state.phrases.length > 0
    ) {
      return `Frase ${state.currentPhraseIndex + 1} de ${state.phrases.length}`;
    }
    if (state.phase === 'finished') return 'Partida Concluída';
    return null;
  };

  const subtitle = resolveSubtitle();

  // Aviso de espera progressiva (Issue #185) junto à ação em carregamento lento.
  // Erros e avisos semânticos usam ErrorStateCard/FeedbackBanner (Issue #187) para não duplicar banners.
  const waitBanner = state.isSlow ? (
    <ServerWaitBanner isSlow error={null} />
  ) : null;

  return (
    <FadeThroughView>
      <View style={styles.root}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                activeTokens.semantic.space['3xl'] + insets.bottom,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <ArenaTopBar
            exitLabel="Sair"
            onExit={actions.requestExit}
            title="Complete a Frase"
            subtitle={subtitle ?? undefined}
            rightSlot={<ExpressiveTag label="1 Celular" tone="action" />}
          />
          {!state.loading && state.loadError ? (
            <ErrorStateCard
              testID="frase-load-error-card"
              title="Não conseguimos carregar as equipes"
              description={state.loadError}
              kind={state.errorVisualKind ?? 'generic'}
              onRetry={() => {
                void actions.reloadTeams();
              }}
              secondaryActionLabel="Voltar aos Jogos"
              onSecondaryAction={actions.confirmExit}
            />
          ) : null}

          {state.error && state.phase !== 'setup' && state.phase !== 'review' ? (
            <FeedbackBanner
              testID="frase-error-banner"
              message={state.error}
              kind={state.inlineErrorVisualKind ?? 'generic'}
              onDismiss={actions.dismissError}
            />
          ) : null}

          {state.offlineNotice && state.phase !== 'setup' && state.phase !== 'finished' ? (
            <FeedbackBanner
              testID="frase-offline-notice"
              tone="warning"
              kind="connection"
              message={state.offlineNotice}
              onDismiss={actions.dismissOfflineNotice}
            />
          ) : null}
          {state.loading ? (
            <View
              style={styles.centerBox}
              accessible
              accessibilityLabel="Carregando Complete a Frase"
            >
              <MaterialCommunityIcons
                name="book-open-variant"
                size={activeTokens.semantic.icon.lg}
                color={activeTokens.semantic.color.action}
              />
              <Text allowFontScaling style={styles.helperText}>
                Carregando frases...
              </Text>
              {waitBanner}
            </View>
          ) : null}

          {!state.loading &&
          !state.loadError &&
          state.phase === 'setup' &&
          !hasEnoughTeams ? (
            <View style={styles.sectionStack}>
              <EmptyStateCard
                title="Equipes Insuficientes"
                description="Cadastre pelo menos 2 equipes para jogar Complete a Frase."
                badgeLabel="Mínimo 2 equipes"
                tone="warning"
                icon="account-multiple-plus"
              />
              <ExpressiveButton
                label="Cadastrar Equipes"
                variant="primaryJumbo"
                icon="account-group"
                onPress={actions.goToTeams}
              />
              <ExpressiveButton
                label="Voltar aos Jogos"
                variant="outlined"
                icon="arrow-left"
                onPress={actions.confirmExit}
              />
              {waitBanner}
            </View>
          ) : null}

          {!state.loading &&
          !state.loadError &&
          state.phase === 'setup' &&
          hasEnoughTeams ? (
            <View style={styles.sectionStack}>
              <View style={styles.card}>
                <Text allowFontScaling style={styles.cardTitle}>
                  Preparar Partida
                </Text>
                <Text allowFontScaling style={styles.bodyText}>
                  Cada equipe lê a frase com lacunas e escolhe a palavra
                  correta entre as opções (A–D) antes do tempo zerar. (+10 pts
                  por lacuna, +5 pts com dica)
                </Text>
              </View>

              <View style={styles.card}>
                <Text allowFontScaling style={styles.sectionLabel}>
                  Pacotes de Frases
                </Text>
                <Text allowFontScaling style={styles.bodyText}>
                  Toque nos chips para combinar os temas desta partida (mínimo 1
                  pacote).
                </Text>
                <View style={styles.chipWrap}>
                  {state.availablePacks.map((pack) => {
                    const isSelected = state.selectedPacks.includes(pack);
                    return (
                      <ExpressiveChip
                        key={pack}
                        label={pack}
                        icon={isSelected ? 'check' : undefined}
                        selected={isSelected}
                        accessibilityLabel={`Pacote ${pack}`}
                        onPress={() => actions.togglePack(pack)}
                      />
                    );
                  })}
                </View>
                {state.packWarning ? (
                  <FeedbackBanner
                    testID="frase-pack-warning"
                    tone="warning"
                    kind="validation"
                    message={state.packWarning}
                    onDismiss={actions.dismissPackWarning}
                  />
                ) : null}

                {state.hasBiblePack ? (
                  <>
                    <Text allowFontScaling style={styles.sectionLabel}>
                      Versão Bíblica
                    </Text>
                    <View style={styles.chipWrap}>
                      {BIBLE_TRANSLATION_OPTIONS.map((option) => {
                        const isSelected = state.translationId === option.id;
                        return (
                          <ExpressiveChip
                            key={option.id}
                            label={option.label}
                            icon={isSelected ? 'check' : 'book-open-page-variant'}
                            selected={isSelected}
                            onPress={() => actions.selectTranslation(option.id)}
                          />
                        );
                      })}
                    </View>
                  </>
                ) : null}

                <Text allowFontScaling style={styles.sectionLabel}>
                  Tempo por Frase
                </Text>
                <View style={styles.chipWrap}>
                  {PHRASE_DURATION_OPTIONS.map((seconds) => {
                    const isSelected = state.durationSeconds === seconds;
                    return (
                      <ExpressiveChip
                        key={seconds}
                        label={`${seconds}s`}
                        icon={isSelected ? 'check' : undefined}
                        selected={isSelected}
                        onPress={() => actions.selectDuration(seconds)}
                      />
                    );
                  })}
                </View>

                <Text allowFontScaling style={styles.sectionLabel}>
                  Frases por Equipe
                </Text>
                <View style={styles.chipWrap}>
                  {PHRASE_ROUNDS_OPTIONS.map((count) => {
                    const isSelected = state.phrasesPerTeam === count;
                    return (
                      <ExpressiveChip
                        key={count}
                        label={`${count}`}
                        icon={isSelected ? 'check' : undefined}
                        selected={isSelected}
                        onPress={() => actions.selectPhrasesPerTeam(count)}
                      />
                    );
                  })}
                </View>
              </View>

              <ExpressiveButton
                label="Iniciar Partida"
                icon="play-circle"
                variant="primaryJumbo"
                disabled={!hasEnoughTeams}
                onPress={() => {
                  void actions.startMatch();
                }}
              />
              {waitBanner}
              {state.error ? (
                <FeedbackBanner
                  testID="frase-setup-error"
                  message={state.error}
                  kind={state.inlineErrorVisualKind ?? 'generic'}
                  onDismiss={actions.dismissError}
                />
              ) : null}
            </View>
          ) : null}

          {!state.loading &&
          state.phase === 'handoff' &&
          state.preGameStep !== null &&
          state.currentTeam ? (
            <TurnCountdownOverlay
              step={state.preGameStep}
              title={`Vez da equipe ${state.currentTeam.name}, vamos lá!`}
              reduceMotion={state.reduceMotion}
            />
          ) : null}

          {!state.loading &&
          state.phase === 'handoff' &&
          state.preGameStep === null &&
          state.currentTeam &&
          state.currentPhrase ? (
            <View style={styles.sectionStack}>
              <View style={styles.card}>
                <ExpressiveTag
                  label={`Frase ${state.currentPhraseIndex + 1} de ${state.phrases.length}`}
                  icon="bookmark-outline"
                  tone="action"
                />
                <Text allowFontScaling style={styles.heroTitle}>
                  {`Vez da Equipe ${state.currentTeam.name}`}
                </Text>
                <Text allowFontScaling style={styles.bodyText}>
                  {`Pacote: ${state.currentPhrase.pack} · Tempo: ${state.durationSeconds}s${
                    state.currentPhrase.translation
                      ? ` · Versão: ${selectedTranslationLabel}`
                      : ''
                  }`}
                </Text>
              </View>

              <ExpressiveButton
                label="Estou Pronto!"
                icon="check-bold"
                variant="primaryJumbo"
                onPress={actions.startTurn}
              />
            </View>
          ) : null}

          {!state.loading &&
          state.phase === 'playing' &&
          state.currentTeam &&
          state.currentPhrase ? (
            <View style={styles.sectionStack}>
              <View style={styles.timerRow}>
                <View style={styles.timerTeamWrap}>
                  <ExpressiveTag
                    label={`Equipe ${state.currentTeam.name} · ${state.currentPhraseIndex + 1}/${state.phrases.length}`}
                    tone="action"
                  />
                </View>
                <ExpressiveTimer
                  secondsRemaining={state.secondsRemaining}
                  reduceMotion={state.reduceMotion}
                />
              </View>

              <View
                style={styles.card}
                accessible
                accessibilityLabel={`Frase: ${state.currentPhrase.textWithBlanks}`}
              >
                <Text allowFontScaling style={styles.eyebrow}>
                  {state.currentPhrase.reference
                    ? `${state.currentPhrase.pack} · Referência oculta`
                    : state.currentPhrase.pack}
                </Text>
                <Text allowFontScaling style={styles.phraseText}>
                  {renderPhraseBody(state.currentPhrase.textWithBlanks)}
                </Text>
              </View>

              {activeBlank ? (
                <View style={styles.card}>
                  {state.currentPhrase.blanks.length > 1 ? (
                    <View style={styles.chipWrap}>
                      {state.currentPhrase.blanks.map((blank) => {
                        const chosen = state.answersByIndex[blank.index];
                        return (
                          <ExpressiveChip
                            key={blank.index}
                            label={
                              chosen
                                ? `Lacuna ${blank.index}: ${chosen}`
                                : `Lacuna ${blank.index}`
                            }
                            icon={chosen ? 'check-circle' : undefined}
                            selected={activeBlank.index === blank.index}
                            onPress={() => actions.selectBlank(blank.index)}
                          />
                        );
                      })}
                    </View>
                  ) : (
                    <Text allowFontScaling style={styles.sectionLabel}>
                      Escolha a palavra correta (A–D)
                    </Text>
                  )}

                  <View style={styles.optionsList}>
                    {activeBlank.options.map((option, idx) => {
                      const letter = OPTION_LETTERS[idx] ?? 'A';
                      const isSelected =
                        state.answersByIndex[activeBlank.index] === option;
                      const isEliminated =
                        state.usedHint &&
                        Boolean(activeHint?.eliminatedOptions.includes(option));

                      return (
                        <FraseOptionTile
                          key={`${activeBlank.index}-${option}`}
                          letter={letter}
                          option={option}
                          isSelected={isSelected}
                          isEliminated={isEliminated}
                          onPress={() =>
                            actions.setAnswer(activeBlank.index, option)
                          }
                        />
                      );
                    })}
                  </View>

                  <View style={styles.actionStack}>
                    <ExpressiveButton
                      label={state.usedHint ? 'Dica usada (+5 pts)' : 'Dica 50/50'}
                      icon="lightbulb-outline"
                      variant="secondary"
                      disabled={state.usedHint}
                      onPress={actions.revealHint}
                    />
                    <ExpressiveButton
                      label="Conferir"
                      icon="check-circle"
                      variant="primaryJumbo"
                      onPress={actions.submitAnswers}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {!state.loading &&
          state.phase === 'review' &&
          state.currentTeam &&
          state.currentPhrase ? (
            <View style={styles.sectionStack}>
              <View
                style={styles.card}
                accessible
                accessibilityLabel={
                  state.currentPhrase.reference
                    ? `Referência revelada: ${state.currentPhrase.reference}, tradução ${state.currentPhrase.translation}. ${state.currentPhrase.fullText}`
                    : `Frase completa: ${state.currentPhrase.fullText}`
                }
              >
                <Text allowFontScaling style={styles.eyebrow}>
                  {state.currentPhrase.reference
                    ? `${state.currentPhrase.reference} · ${state.currentPhrase.translation}`
                    : state.currentPhrase.pack}
                </Text>
                <Text allowFontScaling style={styles.phraseText}>
                  {state.currentPhrase.fullText}
                </Text>
                <ExpressiveTag
                  label={`Pontuação (${state.currentTeam.name}): +${state.turnPoints} pts`}
                  icon="star-circle"
                  tone="highlight"
                />
              </View>

              <View style={styles.sectionStack}>
                {state.results.map((item) => (
                  <View
                    key={item.index}
                    style={[
                      styles.resultCard,
                      item.isCorrect
                        ? styles.resultCardCorrect
                        : styles.resultCardWrong,
                    ]}
                    accessible
                    accessibilityLabel={`Lacuna ${item.index}: ${
                      item.isCorrect ? 'correta' : 'errada'
                    }. Esperado ${item.expectedAnswer}.`}
                  >
                    <View style={styles.resultHeader}>
                      <MaterialCommunityIcons
                        name={item.isCorrect ? 'check-circle' : 'close-circle'}
                        size={activeTokens.semantic.icon.md}
                        color={
                          item.isCorrect
                            ? activeTokens.semantic.color.success
                            : activeTokens.semantic.color.error
                        }
                      />
                      <Text allowFontScaling style={styles.resultTitle}>
                        {`Lacuna ${item.index} · +${item.pointsAwarded} pts`}
                      </Text>
                    </View>

                    <Text allowFontScaling style={styles.bodyText}>
                      {`Sua resposta: ${item.userAnswer || '(em branco)'}`}
                    </Text>
                    <Text allowFontScaling style={styles.expectedText}>
                      {`Palavra correta: ${item.expectedAnswer}`}
                    </Text>
                  </View>
                ))}
              </View>

              {state.error ? (
                <FeedbackBanner
                  testID="frase-review-error"
                  message={state.error}
                  kind={state.inlineErrorVisualKind ?? 'generic'}
                  onDismiss={actions.dismissError}
                />
              ) : null}

              <ExpressiveButton
                label={
                  state.currentPhraseIndex + 1 >= state.phrases.length
                    ? 'Finalizar Partida'
                    : 'Próxima Frase'
                }
                icon="arrow-right-circle"
                variant="primaryJumbo"
                onPress={() => {
                  void actions.nextTurn();
                }}
              />
            </View>
          ) : null}

          {!state.loading && state.phase === 'finished' ? (
            <View style={styles.sectionStack}>
              <View style={styles.winnerBanner}>
                <MaterialCommunityIcons
                  name="trophy"
                  size={activeTokens.semantic.icon.lg}
                  color={activeTokens.semantic.color.onHighlight}
                />
                <View style={styles.winnerTextWrap}>
                  <Text allowFontScaling style={styles.winnerTitle}>
                    Partida Concluída!
                  </Text>
                  <Text allowFontScaling style={styles.winnerSub}>
                    Os pontos conquistados foram somados ao Placar Geral do PG.
                  </Text>
                </View>
              </View>

              <View style={styles.card}>
                <Text allowFontScaling style={styles.cardTitle}>
                  Resultado da Partida
                </Text>

                <View style={styles.summaryList}>
                  {rankedTeams.map((team, idx) => {
                    const isLeader = idx === 0;
                    const points = state.sessionScoresByTeamId[team.id] ?? 0;
                    return (
                      <View
                        key={team.id}
                        style={[
                          styles.summaryRow,
                          isLeader && styles.summaryRowLeader,
                        ]}
                      >
                        <Text allowFontScaling style={styles.summaryTeamName}>
                          {`${idx + 1}º · ${team.name}`}
                        </Text>
                        <ExpressiveTag
                          label={`+${points} pts`}
                          tone={isLeader ? 'highlight' : 'action'}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>

              <View style={styles.actionStack}>
                <ExpressiveButton
                  label="Ir para o Placar Final"
                  icon="trophy"
                  variant="primaryJumbo"
                  onPress={actions.goToScoreboard}
                />
                <ExpressiveButton
                  label="Jogar Novamente"
                  icon="refresh"
                  variant="outlined"
                  onPress={actions.restartMatch}
                />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <ConfirmModal
          visible={state.exitConfirmVisible}
          title="Sair de Complete a Frase?"
          description="O cronômetro está pausado. Se sair agora, a partida atual será encerrada."
          confirmLabel="Sair para o Início"
          cancelLabel="Continuar Jogando"
          confirmIcon="exit-to-app"
          icon="alert-circle-outline"
          onConfirm={actions.confirmExit}
          onCancel={actions.cancelExit}
        />
      </View>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { card, banner } = activeTokens.component;
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    scrollContent: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: space.md,
      paddingTop: space.md,
      paddingBottom: space['3xl'],
      gap: space.md,
    },
    sectionStack: {
      gap: space.md,
    },
    centerBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: space['2xl'],
      gap: space.md,
    },
    card: {
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.border,
      padding: card.padding,
      gap: space.md,
      elevation: elevation.card,
    },
    cardTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
    },
    heroTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
    },
    eyebrow: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.action,
    },
    sectionLabel: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurfaceMuted,
    },
    bodyText: {
      flexShrink: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
    },
    helperText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      flexWrap: 'wrap',
    },
    timerTeamWrap: {
      flexShrink: 1,
      maxWidth: '100%',
    },
    phraseText: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    phraseBlankFilled: {
      color: color.action,
      textDecorationLine: 'underline',
    },
    phraseBlankEmpty: {
      color: color.secondary,
    },
    optionsList: {
      gap: space.sm,
    },
    actionStack: {
      gap: space.sm,
    },
    resultCard: {
      backgroundColor: card.bg,
      borderWidth: border.thin,
      padding: space.md,
      gap: space.sm,
    },
    resultCardCorrect: {
      borderColor: banner.success.border,
      borderRadius: radius.lg,
    },
    resultCardWrong: {
      borderColor: banner.error.border,
      borderRadius: radius.sm,
    },
    resultHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    resultTitle: {
      flex: 1,
      flexShrink: 1,
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    expectedText: {
      flexShrink: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    winnerBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      backgroundColor: color.highlight,
      borderColor: card.borderLeader,
      borderWidth: border.focus,
      borderRadius: card.radius,
      padding: space.lg,
      elevation: elevation.card,
    },
    winnerTextWrap: {
      flex: 1,
      gap: space.xs,
    },
    winnerTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onHighlight,
    },
    winnerSub: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onHighlight,
    },
    summaryList: {
      gap: space.sm,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.sm,
      backgroundColor: color.surface,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
    },
    summaryRowLeader: {
      backgroundColor: color.highlightContainer,
      borderColor: card.borderLeader,
    },
    summaryTeamName: {
      flex: 1,
      flexShrink: 1,
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
  });
};

export default FraseScreen;
