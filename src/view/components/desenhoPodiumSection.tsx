import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  DesenhoAwards,
  DesenhoPlayer,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { RankingTeamRow } from '@/view/components/rankingTeamRow';
import { RankShapeBadge } from '@/view/components/rankShapeBadge';
import { useTheme, type AppTokens } from '@/view/theme';

export type DesenhoPodiumSectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  rankedPlayers: DesenhoPlayer[];
  awards: DesenhoAwards;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  moderatorLabel?: string;
  isRestartingLobby?: boolean;
  onRestartLobby: () => void;
  onExitRoom: () => void;
};

type PodiumSlot = {
  rank: 1 | 2 | 3;
  player: DesenhoPlayer;
};

export const DesenhoPodiumSection = ({
  rankedPlayers,
  awards,
  currentPlayerId,
  isCurrentPlayerHost,
  moderatorLabel = 'o Moderador',
  isRestartingLobby = false,
  onRestartLobby,
  onExitRoom,
  feedback,
}: DesenhoPodiumSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const topThree = rankedPlayers.slice(0, 3);
  const slots: PodiumSlot[] = [];
  if (topThree.length >= 2) {
    slots.push({ rank: 2, player: topThree[1] });
  }
  if (topThree.length >= 1) {
    slots.push({ rank: 1, player: topThree[0] });
  }
  if (topThree.length >= 3) {
    slots.push({ rank: 3, player: topThree[2] });
  }

  return (
    <View
      testID="desenho-podium-section"
      style={styles.container}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.headerCard}>
        <View style={styles.headerBadge}>
          <MaterialCommunityIcons
            name="trophy"
            size={activeTokens.semantic.icon.lg}
            color={activeTokens.component.podium.firstBadgeBg}
          />
          <Text allowFontScaling style={styles.heading}>
            Pódio Final — Desenho Relâmpago
          </Text>
        </View>
        <Text allowFontScaling style={styles.subheading}>
          {awards.generalChampion
            ? `Campeão Geral: ${awards.generalChampion.nickname}${
                awards.generalChampion.id === currentPlayerId ? ' (Você)' : ''
              } com ${awards.generalChampion.score} pts!`
            : 'Partida concluída com sucesso!'}
        </Text>
      </View>

      {slots.length > 0 && (
        <View
          testID="desenho-podium-steps"
          style={styles.podiumRow}
          accessible
          accessibilityLabel={`Pódio do Desenho Relâmpago com ${topThree.length} primeiros colocados`}
        >
          {slots.map(({ rank, player }) => {
            const isFirst = rank === 1;
            const isSecond = rank === 2;
            const isMe = player.id === currentPlayerId;
            const displayName = `${player.nickname}${isMe ? ' (Você)' : ''}`;

            const columnStyle = isFirst
              ? styles.firstColumn
              : isSecond
                ? styles.secondColumn
                : styles.thirdColumn;
            const nameColorStyle = isFirst
              ? styles.firstText
              : isSecond
                ? styles.secondText
                : styles.thirdText;
            const nameSizeStyle = isFirst
              ? styles.firstPlayerName
              : styles.otherPlayerName;

            return (
              <View
                key={player.id}
                testID={`desenho-podium-slot-${rank}`}
                style={[styles.columnBase, columnStyle]}
                accessible
                accessibilityLabel={`${rank}º lugar: ${displayName}, ${player.score} pontos`}
              >
                <RankShapeBadge
                  position={rank}
                  diameter={
                    isFirst
                      ? activeTokens.component.podium.firstBadgeSize
                      : activeTokens.component.podium.badgeSize
                  }
                />

                <Text
                  allowFontScaling
                  numberOfLines={2}
                  style={[nameSizeStyle, nameColorStyle]}
                >
                  {displayName}
                </Text>

                {isFirst ? (
                  <View style={styles.firstScorePill}>
                    <Text allowFontScaling style={styles.firstScorePillText}>
                      {`${player.score} pts`}
                    </Text>
                  </View>
                ) : (
                  <Text allowFontScaling style={[styles.scoreText, nameColorStyle]}>
                    {`${player.score} pts`}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      {(awards.bestArtist || awards.eagleEye) && (
        <View style={styles.sectionCard}>
          <Text allowFontScaling style={styles.sectionTitle}>
            Destaques da Sala
          </Text>
          <View style={styles.awardsList}>
            {awards.bestArtist && (
              <View style={styles.awardRow}>
                <MaterialCommunityIcons
                  name="palette"
                  size={activeTokens.semantic.icon.md}
                  color={activeTokens.semantic.color.secondary}
                />
                <View style={styles.awardInfo}>
                  <Text allowFontScaling style={styles.awardTitle}>
                    {`Melhor Artista: ${awards.bestArtist.nickname}${
                      awards.bestArtist.id === currentPlayerId ? ' (Você)' : ''
                    }`}
                  </Text>
                  <Text allowFontScaling style={styles.awardMetric}>
                    {`${awards.bestArtist.drawingScore} pts desenhando`}
                  </Text>
                </View>
              </View>
            )}

            {awards.eagleEye && (
              <View style={styles.awardRow}>
                <MaterialCommunityIcons
                  name="eye-check-outline"
                  size={activeTokens.semantic.icon.md}
                  color={activeTokens.semantic.color.success}
                />
                <View style={styles.awardInfo}>
                  <Text allowFontScaling style={styles.awardTitle}>
                    {`Olho de Águia: ${awards.eagleEye.nickname}${
                      awards.eagleEye.id === currentPlayerId ? ' (Você)' : ''
                    }`}
                  </Text>
                  <Text allowFontScaling style={styles.awardMetric}>
                    {`${awards.eagleEye.firstGuessCount}x primeiro a acertar`}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      )}

      <View style={styles.sectionCard}>
        <Text allowFontScaling style={styles.sectionTitle}>
          Classificação Completa
        </Text>
        {rankedPlayers.map((player, index) => {
          const isMe = player.id === currentPlayerId;
          return (
            <RankingTeamRow
              key={player.id}
              position={index + 1}
              teamName={`${player.nickname}${isMe ? ' (Você)' : ''}`}
              score={player.score}
              isLeader={index === 0 && player.score > 0}
              maxScore={rankedPlayers[0]?.score ?? 0}
              size="compact"
            />
          );
        })}
      </View>

      {isCurrentPlayerHost ? (
        <ExpressiveButton
          label={isRestartingLobby ? 'Reiniciando...' : 'Jogar Novamente'}
          variant="primaryJumbo"
          icon="replay"
          loading={isRestartingLobby}
          disabled={isRestartingLobby}
          onPress={onRestartLobby}
        />
      ) : (
        <View style={styles.waitingBanner} accessibilityLiveRegion="polite">
          <MaterialCommunityIcons
            name="clock-outline"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.info.text}
          />
          <Text allowFontScaling style={styles.waitingText}>
            {`Aguardando ${moderatorLabel} iniciar uma nova partida...`}
          </Text>
        </View>
      )}

      <ExpressiveButton
        label="Voltar ao Início"
        variant="outlined"
        icon="home-outline"
        onPress={onExitRoom}
      />
      {feedback}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } =
    activeTokens.semantic;
  const { card, banner, podium } = activeTokens.component;

  return StyleSheet.create({
    container: {
      gap: space.md,
    },
    headerCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      elevation: elevation.card,
      gap: space.xs,
      alignItems: 'center',
    },
    headerBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    heading: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
      flexShrink: 1,
    },
    subheading: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    podiumRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: space.sm,
      width: '100%',
    },
    columnBase: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.sm,
      paddingVertical: space.md,
      gap: space.sm,
    },
    firstColumn: {
      minHeight: podium.firstMinHeight,
      backgroundColor: podium.firstBg,
      borderRadius: podium.radiusFirst,
    },
    secondColumn: {
      minHeight: podium.secondMinHeight,
      backgroundColor: podium.secondBg,
      borderRadius: podium.radiusOther,
    },
    thirdColumn: {
      minHeight: podium.thirdMinHeight,
      backgroundColor: podium.thirdBg,
      borderRadius: podium.radiusOther,
    },
    firstPlayerName: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      textAlign: 'center',
    },
    otherPlayerName: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      textAlign: 'center',
    },
    firstText: {
      color: podium.firstText,
    },
    secondText: {
      color: podium.secondText,
    },
    thirdText: {
      color: podium.thirdText,
    },
    firstScorePill: {
      backgroundColor: podium.firstBadgeBg,
      borderRadius: radius.full,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
    },
    firstScorePillText: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: podium.firstBadgeText,
    },
    scoreText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      textAlign: 'center',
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
    awardsList: {
      gap: space.sm,
    },
    awardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.md,
      padding: space.sm,
    },
    awardInfo: {
      flex: 1,
      gap: space.xs,
    },
    awardTitle: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    awardMetric: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    waitingBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: banner.info.bg,
      borderColor: banner.info.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      padding: space.md,
    },
    waitingText: {
      flex: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: banner.info.text,
    },
  });
};
