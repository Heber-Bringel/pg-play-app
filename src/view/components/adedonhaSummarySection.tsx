import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaAwards,
  AdedonhaPlayer,
  AdedonhaPlayerRoundSummary,
  AdedonhaRoom,
} from '@/model/entities/multiplayerSession';
import { AdedonhaPodiumCelebration } from '@/view/components/adedonhaPodiumCelebration';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens } from '@/view/theme';

const COUNT_UP_STEPS = 12;
const COUNT_UP_DURATION_MS = 600;
const PODIUM_REVEAL_STEP_MS = 240;

const DEFAULT_TIE_BREAK_CRITERION =
  'Desempate: maior pontuação → mais respostas únicas → mais gritos ADEDONHA!';

function useAnimatedCountUp(
  targetValue: number,
  startValue: number,
  reduceMotion: boolean
): number {
  const [displayed, setDisplayed] = useState<number>(
    reduceMotion ? targetValue : startValue
  );

  useEffect(() => {
    if (reduceMotion || targetValue === startValue) {
      setDisplayed(targetValue);
      return undefined;
    }

    setDisplayed(startValue);
    let currentStep = 0;
    const stepMs = Math.max(16, Math.round(COUNT_UP_DURATION_MS / COUNT_UP_STEPS));
    const timerId = setInterval(() => {
      currentStep += 1;
      if (currentStep >= COUNT_UP_STEPS) {
        setDisplayed(targetValue);
        clearInterval(timerId);
        return;
      }
      const ratio = currentStep / COUNT_UP_STEPS;
      setDisplayed(Math.round(startValue + (targetValue - startValue) * ratio));
    }, stepMs);

    return () => clearInterval(timerId);
  }, [reduceMotion, startValue, targetValue]);

  return displayed;
}

type AnimatedRankRowProps = {
  index: number;
  totalTopReveal: number;
  isFinished: boolean;
  reduceMotion: boolean;
  children: React.ReactNode;
};

