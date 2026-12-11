import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaPlayer,
  AdedonhaRoom,
  AdedonhaSubmission,
  AdedonhaSubmissionStatus,
  AdedonhaSubmissionSyncStatus,
  AdedonhaTallyVerdict,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip, type ChipTone } from '@/view/components/expressiveChip';
import { ExpressiveTag, type TagTone } from '@/view/components/expressiveTag';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { useTheme, type AppTokens } from '@/view/theme';

type VerdictOption = {
  verdict: AdedonhaTallyVerdict;
  label: string;
  tone: ChipTone;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  accessibilityPrefix: string;
};

const VERDICT_OPTIONS: VerdictOption[] = [
  {
    verdict: 'valid',
    label: 'Válida',
    tone: 'success',
    icon: 'check-decagram',
    accessibilityPrefix: 'Validar resposta',
  },
  {
    verdict: 'invalid',
    label: 'Inválida',
    tone: 'error',
    icon: 'close-octagon-outline',
    accessibilityPrefix: 'Invalidar resposta',
  },
];

function getStatusTagMeta(status: AdedonhaSubmissionStatus, points: number): {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  tone: TagTone;
} {
  if (status === 'unique') {
    return {
      label: `Única (+${points} pts)`,
      icon: 'star-circle',
      tone: 'success',
    };
  }
  if (status === 'repeated') {
    return {
      label: `Repetida (+${points} pts)`,
      icon: 'handshake',
      tone: 'secondary',
    };
  }
  return {
    label: `Inválida (${points} pts)`,
    icon: 'close-circle',
    tone: 'error',
  };
}

const TALLY_STAGGER_MS = 120;
const TALLY_VERDICT_DELAY_MS = 100;

type StaggeredTallyCardProps = {
  index: number;
  columnStep: number;
  reduceMotion: boolean;
  style: object;
  headerStyle: object;
  badgesStyle: object;
  verdictBadge: React.ReactNode;
  headerLeft: React.ReactNode;
  badgesBeforeVerdict: React.ReactNode;
  children: React.ReactNode;
};

const StaggeredTallyCard = ({
  index,
  columnStep,
  reduceMotion,
  style,
  headerStyle,
  badgesStyle,
  verdictBadge,
  headerLeft,
  badgesBeforeVerdict,
  children,
}: StaggeredTallyCardProps) => {
  const activeTokens = useTheme();
  const { motion, space } = activeTokens.semantic;
  const cardOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const cardTranslateY = useRef(
    new Animated.Value(reduceMotion ? 0 : space.sm)
  ).current;
  const verdictOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const verdictScale = useRef(
    new Animated.Value(reduceMotion ? 1 : motion.scale.pressed)
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      cardOpacity.setValue(1);
      cardTranslateY.setValue(0);
      verdictOpacity.setValue(1);
      verdictScale.setValue(1);
      return undefined;
    }

    cardOpacity.setValue(0);
    cardTranslateY.setValue(space.sm);
    verdictOpacity.setValue(0);
    verdictScale.setValue(motion.scale.pressed);

    let anim: Animated.CompositeAnimation | null = null;
    let verdictAnim: Animated.CompositeAnimation | null = null;
    let verdictTimerId: ReturnType<typeof setTimeout> | null = null;
    const timerId = setTimeout(() => {
      anim = Animated.parallel([
        Animated.spring(cardOpacity, {
          toValue: 1,
          damping: motion.spring.effects.damping,
          stiffness: motion.spring.effects.stiffness,
          useNativeDriver: true,
        }),
        Animated.spring(cardTranslateY, {
          toValue: 0,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
      ]);
      anim.start();

      verdictTimerId = setTimeout(() => {
        verdictAnim = Animated.parallel([
          Animated.spring(verdictOpacity, {
            toValue: 1,
            damping: motion.spring.effects.damping,
            stiffness: motion.spring.effects.stiffness,
            useNativeDriver: true,
          }),
          Animated.spring(verdictScale, {
            toValue: 1,
            damping: motion.spring.spatial.damping,
            stiffness: motion.spring.spatial.stiffness,
            useNativeDriver: true,
          }),
        ]);
        verdictAnim.start();
      }, TALLY_VERDICT_DELAY_MS);
    }, index * TALLY_STAGGER_MS);

    return () => {
      clearTimeout(timerId);
      if (verdictTimerId !== null) clearTimeout(verdictTimerId);
      anim?.stop();
      verdictAnim?.stop();
    };
  }, [
    cardOpacity,
    cardTranslateY,
    columnStep,
    index,
    motion.scale.pressed,
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    reduceMotion,
    space.sm,
    verdictOpacity,
    verdictScale,
  ]);

  return (
    <Animated.View
      testID={`adedonha-tally-card-${index}`}
      style={[
        style,
        { opacity: cardOpacity, transform: [{ translateY: cardTranslateY }] },
      ]}
    >
      <View style={headerStyle}>
        {headerLeft}
        <View style={badgesStyle}>
          {badgesBeforeVerdict}
          <Animated.View
            style={{
              opacity: verdictOpacity,
              transform: [{ scale: verdictScale }],
            }}
          >
            {verdictBadge}
          </Animated.View>
        </View>
      </View>
      {children}
    </Animated.View>
  );
};

