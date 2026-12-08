import React, { useMemo, useState } from 'react';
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
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { useTheme, type AppTokens } from '@/view/theme';

const DURATION_OPTIONS: DesenhoTurnDuration[] = [60, 90, 120];
const ROUNDS_OPTIONS: number[] = [1, 2, 3, 4, 5];

type LobbyTab = 'play' | 'config';

export type DesenhoLobbySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: DesenhoRoom;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  availableCategories: DesenhoCategory[];
  categoryWarning: string | null;
  isStartingMatch?: boolean;
  onStartMatch: () => Promise<void>;
  onToggleCategory: (category: DesenhoCategory) => Promise<void>;
  onSelectDuration: (seconds: DesenhoTurnDuration) => Promise<void>;
  onSelectRounds: (rounds: number) => Promise<void>;
};

export const DesenhoLobbySection = ({
  room,
  currentPlayerId,
  isCurrentPlayerHost,
  availableCategories,
  categoryWarning,
  isStartingMatch = false,
  onStartMatch,
  onToggleCategory,
  onSelectDuration,
  onSelectRounds,
  feedback,
}: DesenhoLobbySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const [activeTab, setActiveTab] = useState<LobbyTab>('play');

  const canStart = room.players.length >= 2 && room.players.length <= 16;

  return (
    <View style={styles.container}>
      <StatusBannerCard
        title={`Sala ${room.code} · Sala de Espera`}
        description={
          isCurrentPlayerHost
            ? 'Você é o Moderador. Compartilhe o PIN acima, ajuste os pacotes desenháveis e inicie a partida.'
            : 'Conectado à sala! Aguarde o Moderador configurar os pacotes e iniciar a partida.'
        }
        badgeLabel={`${room.players.length} jogador(es)`}
        tone="info"
        icon="palette"
      />

      <View style={styles.tabsRow}>
        <ExpressiveChip
          label="Jogar & Sala"
          icon="play-circle-outline"
          role="tab"
          accessibilityLabel="Aba Jogar e Sala"
          selected={activeTab === 'play'}
          flexGrow
          onPress={() => setActiveTab('play')}
        />
        <ExpressiveChip
          label={`Pacotes (${room.config.categories.length})`}
          icon="tune-variant"
          role="tab"
          accessibilityLabel="Aba Configurar Pacotes e Regras"
          selected={activeTab === 'config'}
          flexGrow
          onPress={() => setActiveTab('config')}
        />
      </View>

      {activeTab === 'play' ? (
        <View style={styles.tabContent}>
          <View style={styles.cardBox}>
            <Text allowFontScaling style={styles.sectionTitle}>
              Participantes na Sala
            </Text>
            <View style={styles.chipsWrap}>
              {room.players.map((player) => {
                const isMe = player.id === currentPlayerId;
                return (
                  <ExpressiveTag
                    key={player.id}
                    label={`${player.nickname}${isMe ? ' (Você)' : ''}`}
                    icon={player.isHost ? 'crown' : 'account'}
                    tone={player.isHost ? 'action' : 'neutral'}
                  />
                );
              })}
            </View>
          </View>

          {isCurrentPlayerHost ? (
            <View style={styles.cardBox}>
              <Text allowFontScaling style={styles.sectionTitle}>
                Iniciar Partida
              </Text>
              <Text allowFontScaling style={styles.sectionSubtitle}>
                {`Partida com ${room.config.categories.length} pacote(s) · ${room.config.turnDurationSeconds}s por turno · ${room.config.totalRounds} rodada(s).`}
              </Text>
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
                Aguardando o Moderador iniciar a partida de Desenho Relâmpago.
              </Text>
            </View>
          )}
          {feedback}
        </View>
      ) : (
        <View style={styles.tabContent}>
          {!isCurrentPlayerHost && (
            <View
              style={styles.guestNoticeBanner}
              accessibilityRole="text"
              accessibilityLabel="Somente o moderador altera as configurações da sala."
            >
              <MaterialCommunityIcons
                name="information-outline"
                size={activeTokens.semantic.icon.md}
                color={activeTokens.component.banner.info.text}
              />
              <View style={styles.guestNoticeContent}>
                <Text allowFontScaling style={styles.guestNoticeTitle}>
                  Somente o moderador altera as configurações da sala.
                </Text>
                <Text allowFontScaling style={styles.guestNoticeSummary}>
                  {`Configuração atual: ${room.config.categories.length} pacote(s) · ${room.config.turnDurationSeconds}s por turno · ${room.config.totalRounds} rodada(s)`}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.cardBox}>
            <Text allowFontScaling style={styles.sectionTitle}>
              Regras da Partida
            </Text>

            <Text allowFontScaling style={styles.sectionSubtitle}>
              Tempo por turno
            </Text>
            <View style={styles.chipsWrap}>
              {DURATION_OPTIONS.map((seconds) => (
                <ExpressiveChip
                  key={seconds}
                  label={`${seconds}s`}
                  accessibilityLabel={`${seconds} segundos por turno`}
                  selected={room.config.turnDurationSeconds === seconds}
                  disabled={!isCurrentPlayerHost}
                  onPress={() => {
                    void onSelectDuration(seconds);
                  }}
                />
              ))}
            </View>

            <Text allowFontScaling style={styles.sectionSubtitle}>
              Quantidade de rodadas (todos desenham por rodada)
            </Text>
            <View style={styles.chipsWrap}>
              {ROUNDS_OPTIONS.map((rounds) => (
                <ExpressiveChip
                  key={rounds}
                  label={`${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'}`}
                  accessibilityLabel={`${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'}`}
                  selected={room.config.totalRounds === rounds}
                  disabled={!isCurrentPlayerHost}
                  onPress={() => {
                    void onSelectRounds(rounds);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.cardBox}>
            <Text allowFontScaling style={styles.sectionTitle}>
              {`Pacotes Desenháveis (${room.config.categories.length})`}
            </Text>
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
              <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                <MaterialCommunityIcons
                  name="alert-circle"
                  size={activeTokens.semantic.icon.md}
                  color={activeTokens.component.banner.error.text}
                />
                <Text allowFontScaling style={styles.errorBannerText}>
                  {categoryWarning}
                </Text>
              </View>
            )}
          </View>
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
      gap: space.lg,
    },
    tabsRow: {
      flexDirection: 'row',
      gap: space.sm,
    },
    tabContent: {
      gap: space.lg,
    },
    cardBox: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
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
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    waitingCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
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
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: banner.error.border,
      backgroundColor: banner.error.bg,
    },
    errorBannerText: {
      flexShrink: 1,
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: banner.error.text,
    },
  });
};
