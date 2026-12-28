import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  CidadeDormeAssassinCount,
  CidadeDormeConfig,
  CidadeDormeDayDebateDuration,
  CidadeDormeNightTurnDuration,
  CidadeDormeRoom,
  CidadeDormeVoiceProfile,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens } from '@/view/theme';

const VOICE_OPTIONS: Array<{
  value: CidadeDormeVoiceProfile;
  label: string;
  accessibilityLabel: string;
  icon: 'account-tie-voice' | 'account-voice';
}> = [
  {
    value: 'masculina',
    label: 'Masculina',
    accessibilityLabel: 'Selecionar Voz Masculina (Líder)',
    icon: 'account-tie-voice',
  },
  {
    value: 'feminina',
    label: 'Feminina',
    accessibilityLabel: 'Selecionar Voz Feminina (Líder)',
    icon: 'account-voice',
  },
];

const ASSASSIN_OPTIONS: CidadeDormeAssassinCount[] = [1, 2, 3];
const DEBATE_DURATION_OPTIONS: CidadeDormeDayDebateDuration[] = [60, 120, 180];
const NIGHT_TURN_OPTIONS: CidadeDormeNightTurnDuration[] = [30, 45, 60];

export type CidadeDormeLobbySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: CidadeDormeRoom;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  isRealtimeEnabled?: boolean;
  moderatorLabel?: string;
  isSettingsOpen?: boolean;
  pinCopied?: boolean;
  pendingAction?: string | null;
  onStartMatch: () => Promise<void>;
  onRemovePlayer: (playerId: string) => Promise<void>;
  onUpdateConfig: (partialConfig: Partial<CidadeDormeConfig>) => Promise<void>;
  onCopyPin?: () => void;
  onCloseSettings?: () => void;
};

