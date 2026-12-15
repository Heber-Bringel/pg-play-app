import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polygon } from 'react-native-svg';
import type { AdedonhaSubmissionSyncStatus } from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

const DEFAULT_STOP_COUNTDOWN_SECONDS = 5;
const CONFETTI_COUNT = 14;
const EMPHASIZED_DECELERATE = Easing.bezier(0.05, 0.7, 0.1, 1);

const OUTER_OCTAGON_POINTS = '87,41 153,41 199,87 199,153 153,199 87,199 41,153 41,87';
const INNER_OCTAGON_POINTS = '91,50 149,50 190,91 190,149 149,190 91,190 50,149 50,91';

const IMPACT_RAYS = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
  const rInner = 104;
  const rOuter = index % 2 === 0 ? 117 : 112;
  return {
    x1: Math.round(120 + Math.cos(angle) * rInner),
    y1: Math.round(120 + Math.sin(angle) * rInner),
    x2: Math.round(120 + Math.cos(angle) * rOuter),
    y2: Math.round(120 + Math.sin(angle) * rOuter),
    isHighlight: index % 2 === 0,
  };
});

type ConfettiSpec = {
  dx: number;
  dy: number;
  size: number;
  isDiamond: boolean;
  colorIndex: number;
};

const buildStopConfetti = (
  baseRadius: number,
  spread: number,
  smallSize: number,
  largeSize: number
): ConfettiSpec[] =>
  Array.from({ length: CONFETTI_COUNT }, (_, index) => {
    const angle = (index / CONFETTI_COUNT) * Math.PI * 2;
    const distance = baseRadius + (index % 3) * spread;
    return {
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance,
      size: index % 2 === 0 ? largeSize : smallSize,
      isDiamond: index % 2 === 1,
      colorIndex: index % 5,
    };
  });

export type AdedonhaStopOverlayProps = {
  visible: boolean;
  stopTriggeredBy: string | null;
  isTriggeredByMe: boolean;
  lostStopRaceWinner?: string | null;
  secondsRemaining: number;
  totalCountdownSeconds?: number;
  answers: Record<string, string>;
  incompleteColumnsOnStop?: string[];
  submissionSyncStatus?: AdedonhaSubmissionSyncStatus;
  submissionSyncError?: string | null;
  submittedPlayersCount?: number;
  totalPlayersCount: number;
  isCurrentPlayerHost: boolean;
  isFinalizingStop?: boolean;
  reduceMotion?: boolean;
  onRetrySubmitAnswers?: () => Promise<void>;
  onFinalizeStopNow: () => Promise<void>;
  feedback?: React.ReactNode;
  themeMode?: ThemeMode;
};

/**
 * Overlay dramático de parada da rodada da Adedonha (#223):
 * escurece e bloqueia os campos atrás, explode a placa octogonal `STOP! ADEDONHA!`
 * com linhas de impacto e confetes, identifica o autor e exibe o contador curto
 * até a apuração.
 */