const AnimatedRankRow = ({
  index,
  totalTopReveal,
  isFinished,
  reduceMotion,
  children,
}: AnimatedRankRowProps) => {
  const activeTokens = useTheme();
  const { motion, space } = activeTokens.semantic;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(
    new Animated.Value(reduceMotion ? 0 : space.sm)
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return undefined;
    }

    // No pódio final, revela 3º -> 2º -> 1º; no resumo parcial, revela de cima para baixo.
    const delayMs = isFinished
      ? index < totalTopReveal
        ? (totalTopReveal - 1 - index) * PODIUM_REVEAL_STEP_MS
        : 0
      : index * (PODIUM_REVEAL_STEP_MS / 2);

    opacity.setValue(0);
    translateY.setValue(space.sm);

    let anim: Animated.CompositeAnimation | null = null;
    const timerId = setTimeout(() => {
      anim = Animated.parallel([
        Animated.spring(opacity, {
          toValue: 1,
          damping: motion.spring.effects.damping,
          stiffness: motion.spring.effects.stiffness,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: motion.spring.spatial.damping,
          stiffness: motion.spring.spatial.stiffness,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
    }, delayMs);

    return () => {
      clearTimeout(timerId);
      anim?.stop();
    };
  }, [
    index,
    isFinished,
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    opacity,
    reduceMotion,
    space.sm,
    totalTopReveal,
    translateY,
  ]);

  return (
    <Animated.View
      testID={`adedonha-rank-row-${index + 1}`}
      style={{ opacity, transform: [{ translateY }] }}
    >
      {children}
    </Animated.View>
  );
};

type AnimatedScoreTagProps = {
  score: number;
  startScore: number;
  reduceMotion: boolean;
  tone: 'highlight' | 'action';
};

const AnimatedScoreTag = ({
  score,
  startScore,
  reduceMotion,
  tone,
}: AnimatedScoreTagProps) => {
  const displayed = useAnimatedCountUp(score, startScore, reduceMotion);
  return <ExpressiveTag label={`${displayed} pts`} tone={tone} />;
};

export type AdedonhaSummarySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  currentPlayerId?: string | null;
  awards: AdedonhaAwards;
  rankedPlayers: AdedonhaPlayer[];
  roundSummaryByPlayerId?: Record<string, AdedonhaPlayerRoundSummary>;
  hasTie?: boolean;
  tieBreakCriterion?: string;
  reduceMotion?: boolean;
  isCurrentPlayerHost: boolean;
  moderatorLabel?: string;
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
  roundSummaryByPlayerId = {},
  hasTie = false,
  tieBreakCriterion = DEFAULT_TIE_BREAK_CRITERION,
  reduceMotion = false,
  isCurrentPlayerHost,
  moderatorLabel = 'o Moderador',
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
  const lastPlayer =
    rankedPlayers.length >= 2 ? rankedPlayers[rankedPlayers.length - 1] : null;
  const isAdvancingRound = pendingAction === 'next_round';
  const isRestarting = pendingAction === 'restart';
  const totalTopReveal = Math.min(3, rankedPlayers.length);

  const championDisplayedScore = useAnimatedCountUp(
    champion?.score ?? 0,
    0,
    reduceMotion || !isFinished
  );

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

  const renderPlayerDeltaRow = (player: AdedonhaPlayer) => {
    const summary = roundSummaryByPlayerId[player.id];
    if (!summary) return null;
    const hasRoundDelta = summary.roundPointsDelta > 0;
    const hasRankChange = summary.rankDelta !== 0;
    if (!hasRoundDelta && !hasRankChange) return null;

    return (
      <View style={styles.deltaRow}>
        {hasRoundDelta && (
          <ExpressiveTag
            label={`+${summary.roundPointsDelta} nesta rodada`}
            tone="success"
          />
        )}
        {summary.rankDelta > 0 && (
          <ExpressiveTag
            label={`↑ +${summary.rankDelta}`}
            icon="arrow-up-bold"
            tone="success"
            accessibilityLabel={`Subiu ${summary.rankDelta} posição(ões)`}
          />
        )}
        {summary.rankDelta < 0 && (
          <ExpressiveTag
            label={`↓ ${summary.rankDelta}`}
            icon="arrow-down-bold"
            tone="error"
            accessibilityLabel={`Caiu ${Math.abs(summary.rankDelta)} posição(ões)`}
          />
        )}
      </View>
    );
  };

  if (isFinished) {
    return (
      <View style={styles.container}>
        <AdedonhaPodiumCelebration reduceMotion={reduceMotion} />

        <View testID="adedonha-victory-banner" style={styles.winnerBanner}>
          <MaterialCommunityIcons
            name="trophy"
            size={activeTokens.semantic.icon.lg}
            color={activeTokens.semantic.color.onHighlight}
          />
          <View style={styles.winnerTextWrap}>
            <View style={styles.winnerBadgeRow}>
              <ExpressiveTag
                label="Campeão Geral"
                icon="crown"
                tone="action"
              />
              <View testID="adedonha-victory-sound-indicator">
                <ExpressiveTag
                  label="Vitória"
                  icon="volume-high"
                  tone="neutral"
                  accessibilityLabel="Som de celebração da vitória"
                />
              </View>
            </View>
            <Text allowFontScaling style={styles.winnerTitle}>
              {champion
                ? `Vitória de ${champion.nickname}!`
                : 'Partida Encerrada!'}
            </Text>
            <Text allowFontScaling style={styles.winnerSub}>
              {champion
                ? `${championDisplayedScore} pontos · ${champion.uniqueAnswersCount} resposta(s) única(s)`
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
                <AnimatedRankRow
                  key={player.id}
                  index={index}
                  totalTopReveal={totalTopReveal}
                  isFinished
                  reduceMotion={reduceMotion}
                >
                  <View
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
                        {renderPlayerDeltaRow(player)}
                      </View>
                    </View>

                    <AnimatedScoreTag
                      score={player.score}
                      startScore={0}
                      reduceMotion={reduceMotion}
                      tone={isLeader ? 'highlight' : 'action'}
                    />
                  </View>
                </AnimatedRankRow>
              );
            })}
          </View>

          {hasTie && (
            <View testID="adedonha-tiebreak-note" style={styles.noteBox}>
              <MaterialCommunityIcons
                name="scale-balance"
                size={activeTokens.semantic.icon.sm}
                color={activeTokens.semantic.color.onSurfaceMuted}
              />
              <Text allowFontScaling style={styles.noteText}>
                {tieBreakCriterion}
              </Text>
            </View>
          )}

          {lastPlayer && (
            <View
              testID="adedonha-last-place-message"
              style={styles.lastPlaceBox}
            >
              <MaterialCommunityIcons
                name="hand-clap"
                size={activeTokens.semantic.icon.sm}
                color={activeTokens.semantic.color.action}
              />
              <Text allowFontScaling style={styles.lastPlaceText}>
                {lastPlayer.id === currentPlayerId
                  ? 'Valeu a disputa! Na próxima partida você vira o placar.'
                  : `Boa disputa, ${lastPlayer.nickname}! Na próxima partida é a virada.`}
              </Text>
            </View>
          )}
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
            const summary = roundSummaryByPlayerId[player.id];
            const startScore = summary
              ? Math.max(0, player.score - summary.roundPointsDelta)
              : player.score;

            return (
              <AnimatedRankRow
                key={player.id}
                index={index}
                totalTopReveal={totalTopReveal}
                isFinished={false}
                reduceMotion={reduceMotion}
              >
                <View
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
                      {renderPlayerDeltaRow(player)}
                    </View>
                  </View>

                  <AnimatedScoreTag
                    score={player.score}
                    startScore={startScore}
                    reduceMotion={reduceMotion}
                    tone={isLeader ? 'highlight' : 'action'}
                  />
                </View>
              </AnimatedRankRow>
            );
          })}
        </View>

        {hasTie && (
          <View testID="adedonha-tiebreak-note" style={styles.noteBox}>
            <MaterialCommunityIcons
              name="scale-balance"
              size={activeTokens.semantic.icon.sm}
              color={activeTokens.semantic.color.onSurfaceMuted}
            />
            <Text allowFontScaling style={styles.noteText}>
              {tieBreakCriterion}
            </Text>
          </View>
        )}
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
      position: 'relative',
      gap: space.md,
      overflow: 'visible',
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
    winnerBadgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.xs,
      alignItems: 'center',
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
    deltaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    noteBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      paddingTop: space.xs,
    },
    noteText: {
      flex: 1,
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    lastPlaceBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.md,
      padding: space.sm,
    },
    lastPlaceText: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      color: color.onSurface,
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
