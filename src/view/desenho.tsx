import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import {
  ConfirmModal,
  MULTIPLAYER_EXIT_CONFIRM_PROPS,
} from '@/view/components/confirmModal';
import { DesenhoGuessFeed } from '@/view/components/desenhoGuessFeed';
import { DesenhoGuessFeedbackBanner } from '@/view/components/desenhoGuessFeedbackBanner';
import { DesenhoLobbySection } from '@/view/components/desenhoLobbySection';
import { DesenhoPodiumSection } from '@/view/components/desenhoPodiumSection';
import { DrawingCanvas } from '@/view/components/drawingCanvas';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';
import { RankingTeamRow } from '@/view/components/rankingTeamRow';
import { RoomConnectionBanner } from '@/view/components/roomConnectionBanner';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { SafeScreenContainer } from '@/view/components/safeScreenContainer';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens } from '@/view/theme';
import {
  useDesenhoViewModel,
} from '@/viewmodel/useDesenhoViewModel';

export const DesenhoScreen = () => {
  const [state, actions] = useDesenhoViewModel();
  useReduceMotion(actions.handleSetReduceMotion);
  useHardwareBackGuard(
    Boolean(state.room) && !state.confirmingExit,
    state.room?.phase === 'lobby' && state.isLobbySettingsOpen
      ? actions.handleCloseLobbySettings
      : actions.handleRequestExit
  );
  const activeTokens = useTheme();
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [isResizingCanvas, setIsResizingCanvas] = useState<boolean>(false);

  const canvasDisabled =
    !state.room ||
    state.room.phase !== 'drawing' ||
    state.confirmingExit ||
    state.secondsRemaining === 0;

  useEffect(() => {
    if (canvasDisabled) {
      setIsDrawing(false);
      setIsResizingCanvas(false);
    }
  }, [canvasDisabled]);

  if (state.loading && state.room) {
    return (
      <FadeThroughView
        ready={false}
        fallback={
          <View style={styles.scroll}>
            <View style={styles.screen}>
              <ArenaTopBar
                exitLabel="Voltar"
                onExit={() => {
                  void actions.handleConfirmExit();
                }}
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
              accessibilityLabel="Carregando Sala de Desenho Relâmpago"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.titleText}
              >
                Preparando a Sala de Desenho Relâmpago...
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
            <View style={styles.screen}>
              <ArenaTopBar
                exitLabel="Voltar"
                onExit={() => {
                  void actions.handleConfirmExit();
                }}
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
              accessibilityLabel="Reconectando à sua sala do Desenho Relâmpago"
            >
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.titleText}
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
              styles.entryContent,
              {
                paddingBottom:
                  activeTokens.semantic.space['3xl'] + insets.bottom,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <MultiplayerEntrySection
              gameTitle="Desenho Relâmpago · Sala Multiplayer"
              gameDescription="Desenhe com pincel e formas geométricas em tempo real enquanto os demais jogadores da sala tentam adivinhar pelo próprio celular!"
              playersTag="2 a 16 jogadores"
              gameIcon="palette"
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
              onExitArena={() => {
                void actions.handleConfirmExit();
              }}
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
  const showGuessDock =
    room.phase === 'drawing' &&
    !state.isCurrentPlayerDrawer &&
    !state.isRoomClosed;
  const drawerName = state.currentDrawer?.nickname ?? 'Desenhista';
  const showInitialThemeCard =
    room.phase === 'drawing' &&
    state.isThemeBannerVisible &&
    !state.isPeekingTheme;
  const themeOverlay =
    room.phase === 'drawing' &&
    state.isThemeBannerVisible &&
    state.isPeekingTheme &&
    room.currentSecretWord
      ? {
          word: room.currentSecretWord,
          category: room.currentCardCategory ?? 'Desenho',
          secondsLeft: state.themeBannerSecondsLeft,
        }
      : null;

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
        testID="desenho-keyboard-avoiding"
        style={styles.keyboardAvoiding}
        behavior="padding"
      >
        <ScrollView
          testID="desenho-scroll-view"
          style={styles.scroll}
          contentContainerStyle={[
            styles.screen,
            !showGuessDock
              ? {
                  paddingBottom:
                    activeTokens.semantic.space['3xl'] + insets.bottom,
                }
              : null,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          scrollEnabled={!isDrawing && !isResizingCanvas}
        >
        <ArenaTopBar
          exitLabel={isSettingsOpen ? 'Voltar' : 'Sair'}
          onExit={
            isSettingsOpen
              ? actions.handleCloseLobbySettings
              : actions.handleRequestExit
          }
          title={
            isSettingsOpen
              ? 'Configurações'
              : room.phase === 'lobby'
                ? 'Sala de Espera'
                : undefined
          }
          subtitle={
            room.phase === 'lobby' && !isSettingsOpen
              ? `Rodada ${room.currentRound}/${room.config.totalRounds}`
              : undefined
          }
          rightSlot={
            room.phase === 'lobby' ? (
              isSettingsOpen ? undefined : (
                <ExpressiveButton
                  variant="icon"
                  icon="cog-outline"
                  accessibilityLabel="Configurar regras da partida"
                  onPress={actions.handleOpenLobbySettings}
                />
              )
            ) : (
              <ExpressiveTag
                label={`PIN ${room.code} · Rodada ${room.currentRound}/${room.config.totalRounds}`}
                icon="access-point"
                tone="action"
                accessibilityLabel={`Sala ${room.code}, Rodada ${room.currentRound} de ${room.config.totalRounds}`}
              />
            )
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
          onConfirm={() => {
            void actions.handleConfirmExit();
          }}
        />

        {!state.isRoomClosed && (
          <>
            {state.hostTransferNotice ? (
              <FeedbackBanner
                testID="desenho-host-transfer-banner"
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
              <DesenhoLobbySection
                feedback={actionFeedback}
                room={room}
                currentPlayerId={state.currentPlayerId}
                isCurrentPlayerHost={state.isCurrentPlayerHost}
                isRealtimeEnabled={state.isRealtimeEnabled}
                moderatorLabel={state.moderatorLabel}
                isSettingsOpen={state.isLobbySettingsOpen}
                pinCopied={state.pinCopied}
                availableCategories={state.availableCategories}
                categoryWarning={state.categoryWarning}
                isStartingMatch={state.pendingAction === 'starting_match'}
                onStartMatch={actions.handleStartMatch}
                onToggleCategory={actions.handleToggleCategory}
                onSelectDuration={actions.handleSelectDuration}
                onSelectRounds={actions.handleSelectRounds}
                onCopyPin={actions.handleCopyPin}
                onCloseSettings={actions.handleCloseLobbySettings}
              />
            )}

            {room.phase === 'drawing' && (
              <View style={styles.phaseContainer}>
                <View
                  testID="desenho-turn-header"
                  style={[
                    styles.turnHeader,
                    state.isCurrentPlayerDrawer
                      ? styles.turnHeaderHighlight
                      : null,
                  ]}
                  accessibilityLiveRegion={
                    state.isCurrentPlayerDrawer ? 'assertive' : 'polite'
                  }
                >
                  <View style={styles.turnInfo}>
                    <View style={styles.turnTitleRow}>
                      {state.isCurrentPlayerDrawer && (
                        <ExpressiveTag
                          label="Sua vez!"
                          icon="bell-ring"
                          tone="highlight"
                        />
                      )}
                      <Text
                        allowFontScaling
                        style={[
                          styles.turnCaption,
                          state.isCurrentPlayerDrawer
                            ? styles.turnCaptionHighlight
                            : null,
                        ]}
                      >
                        {state.isCurrentPlayerDrawer
                          ? 'Sua vez de desenhar!'
                          : `Desenhando agora: ${drawerName}`}
                      </Text>
                    </View>
                    <ExpressiveTag
                      label={room.currentCardCategory ?? 'Desenho'}
                      tone="secondary"
                    />
                  </View>

                  {state.isCurrentPlayerDrawer && !state.isThemeBannerVisible && (
                    <ExpressiveButton
                      label="Espiar palavra"
                      variant="tonal"
                      icon="eye-outline"
                      onPress={actions.handlePeekWord}
                    />
                  )}
                </View>

                <ExpressiveTimer
                  secondsRemaining={state.secondsRemaining}
                  reduceMotion={state.reduceMotion}
                />

                {state.isCurrentPlayerDrawer &&
                  !state.hasDrawerStarted &&
                  (!state.isThemeBannerVisible || Boolean(state.nudgeNotice)) && (
                    <FeedbackBanner
                      testID="desenho-drawer-reminder-banner"
                      tone="warning"
                      icon="gesture-swipe"
                      message={
                        state.nudgeNotice ??
                        'Sua vez de desenhar! Faça o primeiro traço no quadro ou toque em Espiar palavra.'
                      }
                      reduceMotion={state.reduceMotion}
                    />
                  )}

                {!state.isCurrentPlayerDrawer &&
                  state.isDrawerInactiveWarning &&
                  !state.hasDrawerStarted && (
                    <FeedbackBanner
                      testID="desenho-inactivity-banner"
                      tone="warning"
                      icon="clock-alert-outline"
                      title="O desenhista ainda não começou"
                      message="Avise quem está desenhando que a sala está aguardando o primeiro traço."
                      primaryActionLabel={
                        state.isNudgeOnCooldown
                          ? 'Aviso enviado!'
                          : 'Cutucar desenhista'
                      }
                      primaryActionIcon="bell-ring-outline"
                      onPrimaryAction={
                        state.isNudgeOnCooldown
                          ? undefined
                          : () => {
                              void actions.handleNudgeDrawer();
                            }
                      }
                      reduceMotion={state.reduceMotion}
                    />
                  )}

                {showInitialThemeCard && room.currentSecretWord && (
                  <View
                    testID="desenho-initial-theme-card"
                    style={styles.wordCard}
                    accessible
                    accessibilityLiveRegion="polite"
                    accessibilityLabel={`Tema do desenho: ${room.currentSecretWord}. Categoria: ${room.currentCardCategory ?? 'Desenho'}. Desaparece em ${state.themeBannerSecondsLeft} segundos. Regra de honra: Sem letras nem números.`}
                  >
                    <View style={styles.wordCardHeader}>
                      <ExpressiveTag
                        label={room.currentCardCategory ?? 'Desenho'}
                        tone="secondary"
                      />
                      <ExpressiveTag
                        label={`Some em ${state.themeBannerSecondsLeft}s`}
                        tone="action"
                      />
                    </View>
                    <Text
                      allowFontScaling
                      maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                      style={styles.secretWord}
                    >
                      {room.currentSecretWord}
                    </Text>
                    <View style={styles.honorRuleBanner}>
                      <MaterialCommunityIcons
                        name="pencil-off-outline"
                        size={activeTokens.semantic.icon.sm}
                        color={activeTokens.component.banner.warning.text}
                      />
                      <Text allowFontScaling style={styles.honorRuleText}>
                        Sem letras nem números
                      </Text>
                    </View>
                  </View>
                )}

                <DrawingCanvas
                  elements={room.elements}
                  selectedTool={state.selectedTool}
                  selectedFillMode={state.selectedFillMode}
                  selectedColor={state.selectedColor}
                  selectedWidth={state.selectedWidth}
                  expanded={state.isCanvasExpanded}
                  readOnly={!state.isCurrentPlayerDrawer}
                  disabled={canvasDisabled}
                  canRedo={state.canRedo}
                  reduceMotion={state.reduceMotion}
                  themeOverlay={themeOverlay}
                  onElementComplete={(draft) => {
                    void actions.handleCompleteElement(draft);
                  }}
                  onSelectTool={actions.handleSelectTool}
                  onSelectFillMode={actions.handleSelectFillMode}
                  onSelectColor={actions.handleSelectColor}
                  onSelectWidth={actions.handleSelectWidth}
                  onUndo={() => {
                    void actions.handleUndoElement();
                  }}
                  onRedo={() => {
                    void actions.handleRedoElement();
                  }}
                  onClear={() => {
                    void actions.handleClearCanvas();
                  }}
                  onDrawingStart={() => setIsDrawing(true)}
                  onDrawingEnd={() => setIsDrawing(false)}
                  onResizeStart={() => setIsResizingCanvas(true)}
                  onResizeEnd={() => setIsResizingCanvas(false)}
                />

                <DesenhoGuessFeed
                  guesses={room.guesses}
                  currentPlayerId={state.currentPlayerId}
                  reduceMotion={state.reduceMotion}
                />
                {/* Quem adivinha vê o aviso no painel de palpite, junto ao botão Enviar. */}
                {!showGuessDock ? actionFeedback : null}
              </View>
            )}

            {room.phase === 'turn_summary' && (
              <View style={styles.phaseContainer} accessibilityLiveRegion="assertive">
                <StatusBannerCard
                  title={
                    room.lastTurnEndReason === 'drawer_inactive'
                      ? `Turno pulado — ${drawerName}`
                      : `Fim do Turno — ${drawerName}`
                  }
                  description={
                    room.lastTurnEndReason === 'drawer_inactive'
                      ? `O turno de ${drawerName} foi pulado por inatividade. A palavra sorteada era: ${room.currentSecretWord ?? '—'}.`
                      : `A palavra era: ${room.currentSecretWord ?? '—'}. Acertos neste turno: ${
                          room.guesses.filter((g) => g.isCorrect).length
                        }.`
                  }
                  badgeLabel={
                    room.lastTurnEndReason === 'drawer_inactive'
                      ? 'Inatividade'
                      : (room.currentCardCategory ?? 'Desenho')
                  }
                  tone={
                    room.lastTurnEndReason === 'drawer_inactive'
                      ? 'warning'
                      : 'success'
                  }
                  icon={
                    room.lastTurnEndReason === 'drawer_inactive'
                      ? 'timer-off-outline'
                      : 'check-decagram'
                  }
                />

                <DrawingCanvas
                  elements={room.elements}
                  readOnly
                  disabled
                  expanded={false}
                />

                <View style={styles.sectionCard}>
                  <Text allowFontScaling style={styles.sectionTitle}>
                    Placar da Sala
                  </Text>
                  {state.rankedPlayers.map((player, index) => (
                    <RankingTeamRow
                      key={player.id}
                      position={index + 1}
                      teamName={player.nickname}
                      score={player.score}
                      isLeader={index === 0 && player.score > 0}
                      maxScore={state.rankedPlayers[0]?.score ?? 0}
                      size="compact"
                    />
                  ))}
                </View>

                {state.isCurrentPlayerHost ? (
                  <ExpressiveButton
                    label={
                      state.pendingAction === 'advancing_turn'
                        ? 'Carregando...'
                        : 'Próximo Desenhista'
                    }
                    variant="primaryJumbo"
                    icon="play"
                    loading={state.pendingAction === 'advancing_turn'}
                    disabled={state.pendingAction === 'advancing_turn'}
                    onPress={() => {
                      void actions.handleAdvanceTurn();
                    }}
                  />
                ) : (
                  <View style={styles.infoBanner}>
                    <Text allowFontScaling style={styles.infoText}>
                      {`Aguardando ${state.moderatorLabel} iniciar o próximo turno...`}
                    </Text>
                  </View>
                )}
                {actionFeedback}
              </View>
            )}

            {room.phase === 'finished' && (
              <DesenhoPodiumSection
                feedback={actionFeedback}
                rankedPlayers={state.rankedPlayers}
                awards={state.awards}
                currentPlayerId={state.currentPlayerId}
                isCurrentPlayerHost={state.isCurrentPlayerHost}
                moderatorLabel={state.moderatorLabel}
                isRestartingLobby={state.pendingAction === 'restarting_lobby'}
                onRestartLobby={() => {
                  void actions.handleRestartLobby();
                }}
                onExitRoom={() => {
                  void actions.handleConfirmExit();
                }}
              />
            )}
          </>
        )}
      </ScrollView>

      {showGuessDock && (
        <View
          testID="desenho-guess-dock"
          style={[
            styles.guessDock,
            {
              paddingBottom: activeTokens.semantic.space.md + insets.bottom,
            },
          ]}
        >
          <SafeScreenContainer fill={false} style={styles.guessDockInner}>
          {state.currentPlayer?.hasGuessedCurrentTurn ? (
            <View style={styles.successBanner} accessibilityLiveRegion="polite">
              <Text allowFontScaling style={styles.successText}>
                Você já acertou! Aguarde os colegas ou o fim do tempo.
              </Text>
            </View>
          ) : (
            <View style={styles.guessForm}>
              <ExpressiveTextField
                label="Qual é o desenho?"
                placeholder={
                  state.isTurnTimeExpired
                    ? 'Tempo esgotado — aguardando próximo turno...'
                    : 'Digite seu palpite...'
                }
                helperText={
                  state.isTurnTimeExpired
                    ? 'O tempo deste turno acabou. Os palpites estão encerrados.'
                    : undefined
                }
                value={state.guessDraft}
                maxLength={40}
                disabled={state.isGuessClosed}
                onChangeText={actions.handleChangeGuessDraft}
                onSubmitEditing={() => {
                  if (!state.isGuessClosed) {
                    void actions.handleSubmitGuess();
                  }
                }}
              />
              <ExpressiveButton
                label={
                  state.isTurnTimeExpired
                    ? 'Tempo Esgotado'
                    : state.pendingAction === 'submitting_guess'
                      ? 'Enviando...'
                      : 'Enviar Palpite'
                }
                variant="primaryJumbo"
                icon={state.isTurnTimeExpired ? 'timer-off-outline' : 'send'}
                loading={state.pendingAction === 'submitting_guess'}
                disabled={state.isGuessClosed}
                onPress={() => {
                  if (!state.isGuessClosed) {
                    void actions.handleSubmitGuess();
                  }
                }}
              />
            </View>
          )}

          {state.guessFeedback &&
            (state.guessFeedbackTone === 'error' ? (
              <FeedbackBanner
                testID="desenho-guess-feedback-banner"
                message={state.guessFeedback}
                kind={state.errorVisualKind ?? 'generic'}
              />
            ) : (
              <DesenhoGuessFeedbackBanner
                message={state.guessFeedback}
                tone={state.guessFeedbackTone ?? 'info'}
                reduceMotion={state.reduceMotion}
              />
            ))}
          {actionFeedback}
          </SafeScreenContainer>
        </View>
      )}
      </KeyboardAvoidingView>
    </FadeThroughView>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { card, banner } = activeTokens.component;

  return StyleSheet.create({
    keyboardAvoiding: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    entryContent: {
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      paddingBottom: space['3xl'],
      gap: space.lg,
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
    screen: {
      flexGrow: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      padding: space.md,
      paddingBottom: space['3xl'],
      gap: space.md,
    },
    guessDock: {
      backgroundColor: card.bg,
      borderTopColor: card.border,
      borderTopWidth: border.thin,
      padding: space.md,
      elevation: elevation.card,
    },
    guessDockInner: {
      gap: space.sm,
    },
    topMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    phaseContainer: {
      gap: space.md,
    },
    sectionCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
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
      color: color.onSurfaceMuted,
    },
    playersWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    turnHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: color.actionContainer,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.lg,
      flexWrap: 'wrap',
    },
    turnHeaderHighlight: {
      backgroundColor: card.bgHighlight,
      borderColor: card.borderHighlight,
      borderWidth: border.thin,
    },
    turnInfo: {
      flex: 1,
      gap: space.xs,
    },
    turnTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    turnCaption: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onActionContainer,
    },
    turnCaptionHighlight: {
      color: color.onSurface,
    },
    wordCard: {
      backgroundColor: card.bgHighlight,
      borderColor: card.borderHighlight,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      elevation: elevation.card,
      alignItems: 'center',
      gap: space.sm,
    },
    wordCardHeader: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    secretWord: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    honorRuleBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      backgroundColor: banner.warning.bg,
      borderColor: banner.warning.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
    },
    honorRuleText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: banner.warning.text,
    },
    guessForm: {
      gap: space.sm,
    },
    infoBanner: {
      backgroundColor: banner.info.bg,
      borderColor: banner.info.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      padding: space.md,
    },
    infoText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: banner.info.text,
      textAlign: 'center',
    },
    successBanner: {
      backgroundColor: banner.success.bg,
      borderColor: banner.success.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      padding: space.md,
    },
    successText: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: banner.success.text,
      textAlign: 'center',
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

export default DesenhoScreen;
