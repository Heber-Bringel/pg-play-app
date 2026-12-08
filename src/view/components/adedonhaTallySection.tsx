import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaRoom,
  AdedonhaSubmission,
  AdedonhaSubmissionStatus,
  AdedonhaTallyVerdict,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip, type ChipTone } from '@/view/components/expressiveChip';
import { ExpressiveTag, type TagTone } from '@/view/components/expressiveTag';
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
    verdict: 'unique',
    label: 'Única (+10)',
    tone: 'success',
    icon: 'check-decagram',
    accessibilityPrefix: 'Validar Única (+10)',
  },
  {
    verdict: 'repeated',
    label: 'Repetida (+5)',
    tone: 'secondary',
    icon: 'account-multiple-check',
    accessibilityPrefix: 'Marcar Repetida (+5)',
  },
  {
    verdict: 'invalid',
    label: 'Inválida (0)',
    tone: 'error',
    icon: 'close-octagon-outline',
    accessibilityPrefix: 'Invalidar (0 pts)',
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

export type AdedonhaTallySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  currentPlayerId?: string | null;
  currentTallyColumnName: string | null;
  submissions: AdedonhaSubmission[];
  isCurrentPlayerHost: boolean;
  hostNickname?: string | null;
  pendingAction?: string | null;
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
  isCurrentPlayerHost,
  hostNickname,
  pendingAction = null,
  onRaiseDoubt,
  onJudgeSubmission,
  onAdvanceTallyColumn,
  feedback,
}: AdedonhaTallySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const totalColumns = Math.max(1, room.config.columns.length);
  const currentStep = Math.min(totalColumns, room.currentTallyColumnIndex + 1);
  const progressPercent = Math.round((currentStep / totalColumns) * 100);
  const isAdvancing = pendingAction === 'advance_tally';
  const isLastColumn = currentStep >= totalColumns;
  const isLastRound = room.currentRound >= room.config.totalRounds;
  const resolvedHostNickname =
    hostNickname ??
    room.players.find((p) => p.id === room.hostId)?.nickname ??
    null;
  const moderatorLabel = resolvedHostNickname
    ? `${resolvedHostNickname} (Moderador)`
    : 'o Moderador';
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

      <View style={styles.submissionList}>
        {submissions.map((sub) => {
          const badge = getStatusTagMeta(sub.status, sub.points);
          const isOwnSubmission = Boolean(
            currentPlayerId && sub.playerId === currentPlayerId
          );
          const hasAlreadyDoubted = Boolean(
            currentPlayerId && (sub.doubtPlayerIds ?? []).includes(currentPlayerId)
          );

          return (
            <View key={sub.id} style={styles.submissionCard}>
              <View style={styles.submissionHeader}>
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

                <View style={styles.submissionBadges}>
                  {sub.doubtCount > 0 && (
                    <ExpressiveTag
                      label={`${sub.doubtCount}`}
                      icon="hand-pointing-up"
                      tone="error"
                      accessibilityLabel={`${sub.doubtCount} dúvida(s) levantada(s)`}
                    />
                  )}
                  <ExpressiveTag
                    label={badge.label}
                    icon={badge.icon}
                    tone={badge.tone}
                    accessibilityLabel={`Status: ${badge.label}`}
                  />
                </View>
              </View>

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
                    {VERDICT_OPTIONS.map((opt) => (
                      <ExpressiveChip
                        key={opt.verdict}
                        label={opt.label}
                        icon={opt.icon}
                        tone={opt.tone}
                        selected={sub.status === opt.verdict}
                        flexGrow
                        accessibilityLabel={`${opt.accessibilityPrefix} · ${sub.playerNickname}`}
                        onPress={() => {
                          void onJudgeSubmission(sub.id, opt.verdict);
                        }}
                      />
                    ))}
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {isCurrentPlayerHost ? (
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
      )}
      {feedback}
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
