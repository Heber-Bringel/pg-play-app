import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  CidadeDormePlayer,
  CidadeDormeRole,
  CidadeDormeRoom,
  CidadeDormeVotingProgress,
} from '@/model/entities/multiplayerSession';
import { ConfirmModal } from '@/view/components/confirmModal';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { SelectableOptionItem } from '@/view/components/selectableOptionItem';
import { useTheme, type AppTokens } from '@/view/theme';

const ROLE_LABELS: Record<CidadeDormeRole, string> = {
  cidadao: 'Cidadão',
  assassino: 'Assassino',
  anjo: 'Anjo',
  detetive: 'Detetive',
};

const ROLE_ICONS: Record<
  CidadeDormeRole,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  assassino: 'incognito',
  anjo: 'shield-check',
  detetive: 'magnify',
  cidadao: 'home-account',
};

export type CidadeDormeDaySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: CidadeDormeRoom;
  voteOutcomeSummary?: string | null;
  currentPlayer: CidadeDormePlayer | null;
  isCurrentPlayerHost: boolean;
  moderatorLabel?: string;
  selectedVoteTargetId: string | null;
  missedNightActionNotice?: string | null;
  secondsRemaining: number;
  /** Andamento da votação (#192): contador e quem ainda falta votar. */
  votingProgress: CidadeDormeVotingProgress | null;
  /** O Moderador abriu a votação antes do tempo do debate acabar (#192). */
  isDebateEndedEarly: boolean;
  /** O cronômetro da votação zerou e falta a apuração (#192). */
  isVotingTimeUp: boolean;
  /** Modal "Apurar com N/M votos?" aberto (#192). */
  confirmingPartialTally: boolean;
  reduceMotion?: boolean;
  pendingAction?: string | null;
  onDismissMissedNightActionNotice?: () => void;
  onStartVotingPhase: () => Promise<void>;
  onSelectVoteTarget: (targetIdOrSkip: string) => void;
  onCastVote: () => Promise<void>;
  onRequestTallyVotes: () => Promise<void>;
  onCancelPartialTally: () => void;
  onConfirmPartialTally: () => Promise<void>;
  onStartNextNight: () => Promise<void>;
  onRestartMatch: () => Promise<void>;
  onExitArena: () => void;
};

