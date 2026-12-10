import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaRoom,
  AdedonhaSubmissionSyncStatus,
} from '@/model/entities/multiplayerSession';
import { AdedonhaLetterCelebration } from '@/view/components/adedonhaLetterCelebration';
import { AdedonhaLetterReel } from '@/view/components/adedonhaLetterReel';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { useTheme, type AppTokens } from '@/view/theme';

/** Escala de impacto da letra ao "cair" no selo LETRA. */
const LETTER_IMPACT_SCALE = 1.35;

export type AdedonhaFillingSectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  /** Letras da rodada percorridas pelo rolo da Roleta Expressiva (#209). */
  availableLetters?: string[];
  /** Sons/vibração da roleta (#209): giro, trava e revelação. */
  onRouletteSpin?: () => void;
  onRouletteLock?: () => void;
  onLetterReveal?: () => void;
  currentPlayerId?: string | null;
  answers: Record<string, string>;
  fieldErrors: Record<string, string | null>;
  canTriggerAdedonha: boolean;
  secondsRemaining: number;
  stopLockSecondsRemaining?: number;
  lostStopRaceWinner?: string | null;
  incompleteColumnsOnStop?: string[];
  isCurrentPlayerHost: boolean;
  reduceMotion?: boolean;
  pendingAction?: string | null;
  submissionSyncStatus?: AdedonhaSubmissionSyncStatus;
  submissionSyncError?: string | null;
  submittedPlayersCount?: number;
  onChangeAnswer: (columnName: string, value: string) => void;
  onTriggerAdedonha: () => Promise<void>;
  onRetrySubmitAnswers?: () => Promise<void>;
  onFinalizeStopNow: () => Promise<void>;
  onTimeOut: () => Promise<void>;
};