export const CidadeDormeLobbySection = ({
  room,
  currentPlayerId,
  isCurrentPlayerHost,
  isRealtimeEnabled = false,
  moderatorLabel = 'o Moderador',
  isSettingsOpen = false,
  pinCopied = false,
  pendingAction = null,
  onStartMatch,
  onRemovePlayer,
  onUpdateConfig,
  onCopyPin,
  onCloseSettings,
  feedback,
}: CidadeDormeLobbySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const canStart = room.players.length >= 5 && room.players.length <= 16;
  const isStarting = pendingAction === 'start_match';
  // Snapshot HTTP inicial ainda não traz sockets: evita marcar todos como
  // desconectados antes da primeira atualização do WebSocket.
  const hasPresenceData = room.players.some((p) => p.isConnected === true);
  const citizensCount = Math.max(
    0,
    room.players.length - room.config.assassinCount - 2
  );

  if (isSettingsOpen) {
    return (
      <View style={styles.container}>
        <View style={styles.cardBox}>
          <Text allowFontScaling style={styles.sectionTitle}>
            Regras da Partida
          </Text>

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
                  {`Atual: ${room.config.assassinCount} Assassino(s) · Debate ${room.config.dayDebateSeconds}s · Noite ${room.config.nightTurnSeconds}s`}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Assassinos infiltrados
            </Text>
            <View style={styles.chipsWrap}>
              {ASSASSIN_OPTIONS.map((count) => (
                <ExpressiveChip
                  key={count}
                  label={`${count} Assassino(s)`}
                  accessibilityLabel={`${count} Assassinos`}
                  selected={room.config.assassinCount === count}
                  disabled={!isCurrentPlayerHost}
                  onPress={() => {
                    void onUpdateConfig({ assassinCount: count });
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Tempo de Debate do Dia
            </Text>
            <View style={styles.chipsWrap}>
              {DEBATE_DURATION_OPTIONS.map((sec) => (
                <ExpressiveChip
                  key={sec}
                  label={`${sec}s`}
                  accessibilityLabel={`Debate de ${sec} segundos`}
                  selected={room.config.dayDebateSeconds === sec}
                  disabled={!isCurrentPlayerHost}
                  onPress={() => {
                    void onUpdateConfig({ dayDebateSeconds: sec });
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Tempo por Turno da Noite
            </Text>
            <View style={styles.chipsWrap}>
              {NIGHT_TURN_OPTIONS.map((sec) => (
                <ExpressiveChip
                  key={sec}
                  label={`${sec}s`}
                  accessibilityLabel={`Turno noturno de ${sec} segundos`}
                  selected={room.config.nightTurnSeconds === sec}
                  disabled={!isCurrentPlayerHost}
                  onPress={() => {
                    void onUpdateConfig({ nightTurnSeconds: sec });
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Revelar papel ao eliminar
            </Text>
            <View style={styles.chipsWrap}>
              <ExpressiveChip
                label="Ativado"
                icon="eye-outline"
                selected={room.config.revealRoleOnDeath}
                disabled={!isCurrentPlayerHost}
                onPress={() => {
                  void onUpdateConfig({ revealRoleOnDeath: true });
                }}
              />
              <ExpressiveChip
                label="Oculto (Modo Difícil)"
                icon="eye-off-outline"
                selected={!room.config.revealRoleOnDeath}
                disabled={!isCurrentPlayerHost}
                onPress={() => {
                  void onUpdateConfig({ revealRoleOnDeath: false });
                }}
              />
            </View>
          </View>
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
        <Text allowFontScaling style={styles.sectionTitle}>
          Voz do Narrador
        </Text>
        <View style={styles.voiceRow}>
          {VOICE_OPTIONS.map((option) => (
            <ExpressiveChip
              key={option.value}
              label={option.label}
              icon={option.icon}
              accessibilityLabel={option.accessibilityLabel}
              selected={room.config.narratorVoice === option.value}
              disabled={!isCurrentPlayerHost}
              flexGrow
              onPress={() => {
                void onUpdateConfig({ narratorVoice: option.value });
              }}
            />
          ))}
        </View>
      </View>

      <View style={styles.cardBox}>
        <View style={styles.playersHeader}>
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
                    maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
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
                  ) : isCurrentPlayerHost ? (
                    <ExpressiveButton
                      variant="icon"
                      tone="danger"
                      icon="trash-can-outline"
                      disabled={pendingAction === 'remove_player'}
                      accessibilityLabel={`Remover participante ${player.nickname}`}
                      onPress={() => {
                        void onRemovePlayer(player.id);
                      }}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {!canStart && (
          <Text allowFontScaling style={styles.minPlayersHint}>
            Compartilhe o PIN acima para reunir pelo menos 5 jogadores.
          </Text>
        )}
      </View>

      {isCurrentPlayerHost ? (
        <View style={styles.footerBlock}>
          <Text allowFontScaling style={styles.rolesSummaryHint}>
            {`${room.config.assassinCount} Assassino(s) · 1 Anjo · 1 Detetive · ${citizensCount} Cidadão(s)`}
          </Text>
          <ExpressiveButton
            label={
              isStarting
                ? 'Distribuindo papéis...'
                : 'Distribuir Papéis e Iniciar'
            }
            variant="primaryJumbo"
            icon="cards-playing-outline"
            loading={isStarting}
            disabled={!canStart || isStarting}
            onPress={() => {
              void onStartMatch();
            }}
          />
        </View>
      ) : (
        <View style={styles.waitingCard}>
          <MaterialCommunityIcons
            name="clock-outline"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.info.text}
          />
          <Text allowFontScaling style={styles.waitingText}>
            {`Aguardando ${moderatorLabel} distribuir os papéis secretos da partida.`}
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
    sectionTitle: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      lineHeight: font.subtitle.lineHeight,
      fontWeight: font.subtitle.weight,
      color: color.onSurface,
    },
    voiceRow: {
      flexDirection: 'row',
      gap: space.sm,
    },
    playersHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    headerTagsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: space.xs,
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
    minPlayersHint: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      lineHeight: font.caption.lineHeight,
      fontWeight: font.caption.weight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    footerBlock: {
      gap: space.sm,
      paddingTop: space.xs,
    },
    rolesSummaryHint: {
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
