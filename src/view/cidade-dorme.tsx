import React, { useEffect, useMemo, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { CidadeDormeRoom } from '@/model/entities/multiplayerSession';
import { CidadeDormeDaySection } from '@/view/components/cidadeDormeDaySection';
import { CidadeDormeLobbySection } from '@/view/components/cidadeDormeLobbySection';
import { CidadeDormeNightSection } from '@/view/components/cidadeDormeNightSection';
import { CidadeDormePlayersModal } from '@/view/components/cidadeDormePlayersModal';
import { CidadeDormeRoleSection } from '@/view/components/cidadeDormeRoleSection';
import { ConfirmModal } from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';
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
    return isLobbySettingsOpen ? 'Parâmetros' : 'Lobby';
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
        ? 'Hub'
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

  return (
    <Animated.View
      style={[
        styles.animatedSurface,
        { backgroundColor: animatedSurfaceColor },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flexFill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flexFill}
          contentContainerStyle={styles.screenContent}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.topBar}>
            <View style={styles.topLeft}>
              <ExpressiveButton
                label={leftLabel}
                variant="outlined"
                size="compact"
                icon="arrow-left"
                onPress={handleLeftAction}
              />
            </View>

            <View style={styles.topCenter}>
              <Text
                allowFontScaling
                numberOfLines={1}
                ellipsizeMode="tail"
                adjustsFontSizeToFit
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.topTitle}
              >
                {topTitle}
              </Text>
              {showPhaseDots && (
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
              )}
            </View>

            <View style={styles.topRight}>
              {room.phase === 'lobby' ? (
                state.isLobbySettingsOpen ? null : (
                  <ExpressiveButton
                    variant="icon"
                    icon="cog-outline"
                    accessibilityLabel="Configurar parâmetros da partida"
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
              )}
            </View>
          </View>

          {room.phase === 'day_voting' && (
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
            title="Deseja sair da partida de Cidade Dorme?"
            description="A sessão continua para os demais jogadores da roda."
            onCancel={actions.handleCancelExit}
            onConfirm={actions.handleExitArena}
          />

          <CidadeDormePlayersModal
            visible={state.isPlayersModalVisible}
            players={room.players}
            aliveCount={state.aliveCount}
            eliminatedCount={state.eliminatedCount}
            themeMode={state.isNightPhase ? 'dark' : 'light'}
            onClose={actions.handleClosePlayersModal}
          />

          {state.error && (
            <View style={styles.errorBanner} accessibilityLiveRegion="assertive">
              <MaterialCommunityIcons
                name="alert-circle"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.error.text}
              />
              <Text allowFontScaling style={styles.errorBannerText}>
                {state.error}
              </Text>
            </View>
          )}

          {room.phase === 'lobby' && (
            <CidadeDormeLobbySection
              room={room}
              currentPlayerId={state.currentPlayerId}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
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
              room={room}
              currentPlayer={state.currentPlayer}
              selectedNightTargetId={state.selectedNightTargetId}
              hasSubmittedNightAction={state.hasSubmittedNightAction}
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
              room={room}
              currentPlayer={state.currentPlayer}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
              selectedVoteTargetId={state.selectedVoteTargetId}
              secondsRemaining={state.secondsRemaining}
              reduceMotion={state.reduceMotion}
              pendingAction={state.pendingAction}
              onStartVotingPhase={actions.handleStartVotingPhase}
              onSelectVoteTarget={actions.handleSelectVoteTarget}
              onCastVote={actions.handleCastVote}
              onTallyVotes={actions.handleTallyVotes}
              onStartNextNight={actions.handleStartNextNight}
              onRestartMatch={actions.handleRestartMatch}
              onExitArena={actions.handleExitArena}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};

export const CidadeDormeScreen = () => {
  const [state, actions] = useCidadeDormeViewModel();
  const { handleSetReduceMotion } = actions;
  const roomThemeMode: ThemeMode | null = state.room
    ? state.isNightPhase
      ? 'dark'
      : 'light'
    : null;
  useThemeOverride(roomThemeMode);
  const activeTokens = useTheme(roomThemeMode ?? undefined);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  useEffect(() => {
    let active = true;
    if (AccessibilityInfo?.isReduceMotionEnabled) {
      void AccessibilityInfo.isReduceMotionEnabled().then(
        (enabled) => {
          if (active) {
            handleSetReduceMotion(Boolean(enabled));
          }
        },
        () => {
          // Ignora falha de leitura de acessibilidade em ambientes sem suporte.
        }
      );
    }

    const subscription = AccessibilityInfo?.addEventListener?.(
      'reduceMotionChanged',
      (enabled: boolean) => {
        handleSetReduceMotion(Boolean(enabled));
      }
    );

    return () => {
      active = false;
      subscription?.remove?.();
    };
  }, [handleSetReduceMotion]);

  if (state.loading && state.room) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View
            style={styles.centerScreen}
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
        }
      />
    );
  }

  if (!state.room) {
    return (
      <FadeThroughView>
        <KeyboardAvoidingView
          style={styles.scroll}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.screenContent}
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
              error={state.error}
              nicknamePlaceholder="Ex.: Héber ou Ana"
              nicknameHelperText="Mínimo de 2 letras para entrar na roda"
              pinPlaceholder="Ex.: CD2026"
              onExitArena={actions.handleExitArena}
              onCreateRoom={actions.handleCreateRoom}
              onJoinRoom={actions.handleJoinRoom}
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
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { banner } = activeTokens.component;
  return StyleSheet.create({
    animatedSurface: {
      flex: 1,
    },
    flexFill: {
      flex: 1,
    },
    scroll: {
      flex: 1,
      backgroundColor: color.surface,
    },
    screenContent: {
      padding: space.md,
      paddingBottom: space['3xl'],
      gap: space.md,
    },
    centerScreen: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: color.surface,
      padding: space.lg,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    topLeft: {
      flexShrink: 0,
      alignItems: 'flex-start',
    },
    topCenter: {
      flex: 1,
      alignItems: 'center',
      overflow: 'hidden',
      gap: space.xs,
    },
    topRight: {
      flexShrink: 0,
      alignItems: 'flex-end',
    },
    topTitle: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurface,
      textAlign: 'center',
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
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: banner.error.border,
      backgroundColor: banner.error.bg,
    },
    errorBannerText: {
      flexShrink: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: banner.error.text,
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