export const AdedonhaFillingSection = ({
  room,
  availableLetters = [],
  onRouletteSpin,
  onRouletteLock,
  onLetterReveal,
  currentPlayerId = null,
  answers,
  fieldErrors,
  canTriggerAdedonha,
  secondsRemaining,
  stopLockSecondsRemaining = 0,
  lostStopRaceWinner = null,
  incompleteColumnsOnStop = [],
  isCurrentPlayerHost,
  reduceMotion = false,
  pendingAction = null,
  submissionSyncStatus = 'idle',
  submissionSyncError = null,
  submittedPlayersCount = 0,
  onChangeAnswer,
  onTriggerAdedonha,
  onRetrySubmitAnswers,
  onFinalizeStopNow,
  onTimeOut,
  feedback,
}: AdedonhaFillingSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { motion, space } = activeTokens.semantic;
  const isStopCountdown = room.phase === 'stop_countdown';
  const isTriggeringStop = pendingAction === 'stop';
  const isFinalizingStop = pendingAction === 'finalize_stop';

  const currentPlayer = room.players.find((p) => p.id === currentPlayerId) ?? null;
  const isTriggeredByMe = Boolean(
    currentPlayer &&
      room.stopTriggeredBy &&
      currentPlayer.nickname === room.stopTriggeredBy
  );

  const isRoundActiveForReveal =
    room.phase === 'roulette' || room.phase === 'filling';
  const roundKey =
    isRoundActiveForReveal && room.currentLetter
      ? `${room.currentRound}:${room.currentLetter}`
      : null;
  const lastAnimatedRoundRef = useRef<string | null>(null);
  const [revealedRoundKey, setRevealedRoundKey] = useState<string | null>(null);
  const [isCelebrating, setIsCelebrating] = useState<boolean>(false);
  const isRouletteAnimating = Boolean(
    roundKey && !reduceMotion && revealedRoundKey !== roundKey
  );
  const isLetterConcealed = Boolean(
    (room.phase === 'roulette' && !reduceMotion) ||
      isRouletteAnimating ||
      !room.currentLetter
  );
  const letterScale = useRef(new Animated.Value(1)).current;
  const letterDrop = useRef(new Animated.Value(0)).current;
  const reelEntrance = useRef(new Animated.Value(1)).current;
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onLetterRevealRef = useRef(onLetterReveal);
  onLetterRevealRef.current = onLetterReveal;
  const stopImpactScale = useRef(new Animated.Value(1)).current;
  const stopIconScale = useRef(new Animated.Value(1)).current;

  // Nova rodada: mostra o rolo da Roleta Expressiva (uma vez por rodada:letra).
  useEffect(() => {
    if (!roundKey || !room.currentLetter) {
      setIsCelebrating(false);
      return;
    }

    if (lastAnimatedRoundRef.current === roundKey) {
      return;
    }
    const hadPreviousRound = lastAnimatedRoundRef.current !== null;
    lastAnimatedRoundRef.current = roundKey;

    if (reduceMotion) {
      setRevealedRoundKey(roundKey);
      setIsCelebrating(false);
      letterScale.setValue(1);
      letterDrop.setValue(0);
      // Sem animação, mas o início da rodada ainda é marcado com som/vibração.
      onLetterRevealRef.current?.();
      return;
    }

    if (hadPreviousRound) {
      setIsCelebrating(false);
    }
    reelEntrance.setValue(0);
    Animated.spring(reelEntrance, {
      toValue: 1,
      damping: motion.spring.effects.damping,
      stiffness: motion.spring.effects.stiffness,
      useNativeDriver: true,
    }).start();
  }, [
    letterDrop,
    letterScale,
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    reduceMotion,
    reelEntrance,
    room.currentLetter,
    roundKey,
  ]);

  // O rolo travou: a letra ganha destaque, salta e explode em partículas.
  const handleReelSettled = useCallback(() => {
    setIsCelebrating(true);
    onLetterRevealRef.current?.();
  }, []);

  // Fim da celebração: segura um instante, o modal fecha e a letra "cai" no selo LETRA.
  const handleCelebrationFinished = useCallback(() => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      setRevealedRoundKey(roundKey);
      setIsCelebrating(false);
      letterDrop.setValue(-space.xl);
      letterScale.setValue(LETTER_IMPACT_SCALE);
      Animated.parallel([
        Animated.spring(letterDrop, {
          toValue: 0,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
        Animated.spring(letterScale, {
          toValue: 1,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
      ]).start();
    }, motion.duration.medium);
  }, [
    letterDrop,
    letterScale,
    motion.duration.medium,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    roundKey,
    space.xl,
  ]);

  useEffect(
    () => () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (!isStopCountdown) {
      stopImpactScale.setValue(1);
      stopIconScale.setValue(1);
      return;
    }

    if (reduceMotion) {
      stopImpactScale.setValue(1);
      stopIconScale.setValue(1);
      return;
    }

    stopImpactScale.setValue(0.86);
    stopIconScale.setValue(1.35);

    const animation = Animated.parallel([
      Animated.sequence([
        Animated.spring(stopImpactScale, {
          toValue: 1.03,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
        Animated.spring(stopImpactScale, {
          toValue: 1,
          damping: motion.spring.effects.damping,
          stiffness: motion.spring.effects.stiffness,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.spring(stopIconScale, {
          toValue: 1,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
        Animated.timing(stopIconScale, {
          toValue: 1.12,
          duration: motion.duration.medium,
          useNativeDriver: true,
        }),
        Animated.timing(stopIconScale, {
          toValue: 1,
          duration: motion.duration.medium,
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start();
    return () => animation.stop();
  }, [
    isStopCountdown,
    motion.duration.medium,
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    reduceMotion,
    room.stopTriggeredBy,
    stopIconScale,
    stopImpactScale,
  ]);

  if (isStopCountdown) {
    const incompleteSet = new Set(incompleteColumnsOnStop);
    const syncTag =
      submissionSyncStatus === 'confirmed'
        ? {
            label: 'Enviado',
            icon: 'check' as const,
            tone: 'success' as const,
          }
        : submissionSyncStatus === 'failed'
          ? {
              label: 'Não enviado',
              icon: 'alert-circle-outline' as const,
              tone: 'error' as const,
            }
          : {
              label: 'Enviando...',
              icon: 'cloud-upload-outline' as const,
              tone: 'action' as const,
            };

    const stopBannerTitle = isTriggeredByMe
      ? 'Você gritou ADEDONHA!'
      : lostStopRaceWinner
        ? `${lostStopRaceWinner} gritou primeiro!`
        : room.stopTriggeredBy
          ? `PAREM! ${room.stopTriggeredBy} gritou ADEDONHA!`
          : 'Tempo esgotado!';

    const stopBannerSub = isTriggeredByMe
      ? `Rodada travada! Encerrando em ${secondsRemaining}s...`
      : lostStopRaceWinner
        ? submissionSyncStatus === 'confirmed'
          ? 'Suas respostas foram enviadas para a apuração.'
          : submissionSyncStatus === 'failed'
            ? 'Não foi possível enviar suas respostas — toque em Reenviar agora.'
            : `Enviando suas respostas (${secondsRemaining}s)...`
        : `Enviando respostas da sala em ${secondsRemaining}s...`;

    const incompleteBannerMessage =
      incompleteColumnsOnStop.length === 1
        ? `A coluna "${incompleteColumnsOnStop[0]}" não foi concluída a tempo e entrará sem pontos na apuração.`
        : `${incompleteColumnsOnStop.length} colunas não foram concluídas a tempo (${incompleteColumnsOnStop.join(', ')}) e entrarão sem pontos na apuração.`;

    return (
      <View style={styles.container}>
        <Animated.View
          testID="adedonha-stop-animation"
          style={[
            styles.stopAlertBanner,
            { transform: [{ scale: stopImpactScale }] },
          ]}
          accessibilityLiveRegion="assertive"
        >
          <View style={styles.stopAlertLeft}>
            <Animated.View
              style={[
                styles.stopIconBadge,
                { transform: [{ scale: stopIconScale }] },
              ]}
            >
              <MaterialCommunityIcons
                name="hand-back-right"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.semantic.color.onError}
              />
            </Animated.View>
            <View style={styles.stopAlertTextWrap}>
              <Text allowFontScaling style={styles.stopAlertTitle}>
                {stopBannerTitle}
              </Text>
              <Text allowFontScaling style={styles.stopAlertSub}>
                {stopBannerSub}
              </Text>
            </View>
          </View>
          <ExpressiveTimer
            secondsRemaining={secondsRemaining}
            reduceMotion={reduceMotion}
          />
        </Animated.View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text allowFontScaling style={styles.summaryTitle}>
              {`Suas Respostas (${room.currentLetter ?? '?'})`}
            </Text>
            <View style={styles.summaryTags}>
              <ExpressiveTag
                label={`Sala: ${submittedPlayersCount}/${room.players.length}`}
                icon="account-check-outline"
                tone={
                  submittedPlayersCount >= room.players.length
                    ? 'success'
                    : 'neutral'
                }
                accessibilityLabel={`${submittedPlayersCount} de ${room.players.length} jogadores enviaram respostas`}
              />
              <ExpressiveTag
                label={syncTag.label}
                icon={syncTag.icon}
                tone={syncTag.tone}
              />
            </View>
          </View>

          {incompleteColumnsOnStop.length > 0 && (
            <FeedbackBanner
              message={incompleteBannerMessage}
              kind="validation"
            />
          )}

          {submissionSyncStatus === 'failed' && (
            <FeedbackBanner
              message={
                submissionSyncError ??
                'Não foi possível confirmar o envio das suas respostas. Toque para reenviar.'
              }
              kind="connection"
              primaryActionLabel="Reenviar agora"
              onPrimaryAction={
                onRetrySubmitAnswers
                  ? () => {
                      void onRetrySubmitAnswers();
                    }
                  : undefined
              }
            />
          )}

          <View style={styles.sentList}>
            {room.config.columns.map((columnName) => {
              const value = (answers[columnName] ?? '').trim();
              const isIncomplete = incompleteSet.has(columnName);
              return (
                <View key={columnName} style={styles.sentRow}>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.sentCol}
                  >
                    {columnName}
                  </Text>
                  <View style={styles.sentValueWrap}>
                    <Text
                      allowFontScaling
                      numberOfLines={1}
                      style={styles.sentVal}
                    >
                      {value || '(Em branco)'}
                    </Text>
                    {isIncomplete && (
                      <ExpressiveTag
                        label={value ? 'Incompleta' : 'Em branco'}
                        icon="alert-circle-outline"
                        tone="error"
                        accessibilityLabel={`${columnName}: ${value ? 'resposta incompleta' : 'em branco'}`}
                      />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {isCurrentPlayerHost && (
          <ExpressiveButton
            label={
              isFinalizingStop
                ? 'Abrindo apuração...'
                : 'Ir para Apuração Agora'
            }
            variant="primaryJumbo"
            icon="scale-balance"
            loading={isFinalizingStop}
            disabled={isFinalizingStop}
            onPress={() => {
              void onFinalizeStopNow();
            }}
          />
        )}
        {feedback}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.roundHeader}>
        <Animated.View
          style={[
            styles.heroLetterBadge,
            { transform: [{ scale: letterScale }] },
          ]}
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            isLetterConcealed
              ? 'Letra da rodada: aguardando a roleta'
              : `Letra sorteada: ${room.currentLetter}`
          }
        >
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.heroLetterCaption}
          >
            LETRA
          </Text>
          <Animated.View style={{ transform: [{ translateY: letterDrop }] }}>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={styles.heroLetterText}
            >
              {isLetterConcealed ? '?' : room.currentLetter ?? '?'}
            </Text>
          </Animated.View>
        </Animated.View>
        <ExpressiveTimer
          secondsRemaining={secondsRemaining}
          reduceMotion={reduceMotion}
        />
      </View>

      <Modal
        visible={isRouletteAnimating && Boolean(room.currentLetter)}
        transparent
        statusBarTranslucent
        animationType="fade"
        // O sorteio termina sozinho em ~3 s; o botão voltar não fecha a roleta.
        onRequestClose={() => undefined}
      >
        <SafeModalContainer variant="dialog" testID="adedonha-roulette-modal">
          <Animated.View
            testID="adedonha-roulette-animation"
            style={[
              styles.rouletteCard,
              {
                opacity: reelEntrance,
                transform: [
                  {
                    scale: reelEntrance.interpolate({
                      inputRange: [0, 1],
                      outputRange: [motion.scale.pressed, motion.scale.rest],
                    }),
                  },
                ],
              },
            ]}
            accessibilityLiveRegion="polite"
          >
            <View style={styles.rouletteHeader}>
              <MaterialCommunityIcons
                name="rotate-3d-variant"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={styles.rouletteTitle}
              >
                Sorteando a letra...
              </Text>
            </View>
            {room.currentLetter ? (
              <View style={styles.reelStage}>
                <AdedonhaLetterReel
                  availableLetters={availableLetters}
                  finalLetter={room.currentLetter}
                  reduceMotion={reduceMotion}
                  onSpinStart={onRouletteSpin}
                  onLocked={onRouletteLock}
                  onSettled={handleReelSettled}
                />
                {isCelebrating ? (
                  <AdedonhaLetterCelebration
                    letter={room.currentLetter}
                    reduceMotion={reduceMotion}
                    onFinished={handleCelebrationFinished}
                  />
                ) : null}
              </View>
            ) : null}
          </Animated.View>
        </SafeModalContainer>
      </Modal>

      <View style={styles.fieldsList}>
        {room.config.columns.map((columnName) => (
          <ExpressiveTextField
            key={columnName}
            label={columnName}
            value={answers[columnName] ?? ''}
            disabled={isLetterConcealed}
            placeholder={
              isLetterConcealed
                ? 'Sorteando a letra da rodada...'
                : `Começa com ${room.currentLetter ?? ''}...`
            }
            helperText={
              isLetterConcealed
                ? 'Aguarde a roleta revelar a letra'
                : `Digite uma resposta iniciada por ${room.currentLetter ?? ''}`
            }
            errorText={
              isLetterConcealed
                ? undefined
                : (fieldErrors[columnName] ?? undefined)
            }
            icon="pencil-outline"
            maxLength={40}
            onChangeText={(text) => onChangeAnswer(columnName, text)}
          />
        ))}
      </View>

      <View style={styles.actionsContainer}>
        <ExpressiveButton
          label={
            isTriggeringStop
              ? 'Enviando respostas...'
              : stopLockSecondsRemaining > 0
                ? `ADEDONHA! (libera em ${stopLockSecondsRemaining}s)`
                : 'ADEDONHA! (Parar Rodada)'
          }
          variant="primaryJumbo"
          icon="hand-back-right"
          loading={isTriggeringStop}
          disabled={
            isLetterConcealed ||
            !canTriggerAdedonha ||
            stopLockSecondsRemaining > 0 ||
            isTriggeringStop
          }
          onPress={() => {
            void onTriggerAdedonha();
          }}
        />

        {isCurrentPlayerHost && (
          <ExpressiveButton
            label="Encerrar Tempo da Rodada"
            variant="outlined"
            icon="timer-off-outline"
            onPress={() => {
              void onTimeOut();
            }}
          />
        )}
      </View>
      {feedback}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { banner, card } = activeTokens.component;
  return StyleSheet.create({
    container: {
      gap: space.md,
    },
    roundHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.md,
    },
    heroLetterBadge: {
      flexDirection: 'row',
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.lg,
      backgroundColor: color.action,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.sm,
      elevation: elevation.card,
    },
    heroLetterCaption: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onAction,
    },
    heroLetterText: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      lineHeight: font.display.lineHeight,
      fontWeight: font.display.weight,
      color: color.onAction,
    },
    stopAlertBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      borderColor: banner.error.border,
      backgroundColor: banner.error.bg,
      flexWrap: 'wrap',
    },
    stopAlertLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    stopIconBadge: {
      width: space['2xl'],
      height: space['2xl'],
      borderRadius: radius.full,
      backgroundColor: color.error,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rouletteCard: {
      width: '100%',
      maxWidth: layout.modalMaxWidth,
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.lg,
      paddingHorizontal: space.sm,
      borderRadius: banner.radius,
      elevation: elevation.card,
      // As partículas da celebração podem sair do card.
      overflow: 'visible',
      borderWidth: border.thin,
      borderColor: banner.info.border,
      backgroundColor: banner.info.bg,
    },
    reelStage: {
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    rouletteHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.sm,
    },
    rouletteTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: banner.info.text,
    },
    stopAlertTextWrap: {
      flex: 1,
      gap: space.xs,
    },
    stopAlertTitle: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: banner.error.text,
    },
    stopAlertSub: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.error.text,
    },
    summaryCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    summaryTags: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    summaryTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    sentList: {
      gap: space.sm,
    },
    sentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      backgroundColor: color.surface,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.sm,
      paddingVertical: space.sm,
    },
    sentCol: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurfaceMuted,
    },
    sentVal: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    sentValueWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      flexShrink: 1,
    },
    fieldsList: {
      gap: space.md,
    },
    actionsContainer: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
