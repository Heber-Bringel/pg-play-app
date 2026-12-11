import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  AdedonhaConfig,
  AdedonhaPack,
  AdedonhaRoom,
  AdedonhaRoundDuration,
  AdedonhaTotalRounds,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { LetterKey } from '@/view/components/letterKey';
import { useTheme, type AppTokens } from '@/view/theme';

const FULL_ALPHABET_LETTERS: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const HARD_LETTERS_SET = new Set(['K', 'W', 'Y']);

const DURATION_OPTIONS: AdedonhaRoundDuration[] = [45, 60, 90, 120];
const ROUNDS_OPTIONS: AdedonhaTotalRounds[] = [3, 5, 7, 10];
const ADEDONHA_PACK_OPTIONS: AdedonhaPack[] = [
  'Bíblico',
  'Adedonha Clássica',
  'Entretenimento & Cultura',
];

type LobbyPlayerRowProps = {
  isHighlighted: boolean;
  reduceMotion: boolean;
  style: object;
  highlightStyle: object;
  children: React.ReactNode;
};

const LobbyPlayerRow = ({
  isHighlighted,
  reduceMotion,
  style,
  highlightStyle,
  children,
}: LobbyPlayerRowProps) => {
  const activeTokens = useTheme();
  const { motion, space } = activeTokens.semantic;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateX = useRef(
    new Animated.Value(reduceMotion ? 0 : -space.sm)
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateX.setValue(0);
      return undefined;
    }

    opacity.setValue(0);
    translateX.setValue(-space.sm);
    const anim = Animated.parallel([
      Animated.spring(opacity, {
        toValue: 1,
        damping: motion.spring.effects.damping,
        stiffness: motion.spring.effects.stiffness,
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [
    motion.spring.effects.damping,
    motion.spring.effects.stiffness,
    motion.spring.spatial.damping,
    motion.spring.spatial.stiffness,
    opacity,
    reduceMotion,
    space.sm,
    translateX,
  ]);

  return (
    <Animated.View
      style={[
        style,
        isHighlighted && highlightStyle,
        { opacity, transform: [{ translateX }] },
      ]}
    >
      {children}
    </Animated.View>
  );
};

export type AdedonhaLobbySectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: AdedonhaRoom;
  currentPlayerId: string | null;
  isCurrentPlayerHost: boolean;
  isRealtimeEnabled?: boolean;
  moderatorLabel?: string;
  isSettingsOpen?: boolean;
  pinCopied?: boolean;
  pendingAction?: string | null;
  reduceMotion?: boolean;
  lastJoinedPlayerName?: string | null;
  recentlyJoinedPlayerIds?: string[];
  columnError?: string | null;
  suggestedColumns: string[];
  selectedPacks?: AdedonhaPack[];
  availableLetters?: string[];
  onSpinRoulette: (preferredLetter?: string) => Promise<void>;
  onAddColumn: (columnName: string) => Promise<boolean>;
  onRemoveColumn: (columnName: string) => Promise<void>;
  onTogglePack?: (pack: AdedonhaPack) => Promise<void>;
  onRemovePlayer?: (playerId: string) => Promise<void>;
  onUpdateConfig: (
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ) => Promise<void>;
  onCopyPin?: () => void;
  onCloseSettings?: () => void;
  onClearError?: () => void;
};

export const AdedonhaLobbySection = ({
  room,
  currentPlayerId,
  isCurrentPlayerHost,
  isRealtimeEnabled = false,
  moderatorLabel = 'o Moderador',
  isSettingsOpen = false,
  pinCopied = false,
  pendingAction = null,
  reduceMotion = false,
  lastJoinedPlayerName = null,
  recentlyJoinedPlayerIds = [],
  columnError = null,
  suggestedColumns,
  selectedPacks,
  availableLetters,
  onSpinRoulette,
  onAddColumn,
  onRemoveColumn,
  onTogglePack,
  onRemovePlayer,
  onUpdateConfig,
  onCopyPin,
  onCloseSettings,
  feedback,
  onClearError,
}: AdedonhaLobbySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const [showManualLetters, setShowManualLetters] = useState<boolean>(false);
  const [newColumnInput, setNewColumnInput] = useState<string>('');

  const unusedSuggestions = suggestedColumns.filter(
    (s) => !room.config.columns.includes(s)
  );
  const manualLetters = useMemo(() => {
    const base = FULL_ALPHABET_LETTERS.filter(
      (letter) => !(room.config.excludeHardLetters && HARD_LETTERS_SET.has(letter))
    );
    if (!availableLetters || availableLetters.length === 0) {
      return base;
    }
    const merged = new Set([...base, ...availableLetters]);
    return FULL_ALPHABET_LETTERS.filter((letter) => merged.has(letter));
  }, [availableLetters, room.config.excludeHardLetters]);
  const isSpinning = pendingAction === 'spin';
  const isMutatingColumns = pendingAction === 'columns';
  const isUpdatingConfig = pendingAction === 'config';
  const activePacks: AdedonhaPack[] =
    selectedPacks && selectedPacks.length > 0
      ? selectedPacks
      : room.config.selectedPacks && room.config.selectedPacks.length > 0
        ? room.config.selectedPacks
        : ['Bíblico'];

  const onAddCustomColumn = async () => {
    const added = await onAddColumn(newColumnInput);
    if (added) {
      setNewColumnInput('');
    }
  };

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
                {`Atual: ${room.config.columns.length} coluna(s) · ${room.config.roundDurationSeconds}s · ${room.config.totalRounds} rodadas`}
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
              Pacotes Temáticos
            </Text>
            <View style={styles.chipsWrap}>
              {ADEDONHA_PACK_OPTIONS.map((pack) => {
                const isSelected = activePacks.includes(pack);
                return (
                  <ExpressiveChip
                    key={pack}
                    label={pack}
                    icon={isSelected ? 'check' : undefined}
                    accessibilityLabel={`Pacote ${pack}`}
                    selected={isSelected}
                    disabled={!isCurrentPlayerHost || isUpdatingConfig || !onTogglePack}
                    onPress={() => {
                      if (onTogglePack) {
                        void onTogglePack(pack);
                      }
                    }}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.paramGroup}>
            <Text allowFontScaling style={styles.paramLabel}>
              Tempo por rodada
            </Text>
            <View style={styles.chipsWrap}>
              {DURATION_OPTIONS.map((sec) => {
                const isSelected = room.config.roundDurationSeconds === sec;
                return (
                  <ExpressiveChip
                    key={sec}
                    label={`${sec}s`}
                    icon={isSelected ? 'check' : undefined}
                    accessibilityLabel={`Tempo de ${sec} segundos`}
                    selected={isSelected}
                    disabled={!isCurrentPlayerHost}
                    onPress={() => {
                      void onUpdateConfig({ roundDurationSeconds: sec });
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
              {ROUNDS_OPTIONS.map((total) => {
                const isSelected = room.config.totalRounds === total;
                return (
                  <ExpressiveChip
                    key={total}
                    label={`${total} rodadas`}
                    icon={isSelected ? 'check' : undefined}
                    accessibilityLabel={`${total} rodadas`}
                    selected={isSelected}
                    disabled={!isCurrentPlayerHost}
                    onPress={() => {
                      void onUpdateConfig({ totalRounds: total });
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
              Colunas da Partida
            </Text>
            <ExpressiveTag
              label={`${room.config.columns.length} / 15`}
              tone="action"
            />
          </View>

          {isCurrentPlayerHost && (
            <>
              <ExpressiveTextField
                label="Nova Coluna"
                value={newColumnInput}
                placeholder="Ex.: Milagre ou Parábola"
                helperText="Mínimo de 2 caracteres"
                errorText={columnError ?? undefined}
                icon="view-column-outline"
                maxLength={40}
                onChangeText={(text) => {
                  setNewColumnInput(text);
                  if (columnError) onClearError?.();
                }}
                onSubmitEditing={() => {
                  void onAddCustomColumn();
                }}
              />
              <ExpressiveButton
                label="Adicionar Coluna"
                variant="tonal"
                icon="plus-circle-outline"
                disabled={isMutatingColumns}
                onPress={() => {
                  void onAddCustomColumn();
                }}
              />

              {unusedSuggestions.length > 0 && (
                <View style={styles.chipsWrap}>
                  {unusedSuggestions.map((suggestion) => (
                    <ExpressiveChip
                      key={suggestion}
                      label={suggestion}
                      icon="plus"
                      tone="action"
                      disabled={isMutatingColumns}
                      accessibilityLabel={`Sugestão: ${suggestion}`}
                      onPress={() => {
                        void onAddColumn(suggestion);
                      }}
                    />
                  ))}
                </View>
              )}
            </>
          )}

          <View style={styles.columnList}>
            {room.config.columns.map((col, idx) => (
              <View key={col} style={styles.columnItem}>
                <View style={styles.columnInfo}>
                  <View style={styles.columnAvatar}>
                    <Text allowFontScaling style={styles.columnAvatarText}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling
                    numberOfLines={1}
                    style={styles.columnName}
                  >
                    {col}
                  </Text>
                </View>
                {isCurrentPlayerHost && room.config.columns.length > 1 && (
                  <ExpressiveButton
                    variant="icon"
                    tone="danger"
                    icon="trash-can-outline"
                    disabled={isMutatingColumns}
                    accessibilityLabel={`Remover coluna ${col}`}
                    onPress={() => {
                      void onRemoveColumn(col);
                    }}
                  />
                )}
              </View>
            ))}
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
      {lastJoinedPlayerName && (
        <View
          testID="adedonha-lobby-join-toast"
          style={styles.joinToastBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <MaterialCommunityIcons
            name="account-plus-outline"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.success.text}
          />
          <Text allowFontScaling style={styles.joinToastText}>
            {`${lastJoinedPlayerName} entrou na sala`}
          </Text>
        </View>
      )}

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
              tone={room.players.length >= 2 ? 'success' : 'neutral'}
            />
          </View>
        </View>

        <View style={styles.playerList}>
          {room.players.map((player, index) => {
            const isMe = player.id === currentPlayerId;
            const isRecentlyJoined = recentlyJoinedPlayerIds.includes(player.id);
            const isJoining = isRecentlyJoined && player.isConnected !== true;
            const presenceLabel = isJoining
              ? 'Entrando...'
              : player.isConnected === false
                ? 'Offline'
                : 'Online';
            const presenceIcon = isJoining
              ? 'account-clock-outline'
              : player.isConnected === false
                ? 'wifi-off'
                : 'wifi';
            const presenceTone = isJoining
              ? 'highlight'
              : player.isConnected === false
                ? 'error'
                : 'success';

            return (
              <LobbyPlayerRow
                key={player.id}
                isHighlighted={isRecentlyJoined}
                reduceMotion={reduceMotion}
                style={styles.playerRow}
                highlightStyle={styles.playerRowHighlighted}
              >
                <View style={styles.playerMain}>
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

                  <View style={styles.playerBadges}>
                    <ExpressiveTag
                      align="center"
                      label={presenceLabel}
                      icon={presenceIcon}
                      tone={presenceTone}
                      accessibilityLabel={
                        isJoining
                          ? `${player.nickname}: entrando na sala`
                          : player.isConnected === false
                            ? `${player.nickname}: desconectado`
                            : `${player.nickname}: conectado`
                      }
                    />
                    {player.isHost ? (
                      <ExpressiveTag
                        align="center"
                        label="Moderador"
                        icon="crown"
                        tone="action"
                      />
                    ) : null}
                  </View>
                </View>

                {!player.isHost && isCurrentPlayerHost && onRemovePlayer ? (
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
              </LobbyPlayerRow>
            );
          })}
        </View>
      </View>

      {isCurrentPlayerHost ? (
        <View style={styles.footerBlock}>
          <Text allowFontScaling style={styles.configSummaryHint}>
            {`${room.config.columns.length} coluna(s) bíblica(s) · ${room.config.roundDurationSeconds}s por rodada · ${room.config.totalRounds} rodadas`}
          </Text>

          <ExpressiveButton
            label={
              showManualLetters
                ? 'Ocultar Escolha Manual'
                : 'Escolher Letra Manualmente'
            }
            variant="outlined"
            icon="alphabetical"
            onPress={() => setShowManualLetters((prev) => !prev)}
          />

          {showManualLetters && (
            <View style={styles.cardBox}>
              <Text allowFontScaling style={styles.paramLabel}>
                Toque na letra inicial da rodada
              </Text>
              <View style={styles.letterGrid}>
                {manualLetters.map((letter) => {
                  const isUsed = room.usedLetters.includes(letter);
                  return (
                    <LetterKey
                      key={letter}
                      letter={letter}
                      status={isUsed ? 'miss' : 'available'}
                      onPress={(chosen) => {
                        if (!isSpinning) {
                          void onSpinRoulette(chosen);
                        }
                      }}
                    />
                  );
                })}
              </View>
            </View>
          )}

          <ExpressiveButton
            label={isSpinning ? 'Girando roleta...' : 'Girar Roleta Expressiva'}
            variant="primaryJumbo"
            icon="rotate-3d-variant"
            loading={isSpinning}
            disabled={isSpinning}
            onPress={() => {
              void onSpinRoulette();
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
            {`Aguardando ${moderatorLabel} girar a Roleta Expressiva para iniciar a rodada.`}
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
    letterGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    playerList: {
      gap: space.sm,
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
      paddingVertical: space.sm,
      minHeight: space['2xl'],
    },
    playerMain: {
      flex: 1,
      gap: space.xs,
    },
    playerRowHighlighted: {
      backgroundColor: color.actionContainer,
      borderColor: color.action,
    },
    joinToastBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: banner.radius,
      borderWidth: border.thin,
      borderColor: banner.success.border,
      backgroundColor: banner.success.bg,
    },
    joinToastText: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: banner.success.text,
    },
    playerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    playerBadges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      flexWrap: 'wrap',
      paddingLeft: space.xl + space.sm,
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
    columnList: {
      gap: space.sm,
    },
    columnItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: color.surface,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: radius.md,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
      minHeight: space['2xl'],
      gap: space.sm,
    },
    columnInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      flex: 1,
    },
    columnAvatar: {
      width: space.xl,
      height: space.xl,
      borderRadius: radius.full,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    columnAvatarText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: color.onActionContainer,
    },
    columnName: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
  });
};
