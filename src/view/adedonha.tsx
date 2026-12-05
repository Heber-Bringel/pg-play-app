import React, { useMemo } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AdedonhaFillingSection } from '@/view/components/adedonhaFillingSection';
import { AdedonhaLobbySection } from '@/view/components/adedonhaLobbySection';
import { AdedonhaSummarySection } from '@/view/components/adedonhaSummarySection';
import { AdedonhaTallySection } from '@/view/components/adedonhaTallySection';
import { ConfirmModal } from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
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

export const AdedonhaScreen = () => {
  const [state, actions] = useAdedonhaViewModel();
  useReduceMotion(actions.setReduceMotion);
  useHardwareBackGuard(
    Boolean(state.room) && !state.confirmingExit,
    actions.handleRequestExit
  );
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  if (state.loading && state.room) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View
            style={styles.centerScreen}
            accessibilityRole="progressbar"
            accessibilityLabel="Conectando à Sala Multiplayer da Adedonha Bíblica"
          >
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={styles.title}
            >
              Conectando à Sala da Adedonha Bíblica...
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
          behavior="padding"
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.screenContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <MultiplayerEntrySection
              gameTitle="Adedonha Bíblica · Sala Multiplayer"
              gameDescription="Informe seu apelido para criar uma nova sala como Moderador ou entrar em uma sala existente com código PIN."
              playersTag="2 a 16 jogadores"
              gameIcon="alphabetical-variant"
              isRealtimeEnabled={state.isRealtimeEnabled}
              loading={state.loading}
              error={state.error}
              nicknamePlaceholder="Ex.: Heber ou Ana"
              nicknameHelperText="Mínimo de 2 letras para aparecer no placar"
              pinPlaceholder="Ex.: PG2026"
              demoButtonLabel="Entrar na Sala Demo Offline (PG2026)"
              onExitArena={actions.handleExitArena}
              onCreateRoom={actions.handleCreateRoom}
              onJoinRoom={actions.handleJoinRoom}
              onJoinDemoRoom={actions.handleJoinDemoRoom}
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
    if (isSettingsOpen) return 'Parâmetros';
    if (room.phase === 'lobby') return 'Lobby';
    if (room.phase === 'stop_countdown') return 'ADEDONHA!';
    if (room.phase === 'tally') return 'Apuração';
    if (room.phase === 'round_summary') return 'Resumo';
    if (isFinished) return 'Fim de Jogo';
    return `Rodada ${room.currentRound}/${room.config.totalRounds}`;
  };

  return (
    <FadeThroughView>
      <KeyboardAvoidingView
        style={styles.scroll}
        behavior="padding"
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.screenContent}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <View style={styles.topBar}>
            <View style={styles.topLeft}>
              <ExpressiveButton
                label={isSettingsOpen ? 'Voltar' : isFinished ? 'Hub' : 'Sair'}
                variant="outlined"
                icon="arrow-left"
                onPress={
                  isSettingsOpen
                    ? actions.handleCloseLobbySettings
                    : isFinished
                      ? actions.handleExitArena
                      : actions.handleRequestExit
                }
              />
            </View>

            <View style={styles.topCenter}>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                numberOfLines={1}
                style={styles.topTitle}
              >
                {resolveCenterTitle()}
              </Text>

              {room.phase === 'lobby' && !isSettingsOpen && (
                <Text
                  allowFontScaling
                  maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                  numberOfLines={1}
                  style={styles.topSubtitle}
                >
                  {`Rodada ${room.currentRound}/${room.config.totalRounds}`}
                </Text>
              )}

              {showPhaseDots && (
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
              )}
            </View>

            <View style={styles.topRight}>
              {room.phase === 'lobby' && !isSettingsOpen && (
                <ExpressiveButton
                  variant="icon"
                  icon="cog-outline"
                  accessibilityLabel="Configurar parâmetros da partida"
                  onPress={actions.handleOpenLobbySettings}
                />
              )}

              {(room.phase === 'filling' ||
                room.phase === 'roulette' ||
                room.phase === 'stop_countdown') && (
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
              )}

              {room.phase === 'tally' && (
                <ExpressiveTag
                  label={`Letra ${room.currentLetter ?? ''}`}
                  tone="action"
                  accessibilityLabel={`Sala ${room.code}, Letra ${room.currentLetter ?? ''}`}
                />
              )}

              {room.phase === 'round_summary' && (
                <ExpressiveTag
                  label={`Rodada ${room.currentRound}/${room.config.totalRounds}`}
                  tone="action"
                />
              )}

              {isFinished && (
                <ExpressiveTag
                  label={`${room.config.totalRounds} Rodadas`}
                  icon="account-group-outline"
                  tone="neutral"
                />
              )}
            </View>
          </View>

          <ConfirmModal
            visible={state.confirmingExit}
            title="Deseja sair da sala da Adedonha?"
            description="A rodada continua para os outros jogadores da sala."
            onCancel={actions.handleCancelExit}
            onConfirm={actions.handleExitArena}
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
            <AdedonhaLobbySection
              room={room}
              currentPlayerId={state.currentPlayerId}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
              isSettingsOpen={state.isLobbySettingsOpen}
              pinCopied={state.pinCopied}
              pendingAction={state.pendingAction}
              suggestedColumns={state.suggestedColumns}
              availableLetters={state.availableLetters}
              onSpinRoulette={actions.handleSpinRoulette}
              onAddColumn={actions.handleAddColumn}
              onRemoveColumn={actions.handleRemoveColumn}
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
              room={room}
              currentPlayerId={state.currentPlayerId}
              answers={state.answers}
              fieldErrors={state.fieldErrors}
              canTriggerAdedonha={state.canTriggerAdedonha}
              secondsRemaining={state.secondsRemaining}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
              reduceMotion={state.reduceMotion}
              pendingAction={state.pendingAction}
              onChangeAnswer={actions.handleChangeAnswer}
              onTriggerAdedonha={actions.handleTriggerAdedonha}
              onFinalizeStopNow={actions.handleFinalizeStopNow}
              onTimeOut={actions.handleTimeOut}
            />
          )}

          {room.phase === 'tally' && (
            <AdedonhaTallySection
              room={room}
              currentPlayerId={state.currentPlayerId}
              currentTallyColumnName={state.currentTallyColumnName}
              submissions={state.currentColumnSubmissions}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
              pendingAction={state.pendingAction}
              onRaiseDoubt={actions.handleRaiseDoubt}
              onJudgeSubmission={actions.handleJudgeSubmission}
              onAdvanceTallyColumn={actions.handleAdvanceTallyColumn}
            />
          )}

          {(room.phase === 'round_summary' || room.phase === 'finished') && (
            <AdedonhaSummarySection
              room={room}
              currentPlayerId={state.currentPlayerId}
              awards={state.awards}
              rankedPlayers={state.rankedPlayers}
              isCurrentPlayerHost={state.isCurrentPlayerHost}
              pendingAction={state.pendingAction}
              onAdvanceToNextRound={actions.handleAdvanceToNextRound}
              onRestartMatch={actions.handleRestartMatch}
              onGoToScoreboard={actions.handleGoToScoreboard}
              onExitArena={actions.handleExitArena}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { banner } = activeTokens.component;
  return StyleSheet.create({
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
      gap: space.sm,
    },
    topLeft: {
      flex: 1,
      alignItems: 'flex-start',
      flexShrink: 0,
    },
    topCenter: {
      alignItems: 'center',
      flexShrink: 1,
      gap: space.xs,
    },
    topRight: {
      flex: 1,
      alignItems: 'flex-end',
    },
    topTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    topSubtitle: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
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

export default AdedonhaScreen;