export const AdedonhaStopOverlay = ({
  visible,
  stopTriggeredBy,
  isTriggeredByMe,
  lostStopRaceWinner = null,
  secondsRemaining,
  totalCountdownSeconds = DEFAULT_STOP_COUNTDOWN_SECONDS,
  answers,
  incompleteColumnsOnStop = [],
  submissionSyncStatus = 'idle',
  submissionSyncError = null,
  submittedPlayersCount = 0,
  totalPlayersCount,
  isCurrentPlayerHost,
  isFinalizingStop = false,
  reduceMotion = false,
  onRetrySubmitAnswers,
  onFinalizeStopNow,
  feedback,
  themeMode,
}: AdedonhaStopOverlayProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { color, motion, space } = activeTokens.semantic;

  const badgeScale = useRef(new Animated.Value(1)).current;
  const badgeRotate = useRef(new Animated.Value(1)).current;
  const burstProgress = useRef(new Animated.Value(1)).current;
  const stopShakeX = useRef(new Animated.Value(0)).current;
  const timerPulse = useRef(new Animated.Value(1)).current;

  const stageSize = space['3xl'] * 3 + space.md;
  const confettiSpecs = useMemo(
    () =>
      buildStopConfetti(
        space['2xl'] + space.xl,
        space.md,
        space.sm,
        space.sm + space.xs
      ),
    [space]
  );
  const confettiPalette = [
    color.highlight,
    color.secondary,
    color.action,
    color.success,
    color.errorContainer,
  ];

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    if (reduceMotion) {
      badgeScale.setValue(1);
      badgeRotate.setValue(1);
      burstProgress.setValue(1);
      stopShakeX.setValue(0);
      return undefined;
    }

    badgeScale.setValue(0.32);
    badgeRotate.setValue(0);
    burstProgress.setValue(0);
    stopShakeX.setValue(0);

    const steps: Animated.CompositeAnimation[] = [
      Animated.spring(badgeScale, {
        toValue: 1,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
      Animated.spring(badgeRotate, {
        toValue: 1,
        damping: motion.spring.effects.damping,
        stiffness: motion.spring.effects.stiffness,
        useNativeDriver: true,
      }),
      Animated.timing(burstProgress, {
        toValue: 1,
        duration: motion.duration.long,
        easing: EMPHASIZED_DECELERATE,
        useNativeDriver: true,
      }),
    ];

    if (!isTriggeredByMe) {
      steps.push(
        Animated.sequence([
          Animated.timing(stopShakeX, {
            toValue: -space.sm,
            duration: motion.duration.short / 2,
            useNativeDriver: true,
          }),
          Animated.timing(stopShakeX, {
            toValue: space.sm,
            duration: motion.duration.short / 2,
            useNativeDriver: true,
          }),
          Animated.timing(stopShakeX, {
            toValue: -space.xs,
            duration: motion.duration.short / 2,
            useNativeDriver: true,
          }),
          Animated.timing(stopShakeX, {
            toValue: 0,
            duration: motion.duration.short / 2,
            useNativeDriver: true,
          }),
        ])
      );
    }

    const animation = Animated.parallel(steps);
    animation.start();
    return () => animation.stop();
  }, [
    badgeRotate,
    badgeScale,
    burstProgress,
    isTriggeredByMe,
    motion.duration.long,
    motion.duration.short,
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    reduceMotion,
    space.sm,
    space.xs,
    stopShakeX,
    visible,
  ]);

  useEffect(() => {
    if (!visible || reduceMotion) {
      timerPulse.setValue(1);
      return undefined;
    }

    timerPulse.setValue(1.18);
    const pulseAnim = Animated.spring(timerPulse, {
      toValue: 1,
      damping: motion.spring.spatial.damping,
      stiffness: motion.spring.spatial.stiffness,
      useNativeDriver: true,
    });
    pulseAnim.start();
    return () => pulseAnim.stop();
  }, [
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    reduceMotion,
    secondsRemaining,
    timerPulse,
    visible,
  ]);

  if (!visible) {
    return null;
  }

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

  const authorTitle = stopTriggeredBy
    ? `${stopTriggeredBy.toUpperCase()} PAROU A RODADA!`
    : 'TEMPO ESGOTADO!';

  const raceLostSubtitle = lostStopRaceWinner
    ? submissionSyncStatus === 'confirmed'
      ? 'Suas respostas foram enviadas para a apuração.'
      : submissionSyncStatus === 'failed'
        ? 'Não foi possível enviar suas respostas — toque em Reenviar agora.'
        : `Enviando suas respostas (${secondsRemaining}s)...`
    : null;

  const formattedSeconds = String(Math.max(0, secondsRemaining)).padStart(2, '0');
  const stopProgressPercent = Math.min(
    100,
    Math.max(
      0,
      Math.round((secondsRemaining / Math.max(1, totalCountdownSeconds)) * 100)
    )
  );

  const incompleteBannerMessage =
    incompleteColumnsOnStop.length === 1
      ? `A coluna "${incompleteColumnsOnStop[0]}" não foi concluída a tempo e entrará sem pontos na apuração.`
      : `${incompleteColumnsOnStop.length} colunas não foram concluídas a tempo (${incompleteColumnsOnStop.join(', ')}) e entrarão sem pontos na apuração.`;

  const rotatedInterpolate = badgeRotate.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: ['-14deg', '5deg', '-3deg'],
  });
  const burstOpacity = burstProgress.interpolate({
    inputRange: [0, 0.2, 0.85, 1],
    outputRange: [0, 1, 0.9, 0.45],
  });
  const burstScale = burstProgress.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0.55, 1.12, 1],
  });

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={() => undefined}
    >
      <SafeModalContainer
        variant="dialog"
        testID="adedonha-stop-modal"
        style={styles.modalBackdrop}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            testID="adedonha-stop-animation"
            accessibilityLiveRegion="assertive"
            style={[
              styles.impactSection,
              { transform: [{ translateX: stopShakeX }] },
            ]}
          >
            <View
              style={[
                styles.octagonStage,
                { width: stageSize, height: stageSize },
              ]}
            >
              {!reduceMotion ? (
                <View
                  testID="adedonha-stop-confetti"
                  pointerEvents="none"
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                  style={styles.confettiLayer}
                >
                  {confettiSpecs.map((particle, index) => (
                    <Animated.View
                      key={`stop-confetti-${index}`}
                      style={[
                        styles.confettiParticle,
                        {
                          width: particle.size,
                          height: particle.size,
                          borderRadius: particle.isDiamond
                            ? undefined
                            : particle.size / 2,
                          backgroundColor: confettiPalette[particle.colorIndex],
                          opacity: burstOpacity,
                          transform: [
                            {
                              translateX: burstProgress.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, particle.dx],
                              }),
                            },
                            {
                              translateY: burstProgress.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, particle.dy],
                              }),
                            },
                            { scale: burstScale },
                            { rotate: particle.isDiamond ? '45deg' : '0deg' },
                          ],
                        },
                      ]}
                    />
                  ))}
                </View>
              ) : null}

              <Animated.View
                testID="adedonha-stop-octagon"
                style={[
                  styles.octagonWrap,
                  {
                    transform: [
                      { scale: badgeScale },
                      { rotate: reduceMotion ? '-3deg' : rotatedInterpolate },
                    ],
                  },
                ]}
              >
                {!reduceMotion ? (
                  <Animated.View
                    testID="adedonha-stop-impact-lines"
                    pointerEvents="none"
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                    style={[
                      styles.impactLinesOverlay,
                      {
                        opacity: burstOpacity,
                        transform: [{ scale: burstScale }],
                      },
                    ]}
                  >
                    <Svg
                      width={stageSize}
                      height={stageSize}
                      viewBox="0 0 240 240"
                    >
                      {IMPACT_RAYS.map((ray, index) => (
                        <Line
                          key={`ray-${index}`}
                          x1={ray.x1}
                          y1={ray.y1}
                          x2={ray.x2}
                          y2={ray.y2}
                          stroke={
                            ray.isHighlight ? color.highlight : color.onError
                          }
                          strokeWidth={4.5}
                          strokeLinecap="round"
                        />
                      ))}
                    </Svg>
                  </Animated.View>
                ) : null}

                <Svg width={stageSize} height={stageSize} viewBox="0 0 240 240">
                  <Polygon
                    points={OUTER_OCTAGON_POINTS}
                    fill={color.error}
                    stroke={color.onError}
                    strokeWidth={6}
                    strokeLinejoin="round"
                  />
                  <Polygon
                    points={INNER_OCTAGON_POINTS}
                    fill="none"
                    stroke={color.onError}
                    strokeWidth={3}
                    strokeLinejoin="round"
                  />
                </Svg>

                <View pointerEvents="none" style={styles.octagonLabelWrap}>
                  <Text
                    allowFontScaling={false}
                    style={styles.octagonStopTitle}
                  >
                    STOP!
                  </Text>
                  <View style={styles.octagonDivider} />
                  <Text
                    allowFontScaling={false}
                    style={styles.octagonAdedonhaSubtitle}
                  >
                    ADEDONHA!
                  </Text>
                </View>
              </Animated.View>
            </View>

            <View testID="adedonha-stop-author-card" style={styles.authorCard}>
              <Text
                allowFontScaling
                testID="adedonha-stop-author"
                style={styles.authorTitle}
              >
                {authorTitle}
              </Text>
              {isTriggeredByMe ? (
                <ExpressiveTag
                  label="Você gritou ADEDONHA!"
                  icon="bullhorn"
                  tone="highlight"
                />
              ) : lostStopRaceWinner ? (
                <>
                  <ExpressiveTag
                    label={`${lostStopRaceWinner} gritou primeiro!`}
                    icon="hand-back-right"
                    tone="error"
                  />
                  {raceLostSubtitle ? (
                    <Text allowFontScaling style={styles.authorSubtitle}>
                      {raceLostSubtitle}
                    </Text>
                  ) : null}
                </>
              ) : (
                <ExpressiveTag
                  label="Campos bloqueados para todos"
                  icon="lock-outline"
                  tone="error"
                />
              )}
            </View>
          </Animated.View>

          <View
            testID="adedonha-stop-countdown-card"
            style={styles.countdownCard}
          >
            <View style={styles.countdownHeaderRow}>
              <View style={styles.countdownHeaderText}>
                <Text allowFontScaling style={styles.countdownTitle}>
                  Contando as respostas...
                </Text>
                <Text
                  allowFontScaling
                  testID="adedonha-stop-countdown-text"
                  style={styles.countdownSubtitle}
                >
                  {`Encerramento em 00:${formattedSeconds}`}
                </Text>
              </View>
              <Animated.View
                testID="adedonha-stop-timer-pulse"
                style={{ transform: [{ scale: timerPulse }] }}
              >
                <ExpressiveTimer
                  secondsRemaining={secondsRemaining}
                  reduceMotion={reduceMotion}
                />
              </Animated.View>
            </View>

            <View
              testID="adedonha-stop-countdown-bar"
              style={styles.stopCountdownTrack}
              accessibilityRole="progressbar"
              accessibilityLabel={`Encerramento em ${secondsRemaining} segundos`}
            >
              <View
                style={[
                  styles.stopCountdownFill,
                  isTriggeredByMe && styles.stopCountdownFillWinner,
                  { width: `${stopProgressPercent}%` },
                ]}
              />
            </View>

            <View style={styles.tagsRow}>
              <ExpressiveTag
                label={`Sala: ${submittedPlayersCount}/${totalPlayersCount}`}
                icon="account-check-outline"
                tone={
                  submittedPlayersCount >= totalPlayersCount
                    ? 'success'
                    : 'neutral'
                }
                accessibilityLabel={`${submittedPlayersCount} de ${totalPlayersCount} jogadores enviaram respostas`}
              />
              <ExpressiveTag
                label={syncTag.label}
                icon={syncTag.icon}
                tone={syncTag.tone}
              />
              <View testID="adedonha-stop-sound-indicator">
                <ExpressiveTag
                  label={secondsRemaining <= 3 ? 'Tique final' : 'Grito'}
                  icon="volume-high"
                  tone={isTriggeredByMe ? 'highlight' : 'error'}
                  accessibilityLabel={
                    secondsRemaining <= 3
                      ? 'Indicador sonoro: tique final'
                      : 'Indicador sonoro: grito Adedonha'
                  }
                />
              </View>
            </View>

            {incompleteColumnsOnStop.length > 0 ? (
              <View style={styles.incompleteSection}>
                <FeedbackBanner
                  message={incompleteBannerMessage}
                  kind="validation"
                />
                <View style={styles.incompleteTagsRow}>
                  {incompleteColumnsOnStop.map((columnName) => {
                    const value = (answers[columnName] ?? '').trim();
                    return (
                      <ExpressiveTag
                        key={columnName}
                        label={value ? 'Incompleta' : 'Em branco'}
                        icon="alert-circle-outline"
                        tone="error"
                        accessibilityLabel={`${columnName}: ${value ? 'resposta incompleta' : 'em branco'}`}
                      />
                    );
                  })}
                </View>
              </View>
            ) : null}

            {submissionSyncStatus === 'failed' ? (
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
            ) : null}

            {isCurrentPlayerHost ? (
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
            ) : null}

            {feedback}
          </View>
        </ScrollView>
      </SafeModalContainer>
    </Modal>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { card } = activeTokens.component;

  return StyleSheet.create({
    modalBackdrop: {
      justifyContent: 'center',
      backgroundColor: color.scrim,
    },
    scroll: {
      width: '100%',
      maxWidth: layout.modalMaxWidth,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm,
    },
    impactSection: {
      width: '100%',
      alignItems: 'center',
      gap: space.sm,
    },
    octagonStage: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    confettiLayer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
    },
    confettiParticle: {
      position: 'absolute',
    },
    octagonWrap: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    impactLinesOverlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    octagonLabelWrap: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
    },
    octagonStopTitle: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      lineHeight: font.display.lineHeight,
      fontWeight: font.display.weight,
      color: color.onError,
      textAlign: 'center',
    },
    octagonDivider: {
      width: space['3xl'] + space.lg,
      height: border.thin,
      backgroundColor: color.onError,
      borderRadius: radius.full,
    },
    octagonAdedonhaSubtitle: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onError,
      textAlign: 'center',
    },
    authorCard: {
      width: '100%',
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.borderHighlight,
      paddingHorizontal: space.md,
      paddingVertical: space.md,
      alignItems: 'center',
      gap: space.sm,
      elevation: elevation.floating,
    },
    authorTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    authorSubtitle: {
      fontFamily: font.body.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    countdownCard: {
      width: '100%',
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.border,
      padding: space.md,
      gap: space.md,
      elevation: elevation.floating,
    },
    countdownHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    countdownHeaderText: {
      flex: 1,
      gap: space.xs,
    },
    countdownTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    countdownSubtitle: {
      fontFamily: font.label.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.label.weight,
      color: color.error,
    },
    stopCountdownTrack: {
      height: space.sm,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      overflow: 'hidden',
    },
    stopCountdownFill: {
      height: '100%',
      borderRadius: radius.full,
      backgroundColor: color.error,
    },
    stopCountdownFillWinner: {
      backgroundColor: color.secondary,
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    incompleteSection: {
      gap: space.sm,
    },
    incompleteTagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.xs,
    },
  });
};
