import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaAwards,
  AdedonhaPlayer,
  AdedonhaRoom,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens } from '@/view/theme';

export type AdedonhaSummarySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  currentPlayerId?: string | null;
  awards: AdedonhaAwards;
  rankedPlayers: AdedonhaPlayer[];
  isCurrentPlayerHost: boolean;
  hostNickname?: string | null;
  pendingAction?: string | null;
  onAdvanceToNextRound: () => Promise<void>;
  onRestartMatch?: () => Promise<void>;
  onGoToScoreboard: () => void;
  onExitArena?: () => void;
};

export const AdedonhaSummarySection = ({
  room,
  currentPlayerId = null,
  awards,
  rankedPlayers,
  isCurrentPlayerHost,
  hostNickname,
  pendingAction = null,
  onAdvanceToNextRound,
  onRestartMatch,
  onGoToScoreboard,
  onExitArena,
  feedback,
}: AdedonhaSummarySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const isFinished = room.phase === 'finished';
  const champion = awards.generalChampion ?? rankedPlayers[0] ?? null;
  const isAdvancingRound = pendingAction === 'next_round';
  const isRestarting = pendingAction === 'restart';
  const resolvedHostNickname =
    hostNickname ??
    room.players.find((p) => p.id === room.hostId)?.nickname ??
    null;
  const moderatorLabel = resolvedHostNickname
    ? `${resolvedHostNickname} (Moderador)`
    : 'o Moderador';

  const buildPlayerHighlight = (player: AdedonhaPlayer): string => {
    const parts: string[] = [];
    if (awards.rareVocabulary && awards.rareVocabulary.id === player.id) {
      parts.push(`Vocabulário Raro · ${player.uniqueAnswersCount} únicas`);
    } else {
      parts.push(`${player.uniqueAnswersCount} únicas`);
    }
    if (awards.fastestHand && awards.fastestHand.id === player.id) {
      parts.push(`Mão Mais Rápida · ${player.stopCount} stop(s)`);
    } else {
      parts.push(`${player.stopCount} stop(s)`);
    }
    return parts.join(' · ');
  };

  if (isFinished) {
    return (
      <View style={styles.container}>
        <View style={styles.winnerBanner}>
          <MaterialCommunityIcons
            name="trophy"
            size={activeTokens.semantic.icon.lg}
            color={activeTokens.semantic.color.onHighlight}
          />
          <View style={styles.winnerTextWrap}>
            <Text allowFontScaling style={styles.winnerTitle}>
              {champion
                ? `Vitória de ${champion.nickname}!`
                : 'Partida Encerrada!'}
            </Text>
            <Text allowFontScaling style={styles.winnerSub}>
              {champion
                ? `${champion.score} pontos · ${champion.uniqueAnswersCount} resposta(s) única(s)`
                : `Letras sorteadas: ${room.usedLetters.join(', ')}`}
            </Text>
          </View>
        </View>

        <View style={styles.cardBox}>
          <Text allowFontScaling style={styles.sectionTitle}>
            Classificação Final
          </Text>

          <View style={styles.rankingList}>
            {rankedPlayers.map((player, index) => {
              const isLeader = index === 0;
              const isMe = player.id === currentPlayerId;
              const isFastest = awards.fastestHand?.id === player.id;
              return (
                <View
                  key={player.id}
                  style={[styles.rankRow, isLeader && styles.rankRowLeader]}
                >
                  <View style={styles.rankLeft}>
                    <MaterialCommunityIcons
                      name={
                        isLeader
                          ? 'crown'
                          : isFastest
                            ? 'hand-back-right'
                            : 'account'
                      }
                      size={activeTokens.semantic.icon.md}
                      color={
                        isLeader
                          ? activeTokens.component.card.borderLeader
                          : activeTokens.semantic.color.action
                      }
                    />
                    <View style={styles.rankInfo}>
                      <Text
                        allowFontScaling
                        numberOfLines={1}
                        style={styles.rankName}
                      >
                        {`${index + 1}º · ${player.nickname}${isMe ? ' (Você)' : ''}`}
                      </Text>
                      <Text
                        allowFontScaling
                        numberOfLines={1}
                        style={styles.rankSub}
                      >
                        {buildPlayerHighlight(player)}
                      </Text>
                    </View>
                  </View>

                  <ExpressiveTag
                    label={`${player.score} pts`}
                    tone={isLeader ? 'highlight' : 'action'}
                  />
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.actionsStack}>
          {isCurrentPlayerHost && onRestartMatch ? (
            <ExpressiveButton
              label={
                isRestarting
                  ? 'Preparando revanche...'
                  : 'Jogar Novamente (Revanche)'
              }
              variant="primaryJumbo"
              icon="refresh"
              loading={isRestarting}
              disabled={isRestarting}
              onPress={() => {
                void onRestartMatch();
              }}
            />
          ) : (
            <ExpressiveButton
              label="Ir para o Placar Final"
              variant="primaryJumbo"
              icon="podium-gold"
              onPress={onGoToScoreboard}
            />
          )}

          {onExitArena ? (
            <ExpressiveButton
              label="Voltar aos Jogos"
              variant="outlined"
              icon="view-grid-outline"
              onPress={onExitArena}
            />
          ) : (
            <ExpressiveButton
              label="Ir para o Placar Final"
              variant="outlined"
              icon="podium-gold"
              onPress={onGoToScoreboard}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.roundInfoBanner}>
        <MaterialCommunityIcons
          name="trophy-award"
          size={activeTokens.semantic.icon.lg}
          color={activeTokens.component.banner.info.text}
        />
        <View style={styles.roundInfoTextWrap}>
          <Text allowFontScaling style={styles.roundInfoTitle}>
            {`Resumo da Rodada ${room.currentRound}`}
          </Text>
          <Text allowFontScaling style={styles.roundInfoSub}>
            {`Letras já sorteadas: ${room.usedLetters.join(', ')}`}
          </Text>
        </View>
        <ExpressiveTag
          label={`${room.players.length} jogadores`}
          tone="neutral"
        />
      </View>

      <View style={styles.cardBox}>
        <Text allowFontScaling style={styles.sectionTitle}>
          Classificação Parcial
        </Text>

        <View style={styles.rankingList}>
          {rankedPlayers.map((player, index) => {
            const isLeader = index === 0;
            const isMe = player.id === currentPlayerId;
            return (
              <View
                key={player.id}
                style={[styles.rankRow, isLeader && styles.rankRowLeader]}
              >
                <View style={styles.rankLeft}>
                  <View
                    style={[
                      styles.rankPosBadge,
                      isLeader && styles.rankPosBadgeLeader,
                    ]}
                  >
                    <Text
                      allowFontScaling
                      style={[
                        styles.rankPosText,
                        isLeader && styles.rankPosTextLeader,
                      ]}
                    >
                      {`${index + 1}º`}
                    </Text>
                  </View>
                  <View style={styles.rankInfo}>
                    <Text
                      allowFontScaling
                      numberOfLines={1}
                      style={styles.rankName}
                    >
                      {`${player.nickname}${isMe ? ' (Você)' : ''}`}
                    </Text>
                    <Text
                      allowFontScaling
                      numberOfLines={1}
                      style={styles.rankSub}
                    >
                      {`Respostas únicas: ${player.uniqueAnswersCount} · Gritos: ${player.stopCount}`}
                    </Text>
                  </View>
                </View>

                <ExpressiveTag
                  label={`${player.score} pts`}
                  tone={isLeader ? 'highlight' : 'action'}
                />
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.actionsStack}>
        {isCurrentPlayerHost ? (
          <ExpressiveButton
            label={
              isAdvancingRound ? 'Abrindo rodada...' : 'Girar Próxima Letra'
            }
            variant="primaryJumbo"
            icon="rotate-right"
            loading={isAdvancingRound}
            disabled={isAdvancingRound}
            onPress={() => {
              void onAdvanceToNextRound();
            }}
          />
        ) : (
          <View style={styles.waitingBanner}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={activeTokens.semantic.icon.md}
              color={activeTokens.component.banner.info.text}
            />
            <Text allowFontScaling style={styles.waitingBannerText}>
              {`Aguardando ${moderatorLabel} iniciar a próxima rodada.`}
            </Text>
          </View>
        )}
      </View>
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
    winnerBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      backgroundColor: color.highlight,
      borderColor: card.borderLeader,
      borderWidth: border.focus,
      borderRadius: card.radius,
      padding: space.lg,
      elevation: elevation.card,
    },
    winnerTextWrap: {
      flex: 1,
      gap: space.xs,
    },
    winnerTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onHighlight,
    },
    winnerSub: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onHighlight,
    },
    roundInfoBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: banner.info.bg,
      borderColor: banner.info.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      flexWrap: 'wrap',
    },
    roundInfoTextWrap: {
      flex: 1,
      gap: space.xs,
    },
    roundInfoTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: banner.info.text,
    },
    roundInfoSub: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.info.text,
    },
    cardBox: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    rankingList: {
      gap: space.sm,
    },
    rankRow: {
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
    rankRowLeader: {
      backgroundColor: color.highlightContainer,
      borderColor: card.borderLeader,
    },
    rankLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    rankPosBadge: {
      width: space.xl,
      height: space.xl,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rankPosBadgeLeader: {
      backgroundColor: color.highlight,
    },
    rankPosText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurface,
    },
    rankPosTextLeader: {
      color: color.onHighlight,
    },
    rankInfo: {
      flex: 1,
      gap: space.xs,
    },
    rankName: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    rankSub: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onSurfaceMuted,
    },
    actionsStack: {
      gap: space.sm,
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