export const CidadeDormeDaySection = ({
  room,
  voteOutcomeSummary,
  currentPlayer,
  isCurrentPlayerHost,
  moderatorLabel = 'o Moderador',
  selectedVoteTargetId,
  missedNightActionNotice = null,
  secondsRemaining,
  votingProgress,
  isDebateEndedEarly,
  isVotingTimeUp,
  confirmingPartialTally,
  reduceMotion = false,
  pendingAction = null,
  onDismissMissedNightActionNotice,
  onStartVotingPhase,
  onSelectVoteTarget,
  onCastVote,
  onRequestTallyVotes,
  onCancelPartialTally,
  onConfirmPartialTally,
  onStartNextNight,
  onRestartMatch,
  onExitArena,
  feedback,
}: CidadeDormeDaySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const dawnSlideAnim = useRef(new Animated.Value(0)).current;
  const dawnOpacityAnim = useRef(new Animated.Value(1)).current;
  const voteBarAnim = useRef(new Animated.Value(1)).current;
  const winnerScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (room.phase !== 'day_debate' || reduceMotion) {
      dawnSlideAnim.setValue(0);
      dawnOpacityAnim.setValue(1);
      return;
    }
    dawnSlideAnim.setValue(-16);
    dawnOpacityAnim.setValue(0);
    Animated.spring(dawnSlideAnim, {
      toValue: 0,
      damping: activeTokens.semantic.motion.spring.spatial.damping,
      stiffness: activeTokens.semantic.motion.spring.spatial.stiffness,
      useNativeDriver: true,
    }).start();
    Animated.timing(dawnOpacityAnim, {
      toValue: 1,
      duration: activeTokens.semantic.motion.duration.medium,
      useNativeDriver: true,
    }).start();
  }, [
    activeTokens.semantic.motion.duration.medium,
    activeTokens.semantic.motion.spring.spatial.damping,
    activeTokens.semantic.motion.spring.spatial.stiffness,
    dawnOpacityAnim,
    dawnSlideAnim,
    reduceMotion,
    room.currentRound,
    room.phase,
  ]);

  useEffect(() => {
    if (room.phase !== 'vote_result' || reduceMotion) {
      voteBarAnim.setValue(1);
      return;
    }
    voteBarAnim.setValue(0);
    Animated.timing(voteBarAnim, {
      toValue: 1,
      duration: activeTokens.semantic.motion.duration.medium,
      useNativeDriver: true,
    }).start();
  }, [
    activeTokens.semantic.motion.duration.medium,
    reduceMotion,
    room.currentRound,
    room.phase,
    voteBarAnim,
  ]);

  useEffect(() => {
    if (room.phase !== 'finished' || reduceMotion) {
      winnerScaleAnim.setValue(1);
      return;
    }
    winnerScaleAnim.setValue(0.92);
    Animated.spring(winnerScaleAnim, {
      toValue: 1,
      damping: activeTokens.semantic.motion.spring.spatial.damping,
      stiffness: activeTokens.semantic.motion.spring.spatial.stiffness,
      useNativeDriver: true,
    }).start();
  }, [
    activeTokens.semantic.motion.spring.spatial.damping,
    activeTokens.semantic.motion.spring.spatial.stiffness,
    reduceMotion,
    room.phase,
    winnerScaleAnim,
  ]);

  const alivePlayers = room.players.filter((p) => p.isAlive);
  const votingCandidates = alivePlayers.filter(
    (player) => !currentPlayer || player.id !== currentPlayer.id
  );
  const isAlive = Boolean(currentPlayer?.isAlive);
  const isSpectator = Boolean(
    currentPlayer?.isSpectator ||
      (currentPlayer && !currentPlayer.isAlive && currentPlayer.role === null)
  );
  const hasVoted = Boolean(currentPlayer?.hasVoted);
  const totalVotesCast = votingProgress?.votesCast ?? 0;
  const aliveVotersCount = votingProgress?.aliveCount ?? alivePlayers.length;
  const missingVoters = votingProgress?.missingVoters ?? [];
  const missingVotersNames = missingVoters.map((p) => p.nickname).join(', ');

  const selectedVoteCandidate = votingCandidates.find(
    (p) => p.id === selectedVoteTargetId
  );

  const voteConfirmLabel =
    pendingAction === 'cast_vote'
      ? 'Registrando voto...'
      : hasVoted
        ? 'Atualizar Meu Voto Secreto'
        : selectedVoteTargetId === 'skip'
          ? 'Confirmar Pular Voto'
          : selectedVoteCandidate
            ? `Confirmar Voto em ${selectedVoteCandidate.nickname}`
            : 'Confirmar Meu Voto';

  const isNoVictimTimeout = Boolean(
    room.dawnReport &&
      room.dawnReport.attackedPlayerId === null &&
      !room.dawnReport.savedByAngel
  );

  const dawnTitle = room.dawnReport?.savedByAngel
    ? 'O Anjo Salvou a Vítima!'
    : room.dawnReport?.eliminatedNickname
      ? `${room.dawnReport.eliminatedNickname} foi eliminado`
      : isNoVictimTimeout
        ? 'Nenhuma vítima foi escolhida a tempo'
        : 'A Cidade Acorda';

  const dawnBody = room.dawnReport?.savedByAngel
    ? 'A madrugada foi tensa, mas o Anjo protegeu a vítima a tempo! Ninguém foi eliminado.'
    : room.dawnReport?.eliminatedNickname
      ? room.narratorCaption ||
        `Triste notícia na cidade: ${room.dawnReport.eliminatedNickname} foi eliminado durante a noite.`
      : isNoVictimTimeout
        ? room.narratorCaption ||
          'Nenhuma vítima foi escolhida a tempo durante a noite.'
        : room.narratorCaption ||
          'Todos podem abrir os olhos para iniciar o debate do dia.';

  return (
    <View style={styles.container}>
      {!isAlive && room.phase !== 'finished' && (
        <View
          style={styles.spectatorBanner}
          accessibilityRole="alert"
          accessibilityLabel={
            isSpectator
              ? 'Você entrou como espectador — Acompanhe em silêncio até a próxima partida'
              : 'Você foi eliminado — Acompanhe em silêncio'
          }
        >
          <MaterialCommunityIcons
            name={isSpectator ? 'eye-outline' : 'ghost-outline'}
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.error.text}
          />
          <Text allowFontScaling style={styles.spectatorText}>
            {isSpectator
              ? 'Você entrou como espectador — Acompanhe em silêncio até a próxima partida.'
              : 'Você foi eliminado — Acompanhe em silêncio.'}
          </Text>
        </View>
      )}

      {room.phase === 'day_debate' && (
        <View style={styles.sectionBlock}>
          <View style={styles.timerRow}>
            <ExpressiveTimer
              secondsRemaining={secondsRemaining}
              reduceMotion={reduceMotion}
            />
          </View>

          {missedNightActionNotice && (
            <FeedbackBanner
              testID="cidade-dorme-missed-night-banner"
              tone="warning"
              kind="validation"
              icon="clock-alert-outline"
              message={missedNightActionNotice}
              onDismiss={onDismissMissedNightActionNotice}
              reduceMotion={reduceMotion}
            />
          )}

          <Animated.View
            style={[
              styles.dawnCard,
              room.dawnReport?.savedByAngel
                ? styles.dawnCardSaved
                : room.dawnReport?.eliminatedNickname
                  ? styles.dawnCardEliminated
                  : styles.dawnCardNeutral,
              {
                opacity: dawnOpacityAnim,
                transform: [{ translateY: dawnSlideAnim }],
              },
            ]}
          >
            <View style={styles.dawnTagsRow}>
              <ExpressiveTag
                label={
                  room.dawnReport?.savedByAngel
                    ? 'Salvo pelo Anjo'
                    : room.dawnReport?.eliminatedNickname
                      ? 'Eliminado na Noite'
                      : isNoVictimTimeout
                        ? 'Sem ataque na noite'
                        : 'Boletim do Amanhecer'
                }
                icon={
                  room.dawnReport?.savedByAngel
                    ? 'shield-check'
                    : isNoVictimTimeout
                      ? 'clock-alert-outline'
                      : 'weather-sunny'
                }
                tone={
                  room.dawnReport?.savedByAngel
                    ? 'success'
                    : room.dawnReport?.eliminatedNickname
                      ? 'error'
                      : isNoVictimTimeout
                        ? 'neutral'
                        : 'action'
                }
              />
              {room.dawnReport?.eliminatedRole && (
                <ExpressiveTag
                  label={ROLE_LABELS[room.dawnReport.eliminatedRole]}
                  tone="neutral"
                />
              )}
            </View>

            <Text allowFontScaling style={styles.dawnTitle}>
              {dawnTitle}
            </Text>

            <View style={styles.dawnCaptionRow}>
              <MaterialCommunityIcons
                name="volume-high"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.semantic.color.action}
              />
              <Text allowFontScaling style={styles.dawnDescription}>
                {dawnBody}
              </Text>
            </View>
          </Animated.View>

          <View style={styles.debateBox}>
            <Text allowFontScaling style={styles.sectionTitle}>
              Debate Presencial na Roda
            </Text>
            <Text allowFontScaling style={styles.sectionSubtitle}>
              Conversem, apresentem argumentos e descubram quem está blefando antes de votar.
            </Text>
          </View>

          {isCurrentPlayerHost ? (
            <ExpressiveButton
              label={
                pendingAction === 'start_voting'
                  ? 'Abrindo votação...'
                  : 'Iniciar Votação Secreta'
              }
              variant="primaryJumbo"
              icon="vote-outline"
              loading={pendingAction === 'start_voting'}
              disabled={pendingAction === 'start_voting'}
              onPress={() => {
                void onStartVotingPhase();
              }}
            />
          ) : (
            <View style={styles.waitingCard}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <Text allowFontScaling style={styles.waitingText}>
                {`Aguardando ${moderatorLabel} encerrar o debate e abrir a votação secreta.`}
              </Text>
            </View>
          )}
        </View>
      )}

      {room.phase === 'day_voting' && (
        <View style={styles.sectionBlock}>
          <View style={styles.timerRow}>
            <ExpressiveTimer
              secondsRemaining={secondsRemaining}
              reduceMotion={reduceMotion}
            />
          </View>

          {isDebateEndedEarly && (
            <View
              style={styles.waitingCard}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <MaterialCommunityIcons
                name="information-outline"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <Text allowFontScaling style={styles.waitingText}>
                O Moderador encerrou o debate antes do tempo. A votação já está
                aberta: vote em quem você acredita ser o Assassino.
              </Text>
            </View>
          )}

          <View style={styles.cardBox} testID="cidade-dorme-voting-status">
            <View style={styles.missingVotersHeader}>
              <Text allowFontScaling style={styles.sectionTitle}>
                Acompanhamento da Votação
              </Text>
              <ExpressiveTag
                label={`${totalVotesCast}/${aliveVotersCount} votos`}
                tone={missingVoters.length === 0 ? 'success' : 'action'}
              />
            </View>

            {missingVoters.length === 0 ? (
              <ExpressiveTag
                label="Todos os jogadores votaram!"
                icon="check-circle-outline"
                tone="success"
              />
            ) : (
              <View style={styles.sectionBlock}>
                <Text allowFontScaling style={styles.sectionSubtitle}>
                  Faltam votar:
                </Text>
                <View style={styles.missingVotersWrap}>
                  {missingVoters.map((player) => (
                    <ExpressiveTag
                      key={player.id}
                      label={player.nickname}
                      icon="clock-outline"
                      tone="neutral"
                    />
                  ))}
                </View>
              </View>
            )}
          </View>

          {isAlive ? (
            <View style={styles.sectionBlock}>
              <Text allowFontScaling style={styles.sectionTitle}>
                Vote em quem você acredita ser o Assassino:
              </Text>

              <View style={styles.optionsList}>
                {votingCandidates.map((player, index) => (
                  <SelectableOptionItem
                    key={player.id}
                    index={index + 1}
                    label={player.nickname}
                    reduceMotion={reduceMotion}
                    selected={selectedVoteTargetId === player.id}
                    onPress={() => onSelectVoteTarget(player.id)}
                  />
                ))}

                <SelectableOptionItem
                  icon="hand-back-left-outline"
                  label="Abster-se / Pular Voto"
                  accessibilityLabel="Abster-se / Pular Voto"
                  reduceMotion={reduceMotion}
                  selected={selectedVoteTargetId === 'skip'}
                  onPress={() => onSelectVoteTarget('skip')}
                />
              </View>

              <ExpressiveButton
                label={voteConfirmLabel}
                variant="primaryJumbo"
                icon="check-decagram-outline"
                loading={pendingAction === 'cast_vote'}
                disabled={!selectedVoteTargetId || pendingAction === 'cast_vote'}
                onPress={() => {
                  void onCastVote();
                }}
              />
            </View>
          ) : null}

          {isVotingTimeUp && !isCurrentPlayerHost && (
            <View
              style={styles.waitingCard}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <MaterialCommunityIcons
                name="clock-outline"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <Text allowFontScaling style={styles.waitingText}>
                O tempo de votação acabou. Aguardando o Moderador apurar os votos.
              </Text>
            </View>
          )}

          {isCurrentPlayerHost && (
            <ExpressiveButton
              label={
                pendingAction === 'tally_votes'
                  ? 'Apurando votos...'
                  : `Apurar Votos (${totalVotesCast}/${aliveVotersCount})`
              }
              variant="tonal"
              icon="gavel"
              loading={pendingAction === 'tally_votes'}
              disabled={
                (totalVotesCast === 0 && !selectedVoteTargetId) ||
                pendingAction === 'tally_votes'
              }
              onPress={() => {
                void onRequestTallyVotes();
              }}
            />
          )}

          <ConfirmModal
            visible={confirmingPartialTally}
            icon="gavel"
            title={`Apurar com ${totalVotesCast}/${aliveVotersCount} votos?`}
            description={
              missingVoters.length === 1
                ? `1 jogador ainda não votou (${missingVotersNames}). Deseja apurar a votação agora mesmo assim?`
                : `${missingVoters.length} jogadores ainda não votaram (${missingVotersNames}). Deseja apurar a votação agora mesmo assim?`
            }
            cancelLabel="Continuar votação"
            confirmLabel="Apurar agora"
            confirmIcon="gavel"
            onCancel={onCancelPartialTally}
            onConfirm={() => {
              void onConfirmPartialTally();
            }}
          />
        </View>
      )}

      {room.phase === 'vote_result' && (
        <View style={styles.sectionBlock}>
          <View
            style={[
              styles.dawnCard,
              room.voteReport?.eliminatedNickname
                ? styles.dawnCardEliminated
                : styles.dawnCardNeutral,
            ]}
          >
            <View style={styles.dawnTagsRow}>
              <ExpressiveTag
                label={
                  room.voteReport?.eliminatedNickname
                    ? 'Eliminado no Voto'
                    : 'Sem Consenso'
                }
                icon="gavel"
                tone={
                  room.voteReport?.eliminatedNickname ? 'error' : 'neutral'
                }
              />
              {room.voteReport?.eliminatedRole && (
                <ExpressiveTag
                  label={ROLE_LABELS[room.voteReport.eliminatedRole]}
                  icon={ROLE_ICONS[room.voteReport.eliminatedRole]}
                  tone={
                    room.voteReport.eliminatedRole === 'assassino'
                      ? 'error'
                      : 'neutral'
                  }
                />
              )}
            </View>

            <Text allowFontScaling style={styles.dawnTitle}>
              {room.voteReport?.eliminatedNickname
                ? `${room.voteReport.eliminatedNickname} foi eliminado!`
                : 'Ninguém foi eliminado hoje'}
            </Text>

            <Text allowFontScaling style={styles.sectionSubtitle}>
              {voteOutcomeSummary ??
                (room.voteReport?.eliminatedNickname
                  ? `A maioria simples votou pela eliminação de ${room.voteReport.eliminatedNickname}.`
                  : 'Não houve consenso na votação.')}
            </Text>
          </View>

          {room.voteReport && (
            <View style={styles.cardBox}>
              <Text allowFontScaling style={styles.sectionTitle}>
                Contagem de Votos (Sigilo Preservado)
              </Text>
              <View style={styles.tallyBarsList}>
                {Object.entries(room.voteReport.voteCounts).map(
                  ([playerId, count]) => {
                    const target = room.players.find((p) => p.id === playerId);
                    const maxCount = Math.max(
                      1,
                      room.voteReport?.skipCount ?? 0,
                      ...Object.values(room.voteReport?.voteCounts ?? {})
                    );
                    const pct = Math.round((count / maxCount) * 100);
                    return (
                      <View
                        key={playerId}
                        style={styles.tallyBarItem}
                        accessibilityRole="text"
                        accessibilityLabel={`${target?.nickname ?? 'Jogador'}: ${count} voto(s)`}
                      >
                        <View style={styles.tallyBarHeader}>
                          <Text allowFontScaling style={styles.tallyBarName}>
                            {target?.nickname ?? 'Jogador'}
                          </Text>
                          <Text allowFontScaling style={styles.tallyBarCount}>
                            {`${count} voto(s)`}
                          </Text>
                        </View>
                        <View style={styles.tallyTrack}>
                          <Animated.View
                            style={[
                              styles.tallyFill,
                              {
                                width: `${pct}%`,
                                transformOrigin: 'left',
                                transform: [{ scaleX: voteBarAnim }],
                              },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  }
                )}
                <View
                  style={styles.tallyBarItem}
                  accessibilityRole="text"
                  accessibilityLabel={`Abster-se / Pular Voto: ${room.voteReport.skipCount} voto(s)`}
                >
                  <View style={styles.tallyBarHeader}>
                    <Text allowFontScaling style={styles.tallyBarName}>
                      Abster-se / Pular Voto
                    </Text>
                    <Text allowFontScaling style={styles.tallyBarCount}>
                      {`${room.voteReport.skipCount} voto(s)`}
                    </Text>
                  </View>
                  <View style={styles.tallyTrack}>
                    <Animated.View
                      style={[
                        styles.tallyFillSkip,
                        {
                          width: `${Math.round(
                            (room.voteReport.skipCount /
                              Math.max(
                                1,
                                room.voteReport.skipCount,
                                ...Object.values(room.voteReport.voteCounts)
                              )) *
                              100
                          )}%`,
                          transformOrigin: 'left',
                          transform: [{ scaleX: voteBarAnim }],
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}

          {isCurrentPlayerHost ? (
            <ExpressiveButton
              label={
                pendingAction === 'next_night'
                  ? 'Iniciando noite...'
                  : `Iniciar Noite ${room.currentRound + 1}`
              }
              variant="primaryJumbo"
              icon="weather-night"
              loading={pendingAction === 'next_night'}
              disabled={pendingAction === 'next_night'}
              onPress={() => {
                void onStartNextNight();
              }}
            />
          ) : (
            <View style={styles.waitingCard}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <Text allowFontScaling style={styles.waitingText}>
                {`Aguardando ${moderatorLabel} iniciar a próxima noite.`}
              </Text>
            </View>
          )}
        </View>
      )}

      {room.phase === 'finished' && (
        <View style={styles.sectionBlock}>
          <Animated.View
            style={[
              styles.winnerBanner,
              room.winner === 'cidade'
                ? styles.winnerBannerCity
                : styles.winnerBannerAssassins,
              { transform: [{ scale: winnerScaleAnim }] },
            ]}
          >
            <MaterialCommunityIcons
              name={room.winner === 'cidade' ? 'trophy' : 'incognito'}
              size={activeTokens.semantic.icon.lg}
              color={
                room.winner === 'cidade'
                  ? activeTokens.semantic.color.onHighlight
                  : activeTokens.component.banner.error.text
              }
            />
            <View style={styles.winnerTextWrap}>
              <Text
                allowFontScaling
                maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
                style={[
                  styles.winnerTitle,
                  room.winner === 'cidade'
                    ? styles.winnerTitleCity
                    : styles.winnerTitleAssassins,
                ]}
              >
                {room.winner === 'cidade'
                  ? 'Vitória da Cidade!'
                  : 'Vitória dos Assassinos!'}
              </Text>
              <Text
                allowFontScaling
                style={[
                  styles.winnerSubtitle,
                  room.winner === 'cidade'
                    ? styles.winnerTitleCity
                    : styles.winnerTitleAssassins,
                ]}
              >
                {room.winner === 'cidade'
                  ? 'Todos os Assassinos infiltrados foram descobertos e eliminados!'
                  : 'Os Assassinos atingiram paridade numérica com os cidadãos inocentes!'}
              </Text>
            </View>
          </Animated.View>

          <View style={styles.cardBox}>
            <Text allowFontScaling style={styles.sectionTitle}>
              Papéis Revelados
            </Text>

            <View style={styles.rolesSummaryList}>
              {room.players.map((player) => {
                const roleKey: CidadeDormeRole = player.role ?? 'cidadao';
                const isAssassin = roleKey === 'assassino';
                return (
                  <View
                    key={player.id}
                    style={[
                      styles.roleSummaryRow,
                      isAssassin && styles.roleSummaryRowAssassin,
                    ]}
                  >
                    <View style={styles.roleSummaryLeft}>
                      <MaterialCommunityIcons
                        name={ROLE_ICONS[roleKey]}
                        size={activeTokens.semantic.icon.md}
                        color={
                          isAssassin
                            ? activeTokens.semantic.color.error
                            : activeTokens.semantic.color.success
                        }
                      />
                      <View style={styles.roleSummaryTextWrap}>
                        <Text allowFontScaling style={styles.playerName}>
                          {player.nickname}
                        </Text>
                        <Text allowFontScaling style={styles.playerStatusText}>
                          {player.isAlive ? 'Sobreviveu' : 'Eliminado'}
                        </Text>
                      </View>
                    </View>
                    <ExpressiveTag
                      label={player.role ? ROLE_LABELS[player.role] : 'Cidadão'}
                      tone={isAssassin ? 'error' : 'action'}
                    />
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.actionsBlock}>
            {isCurrentPlayerHost ? (
              <ExpressiveButton
                label={
                  pendingAction === 'restart'
                    ? 'Preparando revanche...'
                    : 'Jogar Novamente (Revanche)'
                }
                variant="primaryJumbo"
                icon="refresh"
                loading={pendingAction === 'restart'}
                disabled={pendingAction === 'restart'}
                onPress={() => {
                  void onRestartMatch();
                }}
              />
            ) : (
              <View style={styles.waitingCard}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={activeTokens.semantic.icon.md}
                  color={activeTokens.component.banner.info.text}
                />
                <Text allowFontScaling style={styles.waitingText}>
                  {`Aguardando ${moderatorLabel} iniciar uma revanche ou toque em Voltar aos Jogos abaixo.`}
                </Text>
              </View>
            )}

            <ExpressiveButton
              label="Voltar aos Jogos"
              variant="outlined"
              icon="view-grid-outline"
              onPress={onExitArena}
            />
          </View>
        </View>
      )}
      {feedback}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation } = activeTokens.semantic;
  const { card, banner } = activeTokens.component;
  return StyleSheet.create({
    container: {
      gap: space.md,
    },
    sectionBlock: {
      gap: space.md,
    },
    spectatorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      backgroundColor: banner.error.bg,
      borderWidth: border.thin,
      borderColor: banner.error.border,
    },
    spectatorText: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.error.text,
    },
    timerRow: {
      alignItems: 'center',
    },
    dawnCard: {
      backgroundColor: card.bg,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      gap: space.md,
      elevation: elevation.card,
    },
    dawnCardEliminated: {
      borderColor: banner.error.border,
    },
    dawnCardSaved: {
      borderColor: banner.success.border,
    },
    dawnCardNeutral: {
      borderColor: card.border,
    },
    dawnTagsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    dawnTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
    },
    dawnCaptionRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: space.sm,
    },
    dawnDescription: {
      flex: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    debateBox: {
      backgroundColor: color.surfaceVariant,
      borderRadius: radius.lg,
      padding: space.md,
      gap: space.xs,
    },
    cardBox: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.md,
      elevation: elevation.card,
    },
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    sectionSubtitle: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
    },
    optionsList: {
      gap: space.sm,
    },
    tallyBarsList: {
      gap: space.md,
    },
    tallyBarItem: {
      gap: space.xs,
    },
    tallyBarHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    tallyBarName: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurface,
    },
    tallyBarCount: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurfaceMuted,
    },
    tallyTrack: {
      height: space.sm,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      overflow: 'hidden',
    },
    tallyFill: {
      height: space.sm,
      borderRadius: radius.full,
      backgroundColor: color.action,
    },
    tallyFillSkip: {
      height: space.sm,
      borderRadius: radius.full,
      backgroundColor: color.outline,
    },
    winnerBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.md,
      borderWidth: border.focus,
      elevation: elevation.card,
    },
    winnerBannerCity: {
      backgroundColor: color.highlight,
      borderColor: card.borderLeader,
      borderRadius: radius.xl,
    },
    winnerBannerAssassins: {
      backgroundColor: banner.error.bg,
      borderColor: banner.error.border,
      borderRadius: radius.sm,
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
    },
    winnerTitleCity: {
      color: color.onHighlight,
    },
    winnerTitleAssassins: {
      color: banner.error.text,
    },
    winnerSubtitle: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
    },
    rolesSummaryList: {
      gap: space.sm,
    },
    roleSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      minHeight: space['2xl'],
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: card.border,
      backgroundColor: color.surface,
      gap: space.sm,
    },
    roleSummaryRowAssassin: {
      borderColor: banner.error.border,
      backgroundColor: banner.error.bg,
      borderRadius: radius.sm,
    },
    roleSummaryLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    roleSummaryTextWrap: {
      flex: 1,
    },
    playerName: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onSurface,
    },
    playerStatusText: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
    },
    actionsBlock: {
      gap: space.sm,
    },
    waitingCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      borderColor: banner.info.border,
      backgroundColor: banner.info.bg,
    },
    waitingText: {
      flex: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: banner.info.text,
    },
    missingVotersHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    missingVotersWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.xs,
    },
  });
};
