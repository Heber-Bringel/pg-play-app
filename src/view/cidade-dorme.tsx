import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CidadeDormeRoom } from '@/model/entities/multiplayerSession';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { CidadeDormeDaySection } from '@/view/components/cidadeDormeDaySection';
import { CidadeDormeLobbySection } from '@/view/components/cidadeDormeLobbySection';
import { CidadeDormeNightSection } from '@/view/components/cidadeDormeNightSection';
import { CidadeDormePlayersModal } from '@/view/components/cidadeDormePlayersModal';
import { CidadeDormeRoleSection } from '@/view/components/cidadeDormeRoleSection';
import {
  ConfirmModal,
  MULTIPLAYER_EXIT_CONFIRM_PROPS,
} from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';
import { RoomConnectionBanner } from '@/view/components/roomConnectionBanner';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import {
  // ds-ignore-next-line DS-USE-THEME: a transição dia/noite interpola a superfície clara e a escura ao mesmo tempo
  darkTokens,
  ThemeProvider,
  // ds-ignore-next-line DS-USE-THEME: a transição dia/noite interpola a superfície clara e a escura ao mesmo tempo
  tokens,
  useTheme,
  useThemeOverride,
  type AppTokens,
  type ThemeMode,
} from '@/view/theme';
import {
  useCidadeDormeViewModel,
  type CidadeDormeActions,
  type CidadeDormeState,
} from '@/viewmodel/useCidadeDormeViewModel';

const resolveTopTitle = (
  room: CidadeDormeRoom,
  isLobbySettingsOpen: boolean
): string => {
  if (room.phase === 'lobby') {
    return isLobbySettingsOpen ? 'Configurações' : 'Sala de Espera';
  }
  if (room.phase === 'role_reveal') {
    return 'Seu Papel';
  }
  if (room.phase === 'night_assassin') {
    return `Noite ${room.currentRound} · Assassino`;
  }
  if (room.phase === 'night_angel') {
    return `Noite ${room.currentRound} · Anjo`;
  }
  if (room.phase === 'night_detective') {
    return `Noite ${room.currentRound} · Detetive`;
  }
  if (room.phase === 'day_debate') {
    return `Dia ${room.currentRound} · Debate`;
  }
  if (room.phase === 'day_voting') {
    return `Dia ${room.currentRound} · Votação`;
  }
  if (room.phase === 'vote_result') {
    return `Dia ${room.currentRound} · Apuração`;
  }
  return 'Fim de Jogo';
};

type CidadeDormeRoomContentProps = {
  state: CidadeDormeState;
  actions: CidadeDormeActions;
  room: CidadeDormeRoom;
};

