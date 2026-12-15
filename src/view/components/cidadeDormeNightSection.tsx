import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  CidadeDormePlayer,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTimer } from '@/view/components/expressiveTimer';
import { SelectableOptionItem } from '@/view/components/selectableOptionItem';
import { useTheme, type AppTokens } from '@/view/theme';

export type CidadeDormeNightSectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: CidadeDormeRoom;
  currentPlayer: CidadeDormePlayer | null;
  selectedNightTargetId: string | null;
  hasSubmittedNightAction?: boolean;
  confirmedNightActionLabel?: string | null;
  isNightCardRevealed?: boolean;
  secondsRemaining: number;
  reduceMotion?: boolean;
  pendingAction?: string | null;
  onToggleNightCardVisibility?: () => void;
  onHideNightCard?: () => void;
  onSelectNightTarget: (targetPlayerId: string) => void;
  onConfirmAssassinTarget: () => Promise<void>;
  onConfirmAngelProtection: () => Promise<void>;
  onConfirmDetectiveInvestigation: () => Promise<void>;
};

export const CidadeDormeNightSection = ({
  room,
  currentPlayer,
  selectedNightTargetId,
  hasSubmittedNightAction = false,
  confirmedNightActionLabel = null,
  isNightCardRevealed = false,
  secondsRemaining,
  reduceMotion = false,
  pendingAction = null,
  onToggleNightCardVisibility,
  onHideNightCard,
  onSelectNightTarget,
  onConfirmAssassinTarget,
  onConfirmAngelProtection,
  onConfirmDetectiveInvestigation,
  feedback,
}: CidadeDormeNightSectionProps) => {
  const activeTokens = useTheme('dark');
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const narratorFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      narratorFadeAnim.setValue(1);
      return;
    }
    narratorFadeAnim.setValue(0.6);
    Animated.timing(narratorFadeAnim, {
      toValue: 1,
      duration: activeTokens.semantic.motion.duration.short,
      useNativeDriver: true,
    }).start();
  }, [
    activeTokens.semantic.motion.duration.short,
    narratorFadeAnim,
    reduceMotion,
    room.narratorCaption,
  ]);

  const alivePlayers = room.players.filter((p) => p.isAlive);
  const isAlive = Boolean(currentPlayer?.isAlive);
  const isSpectator = Boolean(
    currentPlayer?.isSpectator ||
      (currentPlayer && !currentPlayer.isAlive && currentPlayer.role === null)
  );
  const myRole = currentPlayer?.role ?? null;
  const isSubmitting = pendingAction === 'night_action';

  const isMyActiveTurn =
    isAlive &&
    ((room.phase === 'night_assassin' && myRole === 'assassino') ||
      (room.phase === 'night_angel' && myRole === 'anjo') ||
      (room.phase === 'night_detective' && myRole === 'detetive'));

  const hasVerdictThisRound = Boolean(
    room.phase === 'night_detective' &&
      room.detectiveVerdict &&
      room.detectiveVerdict.roundNumber === room.currentRound &&
      myRole === 'detetive' &&
      isAlive
  );

  const allyAssassinSet = new Set(room.allyAssassinIds ?? []);
  const eligibleTargets = alivePlayers.filter((player) => {
    if (room.phase === 'night_assassin') {
      if (currentPlayer && player.id === currentPlayer.id) return false;
      if (player.role === 'assassino') return false;
      if (allyAssassinSet.has(player.id)) return false;
      return true;
    }
    if (room.phase === 'night_detective') {
      if (currentPlayer && player.id === currentPlayer.id) return false;
      return true;
    }
    return true;
  });

  const selectedTarget = eligibleTargets.find(
    (p) => p.id === selectedNightTargetId
  );

  const confirmActionLabel = isSubmitting
    ? 'Registrando...'
    : room.phase === 'night_assassin'
      ? selectedTarget
        ? `Confirmar Alvo: ${selectedTarget.nickname}`
        : 'Confirmar Alvo'
      : room.phase === 'night_angel'
        ? selectedTarget
          ? `Proteger ${selectedTarget.nickname}`
          : 'Proteger Jogador'
        : selectedTarget
          ? `Investigar ${selectedTarget.nickname}`
          : 'Investigar Suspeito';

  const confirmActionIcon =
    room.phase === 'night_assassin'
      ? 'target'
      : room.phase === 'night_angel'
        ? 'shield-check'
        : 'magnify';

  const handleConfirmNightAction = async () => {
    if (room.phase === 'night_assassin') {
      await onConfirmAssassinTarget();
      return;
    }
    if (room.phase === 'night_angel') {
      await onConfirmAngelProtection();
      return;
    }
    await onConfirmDetectiveInvestigation();
  };

  const showTopNarrator = !(
    isAlive &&
    isNightCardRevealed &&
    hasVerdictThisRound &&
    room.detectiveVerdict
  );

  return (
    <View style={styles.container}>
      {showTopNarrator && (
        <Animated.View
          style={[styles.narratorBanner, { opacity: narratorFadeAnim }]}
          accessibilityRole="text"
          accessibilityLabel={`Legenda do Narrador: ${room.narratorCaption}`}
        >
          <MaterialCommunityIcons
            name="volume-high"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.info.text}
          />
          <Text allowFontScaling style={styles.narratorText}>
            {room.narratorCaption}
          </Text>
        </Animated.View>
      )}

      {!isAlive && (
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

      {!isAlive || !isNightCardRevealed ? (
        <View style={styles.stageContainer}>
          <View style={styles.sleepingCard}>
            <ExpressiveTimer
              secondsRemaining={secondsRemaining}
              reduceMotion={reduceMotion}
              themeMode="dark"
            />
            <View style={styles.sleepBadge}>
              <MaterialCommunityIcons
                name="weather-night"
                size={activeTokens.semantic.icon.lg}
                color={activeTokens.semantic.color.action}
              />
            </View>
            <Text allowFontScaling style={styles.sleepingTitle}>
              A cidade dorme...
            </Text>
            <Text allowFontScaling style={styles.sleepingSubtitle}>
              Mantenha os olhos fechados. Toque em Consultar Meu Turno apenas quando o Narrador chamar o seu papel.
            </Text>
          </View>

          {isAlive && (
            <ExpressiveButton
              label="Consultar Meu Turno"
              variant="tonalJumbo"
              icon="eye-outline"
              themeMode="dark"
              onPress={() => {
                onToggleNightCardVisibility?.();
              }}
            />
          )}
        </View>
      ) : hasVerdictThisRound && room.detectiveVerdict ? (
        <View style={styles.stageContainer}>
          <ExpressiveTimer
            secondsRemaining={secondsRemaining}
            reduceMotion={reduceMotion}
            themeMode="dark"
          />

          <View
            style={[
              styles.verdictCard,
              room.detectiveVerdict.isAssassin
                ? styles.verdictCardAssassin
                : styles.verdictCardInnocent,
            ]}
            accessibilityRole="alert"
            accessibilityLabel={
              room.detectiveVerdict.isAssassin
                ? `Suspeito Confirmado: ${room.detectiveVerdict.targetNickname} é Assassino`
                : `Cidadão Inocente: ${room.detectiveVerdict.targetNickname} não é Assassino`
            }
          >
            <ExpressiveTag
              label={
                room.detectiveVerdict.isAssassin
                  ? 'Suspeito Confirmado'
                  : 'Cidadão Inocente'
              }
              icon={
                room.detectiveVerdict.isAssassin
                  ? 'alert-circle'
                  : 'check-circle'
              }
              tone={room.detectiveVerdict.isAssassin ? 'error' : 'success'}
              themeMode="dark"
            />
            <Text
              allowFontScaling
              style={[
                styles.verdictTitle,
                room.detectiveVerdict.isAssassin
                  ? styles.verdictTitleAssassin
                  : styles.verdictTitleInnocent,
              ]}
            >
              {room.detectiveVerdict.isAssassin
                ? `${room.detectiveVerdict.targetNickname} é Assassino!`
                : `${room.detectiveVerdict.targetNickname} é Inocente`}
            </Text>
            <Text
              allowFontScaling
              style={[
                styles.verdictBody,
                room.detectiveVerdict.isAssassin
                  ? styles.verdictTitleAssassin
                  : styles.verdictTitleInnocent,
              ]}
            >
              {room.detectiveVerdict.isAssassin
                ? 'Guarde este segredo até o debate do dia para convencer a cidade.'
                : 'Este jogador pertence à Cidade. Guarde seu segredo até o debate.'}
            </Text>
            <View style={styles.verdictWaitRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={activeTokens.semantic.icon.sm}
                color={
                  room.detectiveVerdict.isAssassin
                    ? activeTokens.component.banner.error.text
                    : activeTokens.component.banner.success.text
                }
              />
              <Text
                allowFontScaling
                style={[
                  styles.verdictWaitText,
                  room.detectiveVerdict.isAssassin
                    ? styles.verdictTitleAssassin
                    : styles.verdictTitleInnocent,
                ]}
              >
                Ocultando automaticamente — aguarde o amanhecer.
              </Text>
            </View>
          </View>

          <ExpressiveButton
            label="Ocultar Agora"
            variant="outlined"
            icon="eye-off-outline"
            themeMode="dark"
            onPress={() => {
              (onHideNightCard ?? onToggleNightCardVisibility)?.();
            }}
          />
        </View>
      ) : isMyActiveTurn && hasSubmittedNightAction ? (
        <View style={styles.stageContainer}>
          <ExpressiveTimer
            secondsRemaining={secondsRemaining}
            reduceMotion={reduceMotion}
            themeMode="dark"
          />

          <View
            testID="cidade-dorme-night-confirmation-card"
            style={[styles.verdictCard, styles.verdictCardInnocent]}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            accessibilityLabel={
              confirmedNightActionLabel ??
              'Escolha registrada — aguarde o fim do turno.'
            }
          >
            <ExpressiveTag
              label={
                room.phase === 'night_angel'
                  ? 'Proteção Registrada'
                  : 'Ação Registrada'
              }
              icon="check-circle"
              tone="success"
              themeMode="dark"
            />
            <Text
              allowFontScaling
              style={[styles.verdictTitle, styles.verdictTitleInnocent]}
            >
              {confirmedNightActionLabel ??
                'Escolha registrada — aguarde o fim do turno.'}
            </Text>
            <View style={styles.verdictWaitRow}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={activeTokens.semantic.icon.sm}
                color={activeTokens.component.banner.success.text}
              />
              <Text
                allowFontScaling
                style={[styles.verdictWaitText, styles.verdictTitleInnocent]}
              >
                Ocultando automaticamente — feche os olhos e aguarde o fim do turno.
              </Text>
            </View>
          </View>

          <ExpressiveButton
            label="Ocultar Agora"
            variant="outlined"
            icon="eye-off-outline"
            themeMode="dark"
            onPress={() => {
              (onHideNightCard ?? onToggleNightCardVisibility)?.();
            }}
          />
        </View>
      ) : isMyActiveTurn ? (
        <View style={styles.stageContainer}>
          <View style={styles.nightCard}>
            <ExpressiveTimer
              secondsRemaining={secondsRemaining}
              reduceMotion={reduceMotion}
              themeMode="dark"
            />
            <Text allowFontScaling style={styles.sectionTitle}>
              {room.phase === 'night_assassin'
                ? 'Escolha 1 vítima:'
                : room.phase === 'night_angel'
                  ? 'Escolha quem proteger:'
                  : 'Escolha 1 suspeito:'}
            </Text>

            {hasSubmittedNightAction && (
              <View
                style={styles.submittedBanner}
                accessibilityRole="text"
                accessibilityLabel="Escolha registrada — aguarde o fim do turno."
              >
                <MaterialCommunityIcons
                  name="check-circle"
                  size={activeTokens.semantic.icon.md}
                  color={activeTokens.component.banner.info.text}
                />
                <Text allowFontScaling style={styles.submittedBannerText}>
                  Escolha registrada — aguarde o fim do turno.
                </Text>
              </View>
            )}

            <View style={styles.optionsList}>
              {eligibleTargets.map((player, index) => (
                <SelectableOptionItem
                  key={player.id}
                  index={index + 1}
                  label={player.nickname}
                  themeMode="dark"
                  reduceMotion={reduceMotion}
                  selected={selectedNightTargetId === player.id}
                  onPress={() => onSelectNightTarget(player.id)}
                />
              ))}
            </View>
          </View>

          <ExpressiveButton
            label={confirmActionLabel}
            variant="primaryJumbo"
            icon={confirmActionIcon}
            loading={isSubmitting}
            disabled={!selectedNightTargetId || isSubmitting}
            themeMode="dark"
            onPress={() => {
              void handleConfirmNightAction();
            }}
          />

          <ExpressiveButton
            label="Ocultar tela"
            variant="text"
            icon="eye-off-outline"
            themeMode="dark"
            onPress={() => {
              (onHideNightCard ?? onToggleNightCardVisibility)?.();
            }}
          />
        </View>
      ) : (
        <View style={styles.stageContainer}>
          <View style={styles.sleepingCard}>
            <ExpressiveTimer
              secondsRemaining={secondsRemaining}
              reduceMotion={reduceMotion}
              themeMode="dark"
            />
            <View style={styles.sleepBadge}>
              <MaterialCommunityIcons
                name="eye-off-outline"
                size={activeTokens.semantic.icon.lg}
                color={activeTokens.semantic.color.onSurface}
              />
            </View>
            <Text allowFontScaling style={styles.sleepingTitle}>
              Não é seu turno de ação
            </Text>
            <Text allowFontScaling style={styles.sleepingSubtitle}>
              Mantenha os olhos fechados e oculte a tela para preservar o sigilo na mesa.
            </Text>
          </View>

          <ExpressiveButton
            label="Ocultar Tela Noturna"
            variant="outlined"
            icon="eye-off-outline"
            themeMode="dark"
            onPress={() => {
              (onHideNightCard ?? onToggleNightCardVisibility)?.();
            }}
          />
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
    stageContainer: {
      gap: space.md,
    },
    narratorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      backgroundColor: banner.info.bg,
      borderWidth: border.thin,
      borderColor: banner.info.border,
    },
    narratorText: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.info.text,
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
    nightCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      gap: space.sm,
      elevation: elevation.card,
    },
    sectionTitle: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    optionsList: {
      gap: space.sm,
    },
    verdictCard: {
      minHeight: space['3xl'] * 4,
      alignItems: 'center',
      justifyContent: 'center',
      padding: card.padding,
      borderWidth: border.focus,
      gap: space.md,
      elevation: elevation.card,
    },
    verdictCardAssassin: {
      backgroundColor: banner.error.bg,
      borderColor: banner.error.border,
      borderRadius: radius.sm,
    },
    verdictCardInnocent: {
      backgroundColor: banner.success.bg,
      borderColor: banner.success.border,
      borderRadius: radius.md,
    },
    verdictTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      textAlign: 'center',
    },
    verdictTitleAssassin: {
      color: banner.error.text,
    },
    verdictTitleInnocent: {
      color: banner.success.text,
    },
    verdictBody: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      textAlign: 'center',
    },
    verdictWaitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    verdictWaitText: {
      flexShrink: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      textAlign: 'center',
    },
    submittedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: banner.radius,
      backgroundColor: banner.info.bg,
    },
    submittedBannerText: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: banner.info.text,
    },
    sleepingCard: {
      minHeight: space['3xl'] * 4,
      justifyContent: 'center',
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      alignItems: 'center',
      gap: space.md,
    },
    sleepBadge: {
      width: card.badgeSize,
      height: card.badgeSize,
      borderRadius: radius.lg,
      backgroundColor: color.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sleepingTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    sleepingSubtitle: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
  });
};
