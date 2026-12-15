import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaRoom,
  AdedonhaSubmissionSyncStatus,
} from '@/model/entities/multiplayerSession';
import { AdedonhaLetterCelebration } from '@/view/components/adedonhaLetterCelebration';
import { AdedonhaLetterReel } from '@/view/components/adedonhaLetterReel';
import { AdedonhaStopOverlay } from '@/view/components/adedonhaStopOverlay';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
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

  const isInputLocked = isLetterConcealed || isStopCountdown;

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
            disabled={isInputLocked}
            placeholder={
              isStopCountdown
                ? 'Rodada encerrada'
                : isLetterConcealed
                  ? 'Sorteando a letra da rodada...'
                  : `Começa com ${room.currentLetter ?? ''}...`
            }
            helperText={
              isStopCountdown
                ? 'Campos bloqueados após o comando STOP!'
                : isLetterConcealed
                  ? 'Aguarde a roleta revelar a letra'
                  : `Digite uma resposta iniciada por ${room.currentLetter ?? ''}`
            }
            errorText={
              isInputLocked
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
            isInputLocked ||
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
            disabled={isStopCountdown}
            onPress={() => {
              void onTimeOut();
            }}
          />
        )}
      </View>
      <AdedonhaStopOverlay
        visible={isStopCountdown}
        stopTriggeredBy={room.stopTriggeredBy}
        isTriggeredByMe={isTriggeredByMe}
        lostStopRaceWinner={lostStopRaceWinner}
        secondsRemaining={secondsRemaining}
        answers={answers}
        incompleteColumnsOnStop={incompleteColumnsOnStop}
        submissionSyncStatus={submissionSyncStatus}
        submissionSyncError={submissionSyncError}
        submittedPlayersCount={submittedPlayersCount}
        totalPlayersCount={room.players.length}
        isCurrentPlayerHost={isCurrentPlayerHost}
        isFinalizingStop={isFinalizingStop}
        reduceMotion={reduceMotion}
        onRetrySubmitAnswers={onRetrySubmitAnswers}
        onFinalizeStopNow={onFinalizeStopNow}
        feedback={feedback}
      />
      {!isStopCountdown ? feedback : null}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { banner } = activeTokens.component;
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
    fieldsList: {
      gap: space.md,
    },
    actionsContainer: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
};
