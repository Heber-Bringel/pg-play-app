import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AdedonhaFillingSection } from '@/view/components/adedonhaFillingSection';
import { AdedonhaLobbySection } from '@/view/components/adedonhaLobbySection';
import { AdedonhaSummarySection } from '@/view/components/adedonhaSummarySection';
import { AdedonhaTallySection } from '@/view/components/adedonhaTallySection';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import {
  ConfirmModal,
  MULTIPLAYER_EXIT_CONFIRM_PROPS,
} from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';
import { RoomConnectionBanner } from '@/view/components/roomConnectionBanner';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import { useAdedonhaViewModel } from '@/viewmodel/useAdedonhaViewModel';

const PHASE_DOT_INDEX = new Map<string, number>([
  ['lobby', 0],
  ['roulette', 0],
  ['filling', 1],
  ['stop_countdown', 1],
  ['tally', 2],
  ['round_summary', 3],
  ['finished', 3],
]);

export type PhaseTransitionProps = {
  phaseKey: string;
  reduceMotion: boolean;
  children: React.ReactNode;
};

const PhaseTransition = ({
  phaseKey,
  reduceMotion,
  children,
}: PhaseTransitionProps) => {
  const activeTokens = useTheme();
  const { motion, space } = activeTokens.semantic;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(
    new Animated.Value(reduceMotion ? 0 : space.sm)
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return undefined;
    }

    opacity.setValue(0);
    translateY.setValue(space.sm);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: motion.duration.short,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [
    motion.duration.short,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    opacity,
    phaseKey,
    reduceMotion,
    space.sm,
    translateY,
  ]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

const AdedonhaScreen = () => {
  const [state, actions] = useAdedonhaViewModel();
  useReduceMotion(actions.setReduceMotion);
  useHardwareBackGuard(
    Boolean(state.room) && !state.confirmingExit,
    actions.handleRequestExit
  );
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  if (state.loading && state.room) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View style={styles.scroll}>
            <View style={styles.screenContent}>
              <ArenaTopBar
                exitLabel="Voltar"
                onExit={actions.handleExitArena}
              />
            </View>
            <View
              style={[
                styles.centerScreen,
                {
                  paddingBottom:
                    activeTokens.semantic.space.lg + insets.bottom,
                },
              ]}
              accessibilityRole="progressbar"
              accessibilityLabel="Conectando à Sala Multiplayer da Adedonha"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.title}
              >
                Conectando à Sala da Adedonha...
              </Text>
            </View>
          </View>
        }
      />
    );
  }

  if (!state.room && state.isRestoringSession) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View style={styles.scroll}>
            <View style={styles.screenContent}>
              <ArenaTopBar
                exitLabel="Voltar"
                onExit={actions.handleExitArena}
              />
            </View>
            <View
              style={[
                styles.centerScreen,
                {
                  paddingBottom:
                    activeTokens.semantic.space.lg + insets.bottom,
                },
              ]}
              accessibilityRole="progressbar"
              accessibilityLabel="Reconectando à sua sala da Adedonha"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.title}
              >
                Reconectando à sua sala...
              </Text>
            </View>
          </View>
        }
      />
    );
  }

  if (!state.room) {
    return (
      <FadeThroughView>
        <KeyboardAvoidingView
          style={styles.scroll}
          behavior="padding"
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.screenContent,
              {
                paddingBottom:
                  activeTokens.semantic.space['3xl'] + insets.bottom,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <MultiplayerEntrySection
              gameTitle="Adedonha · Sala Multiplayer"
              gameDescription="Informe seu apelido para criar uma nova sala como Moderador ou entrar em uma sala existente com código PIN."
              playersTag="2 a 16 jogadores"
              gameIcon="alphabetical-variant"
              isRealtimeEnabled={state.isRealtimeEnabled}
              loading={state.loading}
              isLoadingVisible={state.isLoadingVisible}
              isSlow={state.isSlow}
              error={state.error}
              errorVisualKind={state.errorVisualKind}
              errorFieldTarget={state.errorFieldTarget}
              nicknamePlaceholder="Ex.: Ana ou Lucas"
              nicknameHelperText="Mínimo de 2 letras para aparecer no placar"
              pinPlaceholder="Ex.: A1B2C3"
              initialNickname={state.savedNickname}
              initialRoomCode={state.savedRoomCode}
              demoButtonLabel="Jogar Partida de Exemplo"
              onExitArena={actions.handleExitArena}
              onCreateRoom={actions.handleCreateRoom}
              onJoinRoom={actions.handleJoinRoom}
              onJoinDemoRoom={actions.handleJoinDemoRoom}
              onClearError={actions.handleDismissError}
              onCancelRequest={actions.handleCancelRequest}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </FadeThroughView>
    );
  }

  const { room } = state;
  const isSettingsOpen = room.phase === 'lobby' && state.isLobbySettingsOpen;
  const isFinished = room.phase === 'finished';
  const showPhaseDots =
    room.phase === 'filling' ||
    room.phase === 'stop_countdown' ||
    room.phase === 'tally' ||
    room.phase === 'round_summary';
  const activeDotIndex = PHASE_DOT_INDEX.get(room.phase) ?? 0;

  const answeredCount = room.config.columns.filter(
    (col) => (state.answers[col] ?? '').trim().length >= 2 && !state.fieldErrors[col]
  ).length;

  const resolveCenterTitle = (): string => {
    if (isSettingsOpen) return 'Configurações';
    if (room.phase === 'lobby') return 'Sala de Espera';
    if (room.phase === 'stop_countdown') return 'ADEDONHA!';
    if (room.phase === 'tally') return 'Apuração';
    if (room.phase === 'round_summary') return 'Resumo';
    if (isFinished) return 'Fim de Jogo';
    return `Rodada ${room.currentRound}/${room.config.totalRounds}`;
  };

  // Aviso de espera/erro do servidor (#185 / #187): fica junto às ações da fase,
  // logo abaixo do botão tocado, e não no topo da tela.
  const actionFeedback =
    state.isSlow || state.isActionSlow ? (
      <ServerWaitBanner
        isSlow
        slowMessage={state.isSlow ? undefined : 'Enviando sua jogada...'}
        error={null}
        variant={state.isSlow ? 'card' : 'compact'}
      />
    ) : state.error ? (
      <FeedbackBanner
        message={state.error}
        kind={state.errorVisualKind ?? 'generic'}
        onDismiss={actions.handleDismissError}
        primaryActionLabel={
          state.errorVisualKind === 'connection'
            ? 'Tentar novamente'
            : undefined
        }
        onPrimaryAction={
          state.errorVisualKind === 'connection'
            ? () => {
                void actions.handleRetry();
              }
            : undefined
        }
      />
    ) : null;

  return (
    <FadeThroughView>
      <KeyboardAvoidingView
        style={styles.scroll}
        behavior="padding"
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.screenContent,
            {
              paddingBottom:
                activeTokens.semantic.space['3xl'] + insets.bottom,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <ArenaTopBar
            exitLabel={isSettingsOpen ? 'Voltar' : isFinished ? 'Início' : 'Sair'}
            onExit={
              isSettingsOpen
                ? actions.handleCloseLobbySettings
                : isFinished
                  ? actions.handleExitArena
                  : actions.handleRequestExit
            }
            title={resolveCenterTitle()}
            subtitle={
              room.phase === 'lobby' && !isSettingsOpen
                ? `Rodada ${room.currentRound}/${room.config.totalRounds}`
                : undefined
            }
            centerAccessory={
              showPhaseDots ? (
                <View
                  style={styles.dotsRow}
                  accessible
                  accessibilityLabel={`Etapa ${activeDotIndex + 1} de 4`}
                >
                  {[0, 1, 2, 3].map((idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        idx === activeDotIndex && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              ) : undefined
            }
            rightSlot={
              room.phase === 'lobby' && !isSettingsOpen ? (
                <ExpressiveButton
                  variant="icon"
                  icon="cog-outline"
                  accessibilityLabel="Configurar regras da partida"
                  onPress={actions.handleOpenLobbySettings}
                />
              ) : room.phase === 'filling' ||
                room.phase === 'roulette' ||
                room.phase === 'stop_countdown' ? (
                <ExpressiveTag
                  label={`${answeredCount}/${room.config.columns.length}`}
                  icon="check"
                  tone={
                    answeredCount === room.config.columns.length
                      ? 'success'
                      : 'action'
                  }
                  accessibilityLabel={`${answeredCount} de ${room.config.columns.length} colunas preenchidas`}
                />
              ) : room.phase === 'tally' ? (
                <ExpressiveTag
                  label={`Letra ${room.currentLetter ?? ''}`}
                  tone="action"
                  accessibilityLabel={`Sala ${room.code}, Letra ${room.currentLetter ?? ''}`}
                />
              ) : room.phase === 'round_summary' ? (
                <ExpressiveTag
                  label={`Rodada ${room.currentRound}/${room.config.totalRounds}`}
                  tone="action"
                />
              ) : isFinished ? (
                <ExpressiveTag
                  label={`${room.config.totalRounds} Rodadas`}
                  icon="account-group-outline"
                  tone="neutral"
                />
              ) : undefined
            }
          />

          <RoomConnectionBanner
            connectionStatus={state.connectionStatus}
            roomClosedMessage={state.roomClosedMessage}
            onReturnToEntry={actions.handleReturnToEntry}
            onRetry={actions.handleReconnect}
            reduceMotion={state.reduceMotion}
          />

          <ConfirmModal
            visible={state.confirmingExit}
            {...MULTIPLAYER_EXIT_CONFIRM_PROPS}
            description={
              state.exitConfirmDescription ||
              MULTIPLAYER_EXIT_CONFIRM_PROPS.description
            }
            onCancel={actions.handleCancelExit}
            onConfirm={actions.handleExitArena}
          />

          {!state.isRoomClosed && (
            <PhaseTransition
              phaseKey={`${room.phase}:${isSettingsOpen ? 'settings' : 'main'}`}
              reduceMotion={state.reduceMotion}
            >
              {state.hostTransferNotice ? (
                <FeedbackBanner
                  testID="adedonha-host-transfer-banner"
                  tone="info"
                  icon="crown"
                  title="Moderação transferida"
                  message={state.hostTransferNotice}
                  onDismiss={actions.handleDismissHostTransferNotice}
                  dismissLabel="Fechar aviso de moderação"
                  reduceMotion={state.reduceMotion}
                />
              ) : null}

              {room.phase === 'lobby' && (
                <AdedonhaLobbySection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayerId={state.currentPlayerId}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  isRealtimeEnabled={state.isRealtimeEnabled}
                  moderatorLabel={state.moderatorLabel}
                  isSettingsOpen={state.isLobbySettingsOpen}
                  pinCopied={state.pinCopied}
                  pendingAction={state.pendingAction}
                  reduceMotion={state.reduceMotion}
                  lastJoinedPlayerName={state.lastJoinedPlayerName}
                  recentlyJoinedPlayerIds={state.recentlyJoinedPlayerIds}
                  columnError={
                    state.errorFieldTarget === 'columnName' ? state.error : null
                  }
                  onClearError={actions.handleDismissError}
                  suggestedColumns={state.suggestedColumns}
                  availablePacks={state.availablePacks}
                  selectedPacks={state.selectedPacks}
                  availableLetters={state.availableLetters}
                  onSpinRoulette={actions.handleSpinRoulette}
                  onAddColumn={actions.handleAddColumn}
                  onRemoveColumn={actions.handleRemoveColumn}
                  onTogglePack={actions.handleTogglePack}
                  onRemovePlayer={actions.handleRemovePlayer}
                  onUpdateConfig={actions.handleUpdateConfig}
                  onCopyPin={actions.handleCopyPin}
                  onCloseSettings={actions.handleCloseLobbySettings}
                />
              )}

              {(room.phase === 'filling' ||
                room.phase === 'roulette' ||
                room.phase === 'stop_countdown') && (
                <AdedonhaFillingSection
                  feedback={actionFeedback}
                  room={room}
                  availableLetters={state.availableLetters}
                  onRouletteSpin={actions.handleRouletteSpin}
                  onRouletteLock={actions.handleRouletteLock}
                  onLetterReveal={actions.handleLetterReveal}
                  currentPlayerId={state.currentPlayerId}
                  answers={state.answers}
                  fieldErrors={state.fieldErrors}
                  canTriggerAdedonha={state.canTriggerAdedonha}
                  secondsRemaining={state.secondsRemaining}
                  stopLockSecondsRemaining={state.stopLockSecondsRemaining}
                  lostStopRaceWinner={state.lostStopRaceWinner}
                  incompleteColumnsOnStop={state.incompleteColumnsOnStop}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  reduceMotion={state.reduceMotion}
                  pendingAction={state.pendingAction}
                  submissionSyncStatus={state.submissionSyncStatus}
                  submissionSyncError={state.submissionSyncError}
                  submittedPlayersCount={state.submittedPlayersCount}
                  onChangeAnswer={actions.handleChangeAnswer}
                  onTriggerAdedonha={actions.handleTriggerAdedonha}
                  onRetrySubmitAnswers={actions.handleRetrySubmitAnswers}
                  onFinalizeStopNow={actions.handleFinalizeStopNow}
                  onTimeOut={actions.handleTimeOut}
                />
              )}

              {room.phase === 'tally' && (
                <AdedonhaTallySection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayerId={state.currentPlayerId}
                  currentTallyColumnName={state.currentTallyColumnName}
                  submissions={state.currentColumnSubmissions}
                  missingPlayers={state.missingTallyPlayers}
                  submissionSyncStatus={state.submissionSyncStatus}
                  submissionSyncError={state.submissionSyncError}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  moderatorLabel={state.moderatorLabel}
                  pendingAction={state.pendingAction}
                  reduceMotion={state.reduceMotion}
                  hideFooter={state.isCurrentPlayerHost}
                  onRetrySubmitAnswers={actions.handleRetrySubmitAnswers}
                  onRaiseDoubt={actions.handleRaiseDoubt}
                  onJudgeSubmission={actions.handleJudgeSubmission}
                  onAdvanceTallyColumn={actions.handleAdvanceTallyColumn}
                />
              )}

              {(room.phase === 'round_summary' || room.phase === 'finished') && (
                <AdedonhaSummarySection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayerId={state.currentPlayerId}
                  awards={state.awards}
                  rankedPlayers={state.rankedPlayers}
                  roundSummaryByPlayerId={state.roundSummaryByPlayerId}
                  hasTie={state.hasTie}
                  tieBreakCriterion={state.tieBreakCriterion}
                  reduceMotion={state.reduceMotion}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  moderatorLabel={state.moderatorLabel}
                  pendingAction={state.pendingAction}
                  onAdvanceToNextRound={actions.handleAdvanceToNextRound}
                  onRestartMatch={actions.handleRestartMatch}
                  onGoToScoreboard={actions.handleGoToScoreboard}
                  onExitArena={actions.handleExitArena}
                />
              )}
            </PhaseTransition>
          )}
        </ScrollView>
        {room.phase === 'tally' &&
          !state.isRoomClosed &&
          state.isCurrentPlayerHost && (
            <View
              testID="adedonha-tally-sticky-footer"
              style={[
                styles.tallyStickyFooter,
                {
                  paddingBottom: Math.max(
                    activeTokens.semantic.space.md,
                    insets.bottom
                  ),
                },
              ]}
            >
              <View style={styles.tallyStickyInner}>
                {actionFeedback}
                <ExpressiveButton
                  label={
                    state.pendingAction === 'advance_tally'
                      ? 'Confirmando...'
                      : room.currentTallyColumnIndex + 1 <
                          Math.max(1, room.config.columns.length)
                        ? 'Confirmar e Próxima Coluna'
                        : room.currentRound >= room.config.totalRounds
                          ? 'Confirmar e Ir para o Placar Final'
                          : 'Concluir Apuração da Rodada'
                  }
                  variant="primaryJumbo"
                  icon={
                    room.currentTallyColumnIndex + 1 >=
                    Math.max(1, room.config.columns.length)
                      ? 'trophy-outline'
                      : 'check-all'
                  }
                  loading={state.pendingAction === 'advance_tally'}
                  disabled={state.pendingAction === 'advance_tally'}
                  onPress={() => {
                    void actions.handleAdvanceTallyColumn();
                  }}
                />
              </View>
            </View>
          )}
      </KeyboardAvoidingView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, layout, border } = activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    scroll: {
      flex: 1,
    },
    screenContent: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      paddingBottom: space['3xl'],
      gap: space.md,
    },
    centerScreen: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      justifyContent: 'center',
      alignItems: 'center',
      padding: space.lg,
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    dot: {
      width: space.xs,
      height: space.xs,
      borderRadius: radius.full,
      backgroundColor: color.outline,
    },
    dotActive: {
      width: space.md,
      backgroundColor: color.action,
    },
    title: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    tallyStickyFooter: {
      backgroundColor: card.bg,
      borderTopWidth: border.thin,
      borderTopColor: card.border,
      paddingHorizontal: space.md,
      paddingTop: space.sm,
    },
    tallyStickyInner: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      gap: space.sm,
    },
  });
};

export default AdedonhaScreen;