const CidadeDormeRoomContent = ({
  state,
  actions,
  room,
}: CidadeDormeRoomContentProps) => {
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const themeTransitionAnim = useRef(
    new Animated.Value(state.isNightPhase ? 1 : 0)
  ).current;

  useEffect(() => {
    const target = state.isNightPhase ? 1 : 0;
    if (state.reduceMotion) {
      themeTransitionAnim.setValue(target);
      return;
    }
    Animated.spring(themeTransitionAnim, {
      toValue: target,
      damping: activeTokens.semantic.motion.spring.spatial.damping,
      stiffness: activeTokens.semantic.motion.spring.spatial.stiffness,
      useNativeDriver: false,
    }).start();
  }, [
    activeTokens.semantic.motion.spring.spatial.damping,
    activeTokens.semantic.motion.spring.spatial.stiffness,
    state.isNightPhase,
    state.reduceMotion,
    themeTransitionAnim,
  ]);

  const animatedSurfaceColor = themeTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      tokens.semantic.color.surface,
      darkTokens.semantic.color.surface,
    ],
  });

  const showPhaseDots =
    room.phase !== 'lobby' &&
    room.phase !== 'role_reveal' &&
    room.phase !== 'finished';

  const readyCount = room.players.filter((p) => p.isReady).length;
  const totalVotesCast = Math.max(
    room.players.filter((p) => p.hasVoted).length,
    Object.keys(room.votesByPlayerId).length
  );
  const aliveTotal = Math.max(1, state.aliveCount);
  const votingProgressPct = Math.min(
    100,
    Math.round((totalVotesCast / aliveTotal) * 100)
  );

  const topTitle = resolveTopTitle(room, state.isLobbySettingsOpen);
  const leftLabel =
    room.phase === 'lobby' && state.isLobbySettingsOpen
      ? 'Voltar'
      : room.phase === 'finished'
        ? 'Início'
        : 'Sair';

  const handleLeftAction = () => {
    if (room.phase === 'lobby' && state.isLobbySettingsOpen) {
      actions.handleCloseLobbySettings();
      return;
    }
    if (room.phase === 'finished') {
      actions.handleExitArena();
      return;
    }
    actions.handleRequestExit();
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
        themeMode={state.isNightPhase ? 'dark' : 'light'}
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
        themeMode={state.isNightPhase ? 'dark' : 'light'}
      />
    ) : null;

  return (
    <Animated.View
      style={[
        styles.animatedSurface,
        { backgroundColor: animatedSurfaceColor },
      ]}
    >
      <PlayfulBackground />
      <KeyboardAvoidingView
        style={styles.flexFill}
        behavior="padding"
      >
        <ScrollView
          style={styles.flexFill}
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
            exitLabel={leftLabel}
            exitSize="compact"
            onExit={handleLeftAction}
            title={topTitle}
            centerAccessory={
              showPhaseDots ? (
                <View
                  style={styles.dotsRow}
                  accessibilityRole="text"
                  accessibilityLabel={`Etapa do ciclo ${room.currentRound}`}
                >
                  {state.phaseTimeline.map((step) => (
                    <View
                      key={step.id}
                      style={[
                        styles.phaseDot,
                        step.isActive
                          ? styles.phaseDotActive
                          : step.isCompleted
                            ? styles.phaseDotCompleted
                            : styles.phaseDotPending,
                      ]}
                    />
                  ))}
                </View>
              ) : undefined
            }
            rightSlot={
              room.phase === 'lobby' ? (
                state.isLobbySettingsOpen ? undefined : (
                  <ExpressiveButton
                    variant="icon"
                    icon="cog-outline"
                    accessibilityLabel="Configurar regras da partida"
                    onPress={actions.handleOpenLobbySettings}
                  />
                )
              ) : room.phase === 'role_reveal' ? (
                <ExpressiveTag
                  label={`Prontos ${readyCount}/${room.players.length}`}
                  tone="action"
                />
              ) : room.phase === 'finished' ? (
                <ExpressiveTag
                  label={`${room.currentRound} Ciclo(s)`}
                  icon="account-group-outline"
                  tone="neutral"
                />
              ) : (
                <ExpressiveChip
                  label={
                    room.phase === 'day_voting'
                      ? `Votos ${totalVotesCast}/${state.aliveCount}`
                      : `${state.aliveCount} vivos`
                  }
                  size="compact"
                  icon={
                    room.phase === 'day_voting'
                      ? 'vote-outline'
                      : 'account-group-outline'
                  }
                  selected={false}
                  accessibilityLabel={`Ver jogadores na roda (${state.aliveCount} vivos)`}
                  onPress={actions.handleOpenPlayersModal}
                />
              )
            }
          />

          <RoomConnectionBanner
            connectionStatus={state.connectionStatus}
            roomClosedMessage={state.roomClosedMessage}
            onReturnToEntry={actions.handleReturnToEntry}
            onRetry={actions.handleReconnect}
            themeMode={state.isNightPhase ? 'dark' : 'light'}
            reduceMotion={state.reduceMotion}
          />

          {!state.isRoomClosed && room.phase === 'day_voting' && (
            <View
              style={styles.votingProgressTrack}
              accessibilityRole="progressbar"
              accessibilityLabel={`Votos registrados: ${totalVotesCast} de ${state.aliveCount}`}
            >
              <View
                style={[
                  styles.votingProgressFill,
                  { width: `${votingProgressPct}%` },
                ]}
              />
            </View>
          )}

          <ConfirmModal
            visible={state.confirmingExit}
            {...MULTIPLAYER_EXIT_CONFIRM_PROPS}
            description={
              state.exitConfirmDescription ||
              MULTIPLAYER_EXIT_CONFIRM_PROPS.description
            }
            themeMode={state.isNightPhase ? 'dark' : 'light'}
            onCancel={actions.handleCancelExit}
            onConfirm={actions.handleExitArena}
          />

          {state.hostTransferNotice && !state.isRoomClosed ? (
            <FeedbackBanner
              testID="cidade-dorme-host-transfer-banner"
              tone="info"
              icon="crown"
              title="Moderação transferida"
              message={state.hostTransferNotice}
              onDismiss={actions.handleDismissHostTransferNotice}
              dismissLabel="Fechar aviso de moderação"
              reduceMotion={state.reduceMotion}
              themeMode={state.isNightPhase ? 'dark' : 'light'}
            />
          ) : null}

          <CidadeDormePlayersModal
            visible={state.isPlayersModalVisible}
            players={room.players}
            aliveCount={state.aliveCount}
            eliminatedCount={state.eliminatedCount}
            themeMode={state.isNightPhase ? 'dark' : 'light'}
            onClose={actions.handleClosePlayersModal}
          />

          {!state.isRoomClosed && (
            <>
              {room.phase === 'lobby' && (
                <CidadeDormeLobbySection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayerId={state.currentPlayerId}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  isRealtimeEnabled={state.isRealtimeEnabled}
                  moderatorLabel={state.moderatorLabel}
                  isSettingsOpen={state.isLobbySettingsOpen}
                  pinCopied={state.pinCopied}
                  pendingAction={state.pendingAction}
                  onStartMatch={actions.handleStartMatch}
                  onRemovePlayer={actions.handleRemovePlayer}
                  onUpdateConfig={actions.handleUpdateConfig}
                  onCopyPin={actions.handleCopyPin}
                  onCloseSettings={actions.handleCloseLobbySettings}
                />
              )}

              {room.phase === 'role_reveal' && (
                <CidadeDormeRoleSection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayer={state.currentPlayer}
                  roleInfo={state.currentRoleMeta}
                  isRoleVisible={state.isRoleVisible}
                  reduceMotion={state.reduceMotion}
                  pendingAction={state.pendingAction}
                  onToggleRoleVisibility={actions.handleToggleRoleVisibility}
                  onConfirmRoleReady={actions.handleConfirmRoleReady}
                />
              )}

              {state.isNightPhase && (
                <CidadeDormeNightSection
                  feedback={actionFeedback}
                  room={room}
                  currentPlayer={state.currentPlayer}
                  selectedNightTargetId={state.selectedNightTargetId}
                  hasSubmittedNightAction={state.hasSubmittedNightAction}
                  confirmedNightActionLabel={state.confirmedNightActionLabel}
                  isNightCardRevealed={state.isNightCardRevealed}
                  secondsRemaining={state.secondsRemaining}
                  reduceMotion={state.reduceMotion}
                  pendingAction={state.pendingAction}
                  onToggleNightCardVisibility={actions.handleToggleNightCardVisibility}
                  onHideNightCard={actions.handleHideNightCard}
                  onSelectNightTarget={actions.handleSelectNightTarget}
                  onConfirmAssassinTarget={actions.handleConfirmAssassinTarget}
                  onConfirmAngelProtection={actions.handleConfirmAngelProtection}
                  onConfirmDetectiveInvestigation={
                    actions.handleConfirmDetectiveInvestigation
                  }
                />
              )}

              {(room.phase === 'day_debate' ||
                room.phase === 'day_voting' ||
                room.phase === 'vote_result' ||
                room.phase === 'finished') && (
                <CidadeDormeDaySection
                  feedback={actionFeedback}
                  room={room}
                  voteOutcomeSummary={state.voteOutcomeSummary}
                  currentPlayer={state.currentPlayer}
                  isCurrentPlayerHost={state.isCurrentPlayerHost}
                  moderatorLabel={state.moderatorLabel}
                  selectedVoteTargetId={state.selectedVoteTargetId}
                  missedNightActionNotice={state.missedNightActionNotice}
                  secondsRemaining={state.secondsRemaining}
                  votingProgress={state.votingProgress}
                  isDebateEndedEarly={state.isDebateEndedEarly}
                  isVotingTimeUp={state.isVotingTimeUp}
                  confirmingPartialTally={state.confirmingPartialTally}
                  reduceMotion={state.reduceMotion}
                  pendingAction={state.pendingAction}
                  onDismissMissedNightActionNotice={
                    actions.handleDismissMissedNightActionNotice
                  }
                  onStartVotingPhase={actions.handleStartVotingPhase}
                  onSelectVoteTarget={actions.handleSelectVoteTarget}
                  onCastVote={actions.handleCastVote}
                  onRequestTallyVotes={actions.handleRequestTallyVotes}
                  onCancelPartialTally={actions.handleCancelPartialTally}
                  onConfirmPartialTally={actions.handleConfirmPartialTally}
                  onStartNextNight={actions.handleStartNextNight}
                  onRestartMatch={actions.handleRestartMatch}
                  onExitArena={actions.handleExitArena}
                />
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};

export const CidadeDormeScreen = () => {
  const [state, actions] = useCidadeDormeViewModel();
  useReduceMotion(actions.handleSetReduceMotion);
  useHardwareBackGuard(
    Boolean(state.room) && !state.confirmingExit,
    actions.handleRequestExit
  );
  const roomThemeMode: ThemeMode | null = state.room
    ? state.isNightPhase
      ? 'dark'
      : 'light'
    : null;
  useThemeOverride(roomThemeMode);
  const activeTokens = useTheme(roomThemeMode ?? undefined);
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
              accessibilityLabel="Conectando à Sala Multiplayer do Cidade Dorme"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.title}
              >
                Conectando à Sala do Cidade Dorme...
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
              accessibilityLabel="Reconectando à sua sala do Cidade Dorme"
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
              gameTitle="Cidade Dorme · Narrador por Áudio"
              gameDescription="Dedução social em Sala Multiplayer! O Narrador por áudio conduz A Noite e O Dia para que 100% da roda jogue."
              playersTag="5 a 16 jogadores"
              gameIcon="weather-night"
              isRealtimeEnabled={state.isRealtimeEnabled}
              loading={state.loading}
              isLoadingVisible={state.isLoadingVisible}
              isSlow={state.isSlow}
              error={state.error}
              errorVisualKind={state.errorVisualKind}
              errorFieldTarget={state.errorFieldTarget}
              nicknamePlaceholder="Ex.: Ana ou Lucas"
              nicknameHelperText="Mínimo de 2 letras para entrar na roda"
              pinPlaceholder="Ex.: A1B2C3"
              initialNickname={state.savedNickname}
              initialRoomCode={state.savedRoomCode}
              onExitArena={actions.handleExitArena}
              onCreateRoom={actions.handleCreateRoom}
              onJoinRoom={actions.handleJoinRoom}
              onClearError={actions.handleDismissError}
              onCancelRequest={actions.handleCancelRequest}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </FadeThroughView>
    );
  }

  return (
    <FadeThroughView>
      <ThemeProvider mode={state.isNightPhase ? 'dark' : 'light'}>
        <CidadeDormeRoomContent
          state={state}
          actions={actions}
          room={state.room}
        />
      </ThemeProvider>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, layout } = activeTokens.semantic;
  return StyleSheet.create({
    animatedSurface: {
      flex: 1,
    },
    flexFill: {
      flex: 1,
    },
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
    phaseDot: {
      height: space.xs,
      borderRadius: radius.full,
    },
    phaseDotActive: {
      width: space.md,
      backgroundColor: color.action,
    },
    phaseDotCompleted: {
      width: space.xs,
      backgroundColor: color.success,
    },
    phaseDotPending: {
      width: space.xs,
      backgroundColor: color.outline,
    },
    votingProgressTrack: {
      height: space.xs,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      overflow: 'hidden',
    },
    votingProgressFill: {
      height: space.xs,
      borderRadius: radius.full,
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
  });
};

export default CidadeDormeScreen;
