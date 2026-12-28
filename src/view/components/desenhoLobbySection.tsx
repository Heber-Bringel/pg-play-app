import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { DesenhoCategory } from '@/model/entities/drawingChallenge';
import type {
  DesenhoRoom,
  DesenhoTurnDuration,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { useTheme, type AppTokens } from '@/view/theme';

const DURATION_OPTIONS: DesenhoTurnDuration[] = [60, 90, 120];
const ROUNDS_OPTIONS: number[] = [1, 2, 3, 4, 5];

export type DesenhoLobbySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: DesenhoRoom;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  isRealtimeEnabled?: boolean;
  moderatorLabel?: string;
  isSettingsOpen?: boolean;
  pinCopied?: boolean;
  availableCategories: DesenhoCategory[];
  categoryWarning: string | null;
  isStartingMatch?: boolean;
  onStartMatch: () => Promise<void>;
  onToggleCategory: (category: DesenhoCategory) => Promise<void>;
  onSelectDuration: (seconds: DesenhoTurnDuration) => Promise<void>;
  onSelectRounds: (rounds: number) => Promise<void>;
  onCopyPin?: () => void;
  onCloseSettings?: () => void;
};

export const DesenhoLobbySection = ({
  room,
  currentPlayerId,
  isCurrentPlayerHost,
  isRealtimeEnabled = false,
  moderatorLabel = 'o Moderador',
  isSettingsOpen = false,
  pinCopied = false,
  availableCategories,
  categoryWarning,
  isStartingMatch = false,
  onStartMatch,
  onToggleCategory,
  onSelectDuration,
  onSelectRounds,
  onCopyPin,
  onCloseSettings,
  feedback,
}: DesenhoLobbySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const canStart = room.players.length >= 2 && room.players.length <= 16;
  // Snapshot HTTP inicial ainda não traz sockets: evita marcar todos como
  // desconectados antes da primeira atualização do WebSocket.
  const hasPresenceData = room.players.some((p) => p.isConnected === true);
  const roundsLabel =
    room.config.totalRounds === 1 ? 'rodada' : 'rodadas';

  if (isSettingsOpen) {
    return (
      <View style={styles.container}>
        {!isCurrentPlayerHost && (
          <View
            style={styles.guestNoticeBanner}
            accessibilityRole="text"
            accessibilityLabel={`Somente ${moderatorLabel} altera as configurações da sala.`}
          >
            <MaterialCommunityIcons
              name="information-outline"
              size={activeTokens.semantic.icon.md}
              color={activeTokens.component.banner.info.text}
            />
            <View style={styles.guestNoticeContent}>
              <Text allowFontScaling style={styles.guestNoticeTitle}>
                {`Somente ${moderatorLabel} altera as configurações da sala.`}
              </Text>
              <Text allowFontScaling style={styles.guestNoticeSummary}>
                {`Atual: ${room.config.categories.length} pacote(s) · ${room.config.turnDurationSeconds}s · ${room.config.totalRounds} ${roundsLabel}`}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.cardBox}>
          <Text allowFontScaling style={styles.sectionTitle}>
            Regras da Partida
          </Text>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Tempo por turno
            </Text>
            <View style={styles.chipsWrap}>
              {DURATION_OPTIONS.map((seconds) => {
                const isSelected = room.config.turnDurationSeconds === seconds;
                return (
                  <ExpressiveChip
                    key={seconds}
                    label={`${seconds}s`}
                    icon={isSelected ? 'check' : undefined}
                    accessibilityLabel={`${seconds} segundos por turno`}
                    selected={isSelected}
                    disabled={!isCurrentPlayerHost}
                    onPress={() => {
                      void onSelectDuration(seconds);
                    }}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Quantidade de rodadas
            </Text>
            <View style={styles.chipsWrap}>
              {ROUNDS_OPTIONS.map((rounds) => {
                const isSelected = room.config.totalRounds === rounds;
                const unit = rounds === 1 ? 'rodada' : 'rodadas';
                return (
                  <ExpressiveChip
                    key={rounds}
                    label={`${rounds} ${unit}`}
                    icon={isSelected ? 'check' : undefined}
                    accessibilityLabel={`${rounds} ${unit}`}
                    selected={isSelected}
                    disabled={!isCurrentPlayerHost}
                    onPress={() => {
                      void onSelectRounds(rounds);
                    }}
                  />
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.cardBox}>
          <View style={styles.cardHeaderRow}>
            <Text allowFontScaling style={styles.sectionTitle}>
              Pacotes Desenháveis
            </Text>
            <ExpressiveTag
              label={`${room.config.categories.length} / ${availableCategories.length}`}
              tone="action"
            />
          </View>

          <Text allowFontScaling style={styles.sectionSubtitle}>
            Escolha os temas desta partida (mínimo de 1 pacote ativo).
          </Text>

          <View style={styles.chipsWrap}>
            {availableCategories.map((category) => {
              const isSelected = room.config.categories.includes(category);
              return (
                <ExpressiveChip
                  key={category}
                  label={category}
                  icon={isSelected ? 'check' : undefined}
                  selected={isSelected}
                  disabled={!isCurrentPlayerHost}
                  accessibilityLabel={`Pacote ${category}`}
                  onPress={() => {
                    void onToggleCategory(category);
                  }}
                />
              );
            })}
          </View>

          {categoryWarning && (
            <FeedbackBanner
              message={categoryWarning}
              tone="warning"
              kind="validation"
            />
          )}
        </View>

        {onCloseSettings && (
          <ExpressiveButton
            label="Voltar à Sala"
            variant="primaryJumbo"
            icon="check"
            onPress={onCloseSettings}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.pinHeroCard}>
        <View style={styles.pinLeft}>
          <Text allowFontScaling style={styles.pinCaption}>
            CÓDIGO DA SALA
          </Text>
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.pinCode}
          >
            {room.code}
          </Text>
        </View>
        <ExpressiveButton
          label={pinCopied ? 'Copiado!' : 'Copiar'}
          variant="outlined"
          icon={pinCopied ? 'check' : 'content-copy'}
          accessibilityLabel={`Copiar código da sala ${room.code}`}
          onPress={() => {
            onCopyPin?.();
          }}
        />
      </View>

      <View style={styles.cardBox}>
        <View style={styles.cardHeaderRow}>
          <Text allowFontScaling style={styles.sectionTitle}>
            Jogadores na Roda
          </Text>
          <View style={styles.headerTagsRow}>
            <ExpressiveTag
              label={isRealtimeEnabled ? 'Online' : 'Prática Local'}
              icon={isRealtimeEnabled ? 'cloud-check-outline' : 'lan'}
              tone="action"
              accessibilityLabel={
                isRealtimeEnabled
                  ? 'Modo Multiplayer Online'
                  : 'Modo Prática Local'
              }
            />
            <ExpressiveTag
              label={`${room.players.length} / 16`}
              tone={canStart ? 'success' : 'neutral'}
            />
          </View>
        </View>

        <View style={styles.playerList}>
          {room.players.map((player, index) => {
            const isMe = player.id === currentPlayerId;
            return (
              <View key={player.id} style={styles.playerRow}>
                <View style={styles.playerInfo}>
                  <View
                    style={[
                      styles.playerAvatar,
                      player.isHost && styles.playerAvatarHost,
                    ]}
                  >
                    <Text allowFontScaling style={styles.playerAvatarText}>
                      {index + 1}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling
                    maxFontSizeMultiplier={
                      activeTokens.semantic.typography.maxScale
                    }
                    numberOfLines={1}
                    style={styles.playerName}
                  >
                    {`${player.nickname}${isMe ? ' (Você)' : ''}`}
                  </Text>
                </View>

                <View style={styles.playerActions}>
                  {hasPresenceData && player.isConnected === false ? (
                    <ExpressiveTag
                      label="Desconectado"
                      icon="wifi-off"
                      tone="neutral"
                      accessibilityLabel={`${player.nickname} desconectado`}
                    />
                  ) : null}
                  {player.isHost ? (
                    <ExpressiveTag
                      label="Moderador"
                      icon="crown"
                      tone="action"
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {isCurrentPlayerHost ? (
        <View style={styles.footerBlock}>
          <Text allowFontScaling style={styles.configSummaryHint}>
            {`${room.config.categories.length} pacote(s) · ${room.config.turnDurationSeconds}s por turno · ${room.config.totalRounds} ${roundsLabel}`}
          </Text>

          {!canStart ? (
            <Text allowFontScaling style={styles.configSummaryHint}>
              {`Convide pelo menos mais 1 pessoa com o PIN ${room.code} para liberar o início da partida.`}
            </Text>
          ) : null}

          <ExpressiveButton
            label={isStartingMatch ? 'Iniciando...' : 'Começar Partida!'}
            variant="primaryJumbo"
            icon="play"
            loading={isStartingMatch}
            disabled={!canStart || isStartingMatch}
            onPress={() => {
              void onStartMatch();
            }}
          />
        </View>
      ) : (
        <View style={styles.waitingCard} accessibilityLiveRegion="polite">
          <MaterialCommunityIcons
            name="clock-outline"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.info.text}
          />
          <Text allowFontScaling style={styles.waitingText}>
            {`Aguardando ${moderatorLabel} iniciar a partida de Desenho Relâmpago.`}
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
    pinHeroCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.md,
      backgroundColor: banner.info.bg,
      borderColor: banner.info.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
    },
    pinLeft: {
      flex: 1,
      gap: space.xs,
    },
    pinCaption: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: banner.info.text,
    },
    pinCode: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      lineHeight: font.display.lineHeight,
      fontWeight: font.display.weight,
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
    headerTagsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.xs,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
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
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
    },
    paramGroup: {
      gap: space.sm,
    },
    paramLabel: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    playerList: {
      gap: space.sm,
    },
    playerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      flexWrap: 'wrap',
      gap: space.xs,
      flexShrink: 1,
    },
    playerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      backgroundColor: color.surface,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: card.border,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
      minHeight: space['2xl'],
    },
    playerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    playerAvatar: {
      width: space.xl,
      height: space.xl,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    playerAvatarHost: {
      backgroundColor: color.actionContainer,
    },
    playerAvatarText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onActionContainer,
    },
    playerName: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    footerBlock: {
      gap: space.sm,
      paddingTop: space.xs,
    },
    configSummaryHint: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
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
    guestNoticeBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      backgroundColor: banner.info.bg,
    },
    guestNoticeContent: {
      flex: 1,
      gap: space.xs,
    },
    guestNoticeTitle: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: banner.info.text,
    },
    guestNoticeSummary: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      color: banner.info.text,
    },
  });
};
