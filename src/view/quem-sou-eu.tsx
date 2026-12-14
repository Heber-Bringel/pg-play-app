import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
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
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { FeedbackBurst } from '@/view/components/feedbackBurst';
import { useAppBackgroundPause } from '@/view/components/useAppBackgroundPause';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  QUEM_SOU_EU_DURATION_OPTIONS,
  QUEM_SOU_EU_FEEDBACK_DURATION_MS,
  QUEM_SOU_EU_ROUNDS_OPTIONS,
  useQuemSouEuViewModel,
} from '@/viewmodel/useQuemSouEuViewModel';

const QuemSouEuScreen = () => {
  const [state, actions] = useQuemSouEuViewModel();
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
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
    !state.loading &&
      (state.phase === 'playing' || state.phase === 'countdown') &&
      !state.exitConfirmVisible,
    actions.requestExit
  );

  const hasEnoughTeams = state.teams.length >= 2;
  const hitResults = state.turnResults.filter((item) => item.outcome === 'hit');
  const passResults = state.turnResults.filter(
    (item) => item.outcome === 'pass'
  );
  const isHitFeedback = state.lastFeedback?.outcome === 'hit';
  const isPassFeedback = state.lastFeedback?.outcome === 'pass';

  const isPlayingActive =
    !state.loading && state.phase === 'playing' && Boolean(state.currentCard);
  const isCompactStage =
    !state.loading &&
    isLandscape &&
    (state.phase === 'handoff' || state.phase === 'countdown');

  const defaultTopBar = (
    <ArenaTopBar
      exitLabel="Sair"
      onExit={actions.requestExit}
      rightSlot={
        <View style={styles.tagSlot}>
          <ExpressiveTag
            label="Quem Sou Eu?"
            icon="account-question-outline"
            tone="action"
          />
        </View>
      }
    />
  );

  return (
    <FadeThroughView>
      <View
        style={[
          styles.root,
          isHitFeedback ? styles.rootHitFlash : null,
          isPassFeedback ? styles.rootPassFlash : null,
        ]}
      >
        {isPlayingActive && state.currentCard ? (
          <View
            style={[
              styles.playingStage,
              isLandscape ? styles.playingStageLandscape : null,
              {
                paddingBottom:
                  (isLandscape
                    ? activeTokens.semantic.space.md
                    : activeTokens.semantic.space.lg) + insets.bottom,
              },
            ]}
          >
            <ArenaTopBar
              exitLabel="Sair"
              onExit={actions.requestExit}
              rightSlot={
                <View style={styles.playingRightGroup}>
                  {isLandscape ? (
                    <View style={styles.playingMetaRow}>
                      <View style={styles.tagSlot}>
                        <ExpressiveTag
                          label={state.currentTeam?.name ?? 'Equipe'}
                          icon="account-group"
                          tone="secondary"
                        />
                      </View>
                      <View style={styles.tagSlot}>
                        <ExpressiveTag
                          label={state.currentCard.pack}
                          icon="tag-outline"
                          tone="action"
                        />
                      </View>
                    </View>
                  ) : null}
                  <ExpressiveTimer
                    secondsRemaining={state.secondsRemaining}
                    reduceMotion={state.reduceMotion}
                  />
                </View>
              }
            />

            {state.sensorError ? (
              <FeedbackBanner
                testID="quem-sou-eu-sensor-error"
                message={state.sensorError}
                kind="generic"
                primaryActionLabel="Usar Modo Botões"
                onPrimaryAction={actions.switchToButtonsMode}
                onDismiss={actions.dismissSensorError}
              />
            ) : null}

            {state.error ? (
              <FeedbackBanner
                testID="quem-sou-eu-playing-error"
                message={state.error}
                kind={state.inlineErrorVisualKind ?? 'generic'}
                onDismiss={actions.dismissError}
              />
            ) : null}

            {!isLandscape ? (
              <View style={styles.playingTeamRow}>
                <ExpressiveTag
                  label={state.currentTeam?.name ?? 'Equipe'}
                  icon="account-group"
                  tone="secondary"
                />
              </View>
            ) : null}

            <View
              style={[
                styles.foreheadCard,
                isLandscape ? styles.foreheadCardLandscape : null,
                isHitFeedback ? styles.foreheadCardHit : null,
                isPassFeedback ? styles.foreheadCardPass : null,
              ]}
              accessible
              accessibilityLabel={`Carta atual: ${state.currentCard.name}. Tema: ${state.currentCard.pack}`}
            >
              {state.sensorError ? (
              <FeedbackBanner
                testID="quem-sou-eu-sensor-error"
                message={state.sensorError}
                kind="generic"
                primaryActionLabel="Usar Modo Botões"
                onPrimaryAction={actions.switchToButtonsMode}
                onDismiss={actions.dismissSensorError}
              />
            ) : null}

            {state.error ? (
              <FeedbackBanner
                testID="quem-sou-eu-playing-error"
                message={state.error}
                kind={state.inlineErrorVisualKind ?? 'generic'}
                onDismiss={actions.dismissError}
              />
            ) : null}

            {!isLandscape ? (
                <View
                  style={[
                    styles.centeredTagWrap,
                    state.lastFeedback ? styles.hiddenTag : null,
                  ]}
                >
                  <ExpressiveTag
                    label={state.currentCard.pack}
                    icon="tag-outline"
                    tone="action"
                  />
                </View>
              ) : null}

              {state.lastFeedback ? (
                <FeedbackBurst
                  key={state.lastFeedback.seq}
                  triggerKey={state.lastFeedback.seq}
                  durationMs={QUEM_SOU_EU_FEEDBACK_DURATION_MS}
                  reduceMotion={state.reduceMotion}
                  emphasis="soft"
                  tone={isHitFeedback ? 'success' : 'highlight'}
                  icon={isHitFeedback ? 'check-circle' : 'skip-next'}
                  label={isHitFeedback ? 'ACERTOU! +10 pts' : 'PASSOU'}
                  accessibilityLabel={
                    isHitFeedback ? 'Acertou! Mais 10 pontos' : 'Passou a carta'
                  }
                />
              ) : null}

              <Text
                allowFontScaling
                style={[
                  styles.foreheadWord,
                  isHitFeedback ? styles.feedbackTextHit : null,
                  isPassFeedback ? styles.feedbackTextPass : null,
                ]}
              >
                {state.currentCard.name}
              </Text>

              <Text
                allowFontScaling
                style={[
                  styles.turnScoreLine,
                  isHitFeedback ? styles.feedbackTextHit : null,
                  isPassFeedback ? styles.feedbackTextPass : null,
                ]}
              >
                Pontos no turno: +{state.turnPoints} pts · Acertos:{' '}
                {hitResults.length}
              </Text>
            </View>

            {state.tiltEnabled ? (
              <View
                style={styles.jumboActions}
                accessible
                accessibilityLabel="Modo inclinação: incline para baixo para acertar ou para cima para passar"
              >
                <Text allowFontScaling style={styles.helperText}>
                  Incline para baixo: Acertou! (+10 pts) · Incline para cima:
                  Passar
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.jumboActions,
                  isLandscape ? styles.jumboActionsRow : null,
                ]}
              >
                {isLandscape ? (
                  <>
                    <View style={styles.actionSlot}>
                      <ExpressiveButton
                        label="Passar"
                        icon="skip-next"
                        variant="tonalJumbo"
                        onPress={actions.registerPass}
                      />
                    </View>
                    <View style={styles.actionSlot}>
                      <ExpressiveButton
                        label="Acertou! (+10 pts)"
                        icon="check-circle"
                        variant="successJumbo"
                        onPress={actions.registerHit}
                      />
                    </View>
                  </>
                ) : (
                  <>
                    <ExpressiveButton
                      label="Acertou! (+10 pts)"
                      icon="check-circle"
                      variant="successJumbo"
                      onPress={actions.registerHit}
                    />
                    <ExpressiveButton
                      label="Passar"
                      icon="skip-next"
                      variant="tonalJumbo"
                      onPress={actions.registerPass}
                    />
                  </>
                )}
              </View>
            )}
          </View>
        ) : (
          <>
            {isCompactStage ? (
              <>
                <View style={styles.topBarWrap}>{defaultTopBar}</View>
                <View
                  style={[
                    styles.compactStage,
                    {
                      paddingBottom:
                        activeTokens.semantic.space.md + insets.bottom,
                    },
                  ]}
                >
                {state.error ? (
                  <FeedbackBanner
                    testID="quem-sou-eu-compact-error"
                    message={state.error}
                    kind={state.inlineErrorVisualKind ?? 'generic'}
                    onDismiss={actions.dismissError}
                  />
                ) : null}
                {state.phase === 'handoff' && state.currentTeam ? (
                  <View style={styles.handoffCardLandscape}>
                    <View style={styles.centeredTagWrap}>
                      <ExpressiveTag
                        label={`Rodada ${state.currentRound} de ${state.roundsPerTeam}`}
                        icon="flag-checkered"
                        tone="secondary"
                      />
                    </View>
                    <Text allowFontScaling style={styles.handoffTitle}>
                      Vez da Equipe {state.currentTeam.name}
                    </Text>
                    <Text allowFontScaling style={styles.handoffSubtitle}>
                      Representante, segure o celular na testa com a tela virada
                      para a equipe.
                    </Text>
                    <View style={styles.fullWidthAction}>
                      <ExpressiveButton
                        label="Estou Pronto!"
                        icon="check-bold"
                        variant="primaryJumbo"
                        onPress={actions.startTurn}
                      />
                    </View>
                  </View>
                ) : null}

                {state.phase === 'countdown' && state.preGameStep !== null ? (
                  <TurnCountdownOverlay
                    step={state.preGameStep}
                    title={`Vez da equipe ${state.currentTeam?.name ?? 'Equipe'}, vamos lá!`}
                    caption="Posicione o celular na testa!"
                    helperText="A equipe já pode se preparar para dar dicas sem falar o nome."
                    reduceMotion={state.reduceMotion}
                  />
                ) : null}
                </View>
              </>
            ) : (
              <ScrollView
                contentContainerStyle={[
                  styles.scrollContent,
                  {
                    paddingBottom:
                      activeTokens.semantic.space.xl + insets.bottom,
                  },
                ]}
                showsVerticalScrollIndicator={false}
              >
                {defaultTopBar}
                {state.error ? (
                  <FeedbackBanner
                    testID="quem-sou-eu-error-banner"
                    message={state.error}
                    kind={state.inlineErrorVisualKind ?? 'generic'}
                    onDismiss={actions.dismissError}
                  />
                ) : null}

                {!state.loading && state.loadError ? (
                  <ErrorStateCard
                    testID="quem-sou-eu-load-error-card"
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

                {state.loading ? (
                  <View
                    style={styles.centerBox}
                    accessible
                    accessibilityLabel="Carregando Quem Sou Eu?"
                  >
                    <MaterialCommunityIcons
                      name="account-question-outline"
                      size={activeTokens.semantic.icon.lg}
                      color={activeTokens.semantic.color.action}
                    />
                    <Text allowFontScaling style={styles.helperText}>
                      Preparando cartas temáticas...
                    </Text>
                  </View>
                ) : null}

                {!state.loading &&
                !state.loadError &&
                state.phase === 'setup' &&
                !hasEnoughTeams ? (
                  <View style={styles.sectionStack}>
                    <EmptyStateCard
                      title="Equipes Insuficientes"
                      description="Cadastre pelo menos 2 equipes para jogar Quem Sou Eu?."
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
                        Um representante segura o celular na testa enquanto a
                        equipe dá dicas sem dizer o nome. Escolha o modo de
                        controle: Inclinação (para baixo acerta +10 pts, para cima
                        passa) ou Botões na tela.
                      </Text>
                    </View>

                    <View style={styles.card}>
                      <Text allowFontScaling style={styles.sectionLabel}>
                        Pacotes de Temas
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
                          testID="quem-sou-eu-pack-warning"
                          tone="warning"
                          kind="validation"
                          message={state.packWarning}
                          onDismiss={actions.dismissPackWarning}
                        />
                      ) : null}

                      <Text allowFontScaling style={styles.sectionLabel}>
                        Tempo por Turno
                      </Text>
                      <View style={styles.chipWrap}>
                        {QUEM_SOU_EU_DURATION_OPTIONS.map((seconds) => {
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
                        Rodadas por Equipe
                      </Text>
                      <View style={styles.chipWrap}>
                        {QUEM_SOU_EU_ROUNDS_OPTIONS.map((count) => {
                          const isSelected = state.roundsPerTeam === count;
                          return (
                            <ExpressiveChip
                              key={count}
                              label={`${count}`}
                              icon={isSelected ? 'check' : undefined}
                              selected={isSelected}
                              onPress={() => actions.selectRoundsPerTeam(count)}
                            />
                          );
                        })}
                      </View>

                      <Text allowFontScaling style={styles.sectionLabel}>
                        Modo de Controle
                      </Text>
                      <View style={styles.chipWrap}>
                        {state.tiltAvailable ? (
                          <ExpressiveChip
                            label="Inclinação"
                            icon="screen-rotation"
                            selected={state.tiltEnabled}
                            onPress={() => actions.setTiltEnabled(true)}
                          />
                        ) : null}
                        <ExpressiveChip
                          label="Botões"
                          icon="gesture-tap-button"
                          selected={!state.tiltEnabled}
                          onPress={() => actions.setTiltEnabled(false)}
                        />
                      </View>

                      {!state.tiltAvailable ? (
                        <Text allowFontScaling style={styles.helperText}>
                          Sensor de inclinação indisponível neste aparelho. Use o
                          modo Botões.
                        </Text>
                      ) : null}
                    </View>

                    {state.error ? (
                      <FeedbackBanner
                        testID="quem-sou-eu-setup-error"
                        message={state.error}
                        kind={state.inlineErrorVisualKind ?? 'generic'}
                        onDismiss={actions.dismissError}
                      />
                    ) : null}

                    <ExpressiveButton
                      label="Iniciar Partida"
                      icon="play"
                      variant="primaryJumbo"
                      disabled={
                        !hasEnoughTeams || state.selectedPacks.length === 0
                      }
                      onPress={() => {
                        void actions.startMatch();
                      }}
                    />
                  </View>
                ) : null}

                {!state.loading &&
                state.phase === 'handoff' &&
                state.currentTeam ? (
                  <View style={styles.sectionStack}>
                    <View style={styles.handoffCard}>
                      <View style={styles.centeredTagWrap}>
                        <ExpressiveTag
                          label={`Rodada ${state.currentRound} de ${state.roundsPerTeam}`}
                          icon="flag-checkered"
                          tone="secondary"
                        />
                      </View>
                      <Text allowFontScaling style={styles.handoffTitle}>
                        Vez da Equipe {state.currentTeam.name}
                      </Text>
                      <Text allowFontScaling style={styles.handoffSubtitle}>
                        Representante, segure o celular na testa com a tela virada
                        para a equipe.
                      </Text>
                      <Text allowFontScaling style={styles.helperText}>
                        {state.tiltEnabled
                          ? 'Modo Inclinação: incline para baixo ao acertar (+10 pts) ou para cima para passar.'
                          : 'Modo Botões: use os botões Acertou! e Passar na tela.'}
                      </Text>
                      <View style={styles.fullWidthAction}>
                        <ExpressiveButton
                          label="Estou Pronto!"
                          icon="check-bold"
                          variant="primaryJumbo"
                          onPress={actions.startTurn}
                        />
                      </View>
                    </View>
                  </View>
                ) : null}

                {!state.loading &&
                state.phase === 'countdown' &&
                state.preGameStep !== null ? (
                  <View style={styles.sectionStack}>
                    <TurnCountdownOverlay
                      step={state.preGameStep}
                      title={`Vez da equipe ${state.currentTeam?.name ?? 'Equipe'}, vamos lá!`}
                      caption="Posicione o celular na testa!"
                      helperText="A equipe já pode se preparar para dar dicas sem falar o nome."
                      reduceMotion={state.reduceMotion}
                    />
                  </View>
                ) : null}

                {!state.loading && state.phase === 'summary' ? (
                  <View style={styles.sectionStack}>
                    <View style={styles.card}>
                      <ExpressiveTag
                        label="Fim do Turno"
                        icon="timer-off-outline"
                        tone="secondary"
                      />
                      <Text allowFontScaling style={styles.cardTitle}>
                        Resumo — {state.currentTeam?.name ?? 'Equipe'}
                      </Text>
                      <Text allowFontScaling style={styles.summaryPoints}>
                        +{state.turnPoints} pontos no turno
                      </Text>
                      <Text allowFontScaling style={styles.bodyText}>
                        Acertos: {hitResults.length} · Passes:{' '}
                        {passResults.length}
                      </Text>

                      {state.deckExhausted ? (
                        <Text allowFontScaling style={styles.helperText}>
                          Todas as cartas dos pacotes escolhidos foram utilizadas!
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.card}>
                      <Text allowFontScaling style={styles.sectionLabel}>
                        Cartas do Turno
                      </Text>
                      {state.turnResults.length === 0 ? (
                        <Text allowFontScaling style={styles.helperText}>
                          Nenhuma carta registrada neste turno.
                        </Text>
                      ) : (
                        <View style={styles.resultList}>
                          {state.turnResults.map((item) => {
                            const isHit = item.outcome === 'hit';
                            return (
                              <View
                                key={item.card.id}
                                style={[
                                  styles.resultRow,
                                  isHit
                                    ? styles.resultRowHit
                                    : styles.resultRowPass,
                                ]}
                              >
                                <MaterialCommunityIcons
                                  name={isHit ? 'check-circle' : 'skip-next'}
                                  size={activeTokens.semantic.icon.md}
                                  color={
                                    isHit
                                      ? activeTokens.semantic.color.success
                                      : activeTokens.semantic.color.onSurfaceMuted
                                  }
                                />
                                <View style={styles.resultInfo}>
                                  <Text
                                    allowFontScaling
                                    style={styles.resultWord}
                                  >
                                    {item.card.name}
                                  </Text>
                                  <Text
                                    allowFontScaling
                                    style={styles.resultMeta}
                                  >
                                    {item.card.pack} ·{' '}
                                    {isHit
                                      ? 'Acertou (+10 pts)'
                                      : 'Passou (0 pts)'}
                                  </Text>
                                  {item.card.hint ? (
                                    <Text
                                      allowFontScaling
                                      style={styles.resultHint}
                                    >
                                      {item.card.hint}
                                    </Text>
                                  ) : null}
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      )}

                      {state.error ? (
                        <FeedbackBanner
                          testID="quem-sou-eu-summary-error"
                          message={state.error}
                          kind={state.inlineErrorVisualKind ?? 'generic'}
                          onDismiss={actions.dismissError}
                        />
                      ) : null}

                      <ExpressiveButton
                        label="Próxima Equipe"
                        icon="arrow-right"
                        variant="primaryJumbo"
                        onPress={() => {
                          void actions.nextTurn();
                        }}
                      />
                    </View>
                  </View>
                ) : null}

                {!state.loading && state.phase === 'finished' ? (
                  <View style={styles.sectionStack}>
                    <View style={styles.card}>
                      <ExpressiveTag
                        label="Partida Concluída"
                        icon="trophy"
                        tone="success"
                      />
                      <Text allowFontScaling style={styles.cardTitle}>
                        Quem Sou Eu? Encerrado!
                      </Text>
                      <Text allowFontScaling style={styles.bodyText}>
                        {state.deckExhausted
                          ? 'Todas as cartas dos pacotes selecionados foram usadas. Os pontos foram somados ao placar geral!'
                          : 'Todas as rodadas foram concluídas e os pontos foram somados ao placar geral!'}
                      </Text>

                      <View style={styles.resultList}>
                        {state.teams.map((team) => (
                          <View key={team.id} style={styles.scoreSummaryRow}>
                            <Text allowFontScaling style={styles.resultWord}>
                              {team.name}
                            </Text>
                            <Text
                              allowFontScaling
                              style={styles.scoreSummaryPoints}
                            >
                              +{state.sessionScoresByTeamId[team.id] ?? 0} pts
                            </Text>
                          </View>
                        ))}
                      </View>

                      <View style={styles.jumboActions}>
                        <ExpressiveButton
                          label="Ir para o Placar Final"
                          icon="trophy"
                          variant="primaryJumbo"
                          onPress={actions.goToScoreboard}
                        />
                        <ExpressiveButton
                          label="Jogar Novamente"
                          icon="replay"
                          variant="tonal"
                          onPress={actions.restartMatch}
                        />
                      </View>
                    </View>
                  </View>
                ) : null}
              </ScrollView>
            )}
          </>
        )}

        <ConfirmModal
          visible={state.exitConfirmVisible}
          title="Sair de Quem Sou Eu?"
          description="O cronômetro está pausado. Se sair agora, o turno em andamento será encerrado."
          confirmLabel="Sair para o Início"
          cancelLabel="Continuar Jogando"
          onConfirm={actions.confirmExit}
          onCancel={actions.cancelExit}
        />
      </View>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    root: {
      flex: 1,
    },
    rootHitFlash: {
      backgroundColor: activeTokens.semantic.color.successContainer,
    },
    rootPassFlash: {
      backgroundColor: activeTokens.semantic.color.highlightContainer,
    },
    topBarWrap: {
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: activeTokens.semantic.space.md,
      paddingTop: activeTokens.semantic.space.md,
      paddingBottom: activeTokens.semantic.space.sm,
    },
    playingStage: {
      flex: 1,
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: activeTokens.semantic.space.md,
      paddingTop: activeTokens.semantic.space.md,
      paddingBottom: activeTokens.semantic.space.lg,
      gap: activeTokens.semantic.space.md,
      justifyContent: 'space-between',
    },
    playingStageLandscape: {
      paddingBottom: activeTokens.semantic.space.md,
      gap: activeTokens.semantic.space.md,
    },
    playingRightGroup: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: activeTokens.semantic.space.sm,
    },
    playingMetaRow: {
      flexShrink: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      flexWrap: 'wrap',
      gap: activeTokens.semantic.space.sm,
    },
    playingTeamRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: activeTokens.semantic.space.sm,
    },
    compactStage: {
      flex: 1,
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: activeTokens.semantic.space.md,
      paddingBottom: activeTokens.semantic.space.md,
      justifyContent: 'center',
    },
    scrollContent: {
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      padding: activeTokens.semantic.space.md,
      paddingBottom: activeTokens.semantic.space.xl,
      gap: activeTokens.semantic.space.md,
    },
    sectionStack: {
      gap: activeTokens.semantic.space.md,
    },
    card: {
      backgroundColor: activeTokens.component.card.bg,
      borderRadius: activeTokens.component.card.radius,
      borderWidth: activeTokens.semantic.border.thin,
      borderColor: activeTokens.component.card.border,
      padding: activeTokens.component.card.padding,
      gap: activeTokens.semantic.space.md,
    },
    cardTitle: {
      fontFamily: activeTokens.semantic.font.title.family,
      fontSize: activeTokens.semantic.font.title.size,
      fontWeight: activeTokens.semantic.font.title.weight,
      lineHeight: activeTokens.semantic.font.title.lineHeight,
      color: activeTokens.semantic.color.onSurface,
    },
    sectionLabel: {
      fontFamily: activeTokens.semantic.font.label.family,
      fontSize: activeTokens.semantic.font.label.size,
      fontWeight: activeTokens.semantic.font.label.weight,
      lineHeight: activeTokens.semantic.font.label.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    bodyText: {
      fontFamily: activeTokens.semantic.font.body.family,
      fontSize: activeTokens.semantic.font.body.size,
      fontWeight: activeTokens.semantic.font.body.weight,
      lineHeight: activeTokens.semantic.font.body.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    helperText: {
      fontFamily: activeTokens.semantic.font.body.family,
      fontSize: activeTokens.semantic.font.body.size,
      fontWeight: activeTokens.semantic.font.body.weight,
      lineHeight: activeTokens.semantic.font.body.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
      textAlign: 'center',
    },
    chipWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: activeTokens.semantic.space.sm,
    },
    centerBox: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: activeTokens.semantic.space.xl,
      gap: activeTokens.semantic.space.md,
    },
    centeredTagWrap: {
      alignItems: 'center',
    },
    tagSlot: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    fullWidthAction: {
      width: '100%',
    },
    handoffCard: {
      backgroundColor: activeTokens.component.card.bg,
      borderRadius: activeTokens.semantic.radius.xl,
      borderWidth: activeTokens.semantic.border.thin,
      borderColor: activeTokens.component.card.border,
      padding: activeTokens.semantic.space.lg,
      alignItems: 'center',
      gap: activeTokens.semantic.space.md,
    },
    handoffCardLandscape: {
      flex: 1,
      backgroundColor: activeTokens.component.card.bg,
      borderRadius: activeTokens.semantic.radius.xl,
      borderWidth: activeTokens.semantic.border.thin,
      borderColor: activeTokens.component.card.border,
      padding: activeTokens.semantic.space.md,
      alignItems: 'center',
      justifyContent: 'center',
      gap: activeTokens.semantic.space.sm,
    },
    handoffTitle: {
      fontFamily: activeTokens.semantic.font.title.family,
      fontSize: activeTokens.semantic.font.title.size,
      fontWeight: activeTokens.semantic.font.title.weight,
      lineHeight: activeTokens.semantic.font.title.lineHeight,
      color: activeTokens.semantic.color.onSurface,
      textAlign: 'center',
    },
    handoffSubtitle: {
      fontFamily: activeTokens.semantic.font.subtitle.family,
      fontSize: activeTokens.semantic.font.subtitle.size,
      fontWeight: activeTokens.semantic.font.subtitle.weight,
      lineHeight: activeTokens.semantic.font.subtitle.lineHeight,
      color: activeTokens.semantic.color.onSurface,
      textAlign: 'center',
    },
    hiddenTag: {
      opacity: 0,
    },
    feedbackTextHit: {
      color: activeTokens.semantic.color.onSuccess,
    },
    feedbackTextPass: {
      color: activeTokens.semantic.color.onHighlight,
    },
    foreheadCard: {
      flex: 1,
      backgroundColor: activeTokens.component.card.bg,
      borderRadius: activeTokens.semantic.radius.xl,
      borderWidth: activeTokens.semantic.border.focus,
      borderColor: activeTokens.semantic.color.action,
      paddingVertical: activeTokens.semantic.space.lg,
      paddingHorizontal: activeTokens.semantic.space.lg,
      alignItems: 'center',
      justifyContent: 'center',
      gap: activeTokens.semantic.space.md,
    },
    foreheadCardHit: {
      backgroundColor: activeTokens.semantic.color.success,
      borderColor: activeTokens.component.banner.success.border,
    },
    foreheadCardPass: {
      backgroundColor: activeTokens.semantic.color.highlight,
      borderColor: activeTokens.component.card.borderLeader,
    },
    foreheadCardLandscape: {
      paddingVertical: activeTokens.semantic.space.md,
      gap: activeTokens.semantic.space.sm,
    },
    foreheadWord: {
      fontFamily: activeTokens.semantic.font.display.family,
      fontSize: activeTokens.semantic.font.display.size,
      fontWeight: activeTokens.semantic.font.display.weight,
      lineHeight: activeTokens.semantic.font.display.lineHeight,
      color: activeTokens.semantic.color.onSurface,
      textAlign: 'center',
    },
    turnScoreLine: {
      fontFamily: activeTokens.semantic.font.label.family,
      fontSize: activeTokens.semantic.font.label.size,
      fontWeight: activeTokens.semantic.font.label.weight,
      lineHeight: activeTokens.semantic.font.label.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    jumboActions: {
      gap: activeTokens.semantic.space.md,
    },
    jumboActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionSlot: {
      flex: 1,
    },
    summaryPoints: {
      fontFamily: activeTokens.semantic.font.title.family,
      fontSize: activeTokens.semantic.font.title.size,
      fontWeight: activeTokens.semantic.font.title.weight,
      lineHeight: activeTokens.semantic.font.title.lineHeight,
      color: activeTokens.semantic.color.success,
    },
    resultList: {
      gap: activeTokens.semantic.space.sm,
    },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: activeTokens.semantic.space.sm,
      padding: activeTokens.semantic.space.md,
      borderRadius: activeTokens.semantic.radius.md,
      borderWidth: activeTokens.semantic.border.thin,
    },
    resultRowHit: {
      backgroundColor: activeTokens.semantic.color.successContainer,
      borderColor: activeTokens.component.banner.success.border,
    },
    resultRowPass: {
      backgroundColor: activeTokens.semantic.color.surfaceVariant,
      borderColor: activeTokens.semantic.color.outline,
    },
    resultInfo: {
      flex: 1,
      gap: activeTokens.semantic.space.xs,
    },
    resultWord: {
      fontFamily: activeTokens.semantic.font.subtitle.family,
      fontSize: activeTokens.semantic.font.subtitle.size,
      fontWeight: activeTokens.semantic.font.subtitle.weight,
      lineHeight: activeTokens.semantic.font.subtitle.lineHeight,
      color: activeTokens.semantic.color.onSurface,
    },
    resultMeta: {
      fontFamily: activeTokens.semantic.font.tag.family,
      fontSize: activeTokens.semantic.font.tag.size,
      fontWeight: activeTokens.semantic.font.tag.weight,
      lineHeight: activeTokens.semantic.font.tag.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    resultHint: {
      fontFamily: activeTokens.semantic.font.body.family,
      fontSize: activeTokens.semantic.font.body.size,
      fontWeight: activeTokens.semantic.font.body.weight,
      lineHeight: activeTokens.semantic.font.body.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    scoreSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: activeTokens.semantic.space.md,
      backgroundColor: activeTokens.semantic.color.surfaceVariant,
      borderRadius: activeTokens.semantic.radius.md,
    },
    scoreSummaryPoints: {
      fontFamily: activeTokens.semantic.font.subtitle.family,
      fontSize: activeTokens.semantic.font.subtitle.size,
      fontWeight: activeTokens.semantic.font.subtitle.weight,
      lineHeight: activeTokens.semantic.font.subtitle.lineHeight,
      color: activeTokens.semantic.color.action,
    },
  });

export default QuemSouEuScreen;