export type AdedonhaTallySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  currentPlayerId?: string | null;
  currentTallyColumnName: string | null;
  submissions: AdedonhaSubmission[];
  missingPlayers?: AdedonhaPlayer[];
  submissionSyncStatus?: AdedonhaSubmissionSyncStatus;
  submissionSyncError?: string | null;
  isCurrentPlayerHost: boolean;
  moderatorLabel?: string;
  pendingAction?: string | null;
  reduceMotion?: boolean;
  hideFooter?: boolean;
  onRetrySubmitAnswers?: () => Promise<void>;
  onRaiseDoubt: (submissionId: string) => Promise<void>;
  onJudgeSubmission: (
    submissionId: string,
    verdict: AdedonhaTallyVerdict
  ) => Promise<void>;
  onAdvanceTallyColumn: () => Promise<void>;
};

export const AdedonhaTallySection = ({
  room,
  currentPlayerId = null,
  currentTallyColumnName,
  submissions,
  missingPlayers = [],
  submissionSyncStatus = 'idle',
  submissionSyncError = null,
  isCurrentPlayerHost,
  moderatorLabel = 'o Moderador',
  pendingAction = null,
  reduceMotion = false,
  hideFooter = false,
  onRetrySubmitAnswers,
  onRaiseDoubt,
  onJudgeSubmission,
  onAdvanceTallyColumn,
  feedback,
}: AdedonhaTallySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const playerById = useMemo(
    () => new Map(room.players.map((p) => [p.id, p])),
    [room.players]
  );

  const totalColumns = Math.max(1, room.config.columns.length);
  const currentStep = Math.min(totalColumns, room.currentTallyColumnIndex + 1);
  const progressPercent = Math.round((currentStep / totalColumns) * 100);
  const isAdvancing = pendingAction === 'advance_tally';
  const isLastColumn = currentStep >= totalColumns;
  const isLastRound = room.currentRound >= room.config.totalRounds;
  const advanceButtonLabel = isAdvancing
    ? 'Confirmando...'
    : !isLastColumn
      ? 'Confirmar e Próxima Coluna'
      : isLastRound
        ? 'Confirmar e Ir para o Placar Final'
        : 'Concluir Apuração da Rodada';

  return (
    <View style={styles.container}>
      <View style={styles.progressHeaderCard}>
        <View style={styles.progressTopRow}>
          <Text allowFontScaling style={styles.progressCounter}>
            {`Coluna ${currentStep} de ${totalColumns}`}
          </Text>
          <Text allowFontScaling style={styles.progressOrigin}>
            {room.stopTriggeredBy
              ? `${room.stopTriggeredBy} pediu ADEDONHA!`
              : 'Tempo esgotado'}
          </Text>
        </View>
        <Text allowFontScaling style={styles.columnTitle}>
          {currentTallyColumnName ?? ''}
        </Text>
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${progressPercent}%` }]}
          />
        </View>
      </View>

      {submissionSyncStatus === 'failed' && (
        <FeedbackBanner
          message={
            submissionSyncError ??
            'Suas respostas desta rodada não foram registradas na apuração.'
          }
          kind="connection"
          primaryActionLabel={
            !room.tallyLocked &&
            room.currentTallyColumnIndex === 0 &&
            onRetrySubmitAnswers
              ? 'Reenviar agora'
              : undefined
          }
          onPrimaryAction={
            !room.tallyLocked &&
            room.currentTallyColumnIndex === 0 &&
            onRetrySubmitAnswers
              ? () => {
                  void onRetrySubmitAnswers();
                }
              : undefined
          }
        />
      )}

      <View style={styles.submissionList}>
        {submissions.map((sub, subIndex) => {
          const badge = getStatusTagMeta(sub.status, sub.points);
          const owner = playerById.get(sub.playerId);
          const isOffline = owner?.isConnected === false;
          const isOwnSubmission = Boolean(
            currentPlayerId && sub.playerId === currentPlayerId
          );
          const hasAlreadyDoubted = Boolean(
            currentPlayerId && (sub.doubtPlayerIds ?? []).includes(currentPlayerId)
          );

          return (
            <StaggeredTallyCard
              key={sub.id}
              index={subIndex}
              columnStep={currentStep}
              reduceMotion={reduceMotion}
              style={styles.submissionCard}
              headerStyle={styles.submissionHeader}
              badgesStyle={styles.submissionBadges}
              headerLeft={
                <View style={styles.submissionPlayerInfo}>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.submissionPlayerName}
                  >
                    {isOwnSubmission
                      ? `${sub.playerNickname} (Você)`
                      : sub.playerNickname}
                  </Text>
                  <Text allowFontScaling style={styles.answerText}>
                    {sub.answerText.trim() ? sub.answerText : '(Em branco)'}
                  </Text>
                </View>
              }
              badgesBeforeVerdict={
                <>
                  <ExpressiveTag
                    label={isOffline ? 'Offline' : 'Online'}
                    icon={isOffline ? 'wifi-off' : 'wifi'}
                    tone={isOffline ? 'error' : 'success'}
                    accessibilityLabel={
                      isOffline
                        ? `${sub.playerNickname}: desconectado`
                        : `${sub.playerNickname}: conectado`
                    }
                  />
                  {sub.doubtCount > 0 && (
                    <ExpressiveTag
                      label={`${sub.doubtCount}`}
                      icon="hand-pointing-up"
                      tone="error"
                      accessibilityLabel={`${sub.doubtCount} dúvida(s) levantada(s)`}
                    />
                  )}
                </>
              }
              verdictBadge={
                <ExpressiveTag
                  label={badge.label}
                  icon={badge.icon}
                  tone={badge.tone}
                  accessibilityLabel={`Status: ${badge.label}`}
                />
              }
            >
              {!isOwnSubmission && (
                <ExpressiveChip
                  label={
                    hasAlreadyDoubted
                      ? `Dúvida registrada (${sub.doubtCount})`
                      : sub.doubtCount > 0
                        ? `Levantar Dúvida (${sub.doubtCount})`
                        : 'Levantar Dúvida'
                  }
                  icon={hasAlreadyDoubted ? 'check' : 'hand-pointing-up'}
                  tone={
                    hasAlreadyDoubted
                      ? 'neutral'
                      : sub.doubtCount > 0
                        ? 'error'
                        : 'action'
                  }
                  disabled={hasAlreadyDoubted || pendingAction === 'doubt'}
                  fullWidth
                  accessibilityLabel={
                    hasAlreadyDoubted
                      ? `Dúvida registrada · ${sub.playerNickname}`
                      : `Levantar Dúvida · ${sub.playerNickname}`
                  }
                  onPress={() => {
                    void onRaiseDoubt(sub.id);
                  }}
                />
              )}

              {isCurrentPlayerHost && (
                <View style={styles.verdictSection}>
                  <View style={styles.verdictRow}>
                    {VERDICT_OPTIONS.map((opt) => {
                      const isBlankAnswer = sub.answerText.trim().length === 0;
                      const isSubmissionValid =
                        sub.status === 'unique' || sub.status === 'repeated';
                      const isSelected =
                        opt.verdict === 'valid'
                          ? isSubmissionValid
                          : sub.status === 'invalid';
                      return (
                        <ExpressiveChip
                          key={opt.verdict}
                          label={opt.label}
                          icon={opt.icon}
                          tone={opt.tone}
                          selected={isSelected}
                          disabled={opt.verdict === 'valid' && isBlankAnswer}
                          flexGrow
                          accessibilityLabel={`${opt.accessibilityPrefix} · ${sub.playerNickname}`}
                          onPress={() => {
                            void onJudgeSubmission(sub.id, opt.verdict);
                          }}
                        />
                      );
                    })}
                  </View>
                </View>
              )}
            </StaggeredTallyCard>
          );
        })}

        {missingPlayers.map((player) => {
          const isOwn = Boolean(
            currentPlayerId && player.id === currentPlayerId
          );
          const isOffline = player.isConnected === false;
          return (
            <View
              key={`missing-${player.id}`}
              style={styles.submissionCard}
            >
              <View style={styles.submissionHeader}>
                <View style={styles.submissionPlayerInfo}>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.submissionPlayerName}
                  >
                    {isOwn ? `${player.nickname} (Você)` : player.nickname}
                  </Text>
                  <Text allowFontScaling style={styles.missingAnswerText}>
                    (Sem envio registrado)
                  </Text>
                </View>

                <View style={styles.submissionBadges}>
                  <ExpressiveTag
                    label={isOffline ? 'Offline' : 'Online'}
                    icon={isOffline ? 'wifi-off' : 'wifi'}
                    tone={isOffline ? 'error' : 'success'}
                    accessibilityLabel={
                      isOffline
                        ? `${player.nickname}: desconectado`
                        : `${player.nickname}: conectado`
                    }
                  />
                  <ExpressiveTag
                    label="Sem envio (0 pts)"
                    icon="minus-circle-outline"
                    tone="neutral"
                    accessibilityLabel={`${player.nickname}: sem envio registrado (0 pts)`}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {!hideFooter &&
        (isCurrentPlayerHost ? (
          <View style={styles.tallyFooter}>
            <ExpressiveButton
              label={advanceButtonLabel}
              variant="primaryJumbo"
              icon={isLastColumn ? 'trophy-outline' : 'check-all'}
              loading={isAdvancing}
              disabled={isAdvancing}
              onPress={() => {
                void onAdvanceTallyColumn();
              }}
            />
          </View>
        ) : (
          <View style={styles.waitingBanner}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={activeTokens.semantic.icon.md}
              color={activeTokens.component.banner.info.text}
            />
            <Text allowFontScaling style={styles.waitingBannerText}>
              {`Aguardando ${moderatorLabel} confirmar os vereditos e avançar a coluna.`}
            </Text>
          </View>
        ))}
      {!hideFooter && feedback}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } =
    activeTokens.semantic;
  const { card, banner } = activeTokens.component;
  return StyleSheet.create({
    container: {
      gap: space.md,
    },
    progressHeaderCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    progressTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
      flexWrap: 'wrap',
    },
    progressCounter: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.action,
    },
    progressOrigin: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onSurfaceMuted,
    },
    columnTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    progressTrack: {
      height: space.xs,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      overflow: 'hidden',
    },
    progressFill: {
      height: space.xs,
      borderRadius: radius.full,
      backgroundColor: color.action,
    },
    submissionList: {
      gap: space.md,
    },
    submissionCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    submissionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    submissionPlayerInfo: {
      flex: 1,
      gap: space.xs,
    },
    submissionPlayerName: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurfaceMuted,
    },
    answerText: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    missingAnswerText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    submissionBadges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      flexWrap: 'wrap',
    },
    verdictSection: {
      paddingTop: space.xs,
    },
    verdictRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    tallyFooter: {
      paddingTop: space.xs,
    },
    waitingBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      borderColor: banner.info.border,
      backgroundColor: banner.info.bg,
    },
    waitingBannerText: {
      flex: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: banner.info.text,
    },
  });
};
