import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  CidadeDormePlayer,
  CidadeDormeRole,
  CidadeDormeRoom,
} from '@/model/entities/multiplayerSession';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { useTheme, type AppTokens } from '@/view/theme';

const ROLE_ICONS: Record<
  CidadeDormeRole,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  assassino: 'incognito',
  anjo: 'shield-check',
  detetive: 'magnify',
  cidadao: 'home-account',
};

export type CidadeDormeRoleViewInfo = {
  role: CidadeDormeRole;
  title: string;
  alignmentLabel: string;
  description: string;
  icon: string;
};

export type CidadeDormeRoleSectionProps = {
  /** Aviso de espera/erro do servidor (#185), exibido junto às ações da fase. */
  feedback?: React.ReactNode;
  room: CidadeDormeRoom;
  currentPlayer: CidadeDormePlayer | null;
  roleInfo: CidadeDormeRoleViewInfo | null;
  isRoleVisible: boolean;
  reduceMotion?: boolean;
  pendingAction?: string | null;
  onToggleRoleVisibility: () => void;
  onConfirmRoleReady: () => Promise<void>;
};

export const CidadeDormeRoleSection = ({
  room,
  currentPlayer,
  roleInfo,
  isRoleVisible,
  reduceMotion = false,
  pendingAction = null,
  onToggleRoleVisibility,
  onConfirmRoleReady,
  feedback,
}: CidadeDormeRoleSectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const isSpectator = Boolean(
    currentPlayer?.isSpectator ||
      (currentPlayer && !currentPlayer.isAlive && currentPlayer.role === null)
  );
  const isPlayerAlreadyReady = Boolean(currentPlayer?.isReady);
  const isSubmittingReady = pendingAction === 'role_ready';
  const isAssassin = roleInfo?.role === 'assassino';
  const roleIcon = roleInfo ? ROLE_ICONS[roleInfo.role] : 'home-account';
  const activePlayers = room.players.filter((p) => !p.isSpectator);
  const readyCount = activePlayers.filter((p) => p.isReady).length;
  const remainingReady = Math.max(0, activePlayers.length - readyCount);

  const flipScaleAnim = useRef(new Animated.Value(1)).current;
  const narratorFadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      flipScaleAnim.setValue(1);
      return;
    }
    flipScaleAnim.setValue(0.88);
    Animated.spring(flipScaleAnim, {
      toValue: 1,
      damping: activeTokens.semantic.motion.spring.spatial.damping,
      stiffness: activeTokens.semantic.motion.spring.spatial.stiffness,
      useNativeDriver: true,
    }).start();
  }, [
    activeTokens.semantic.motion.spring.spatial.damping,
    activeTokens.semantic.motion.spring.spatial.stiffness,
    flipScaleAnim,
    isRoleVisible,
    reduceMotion,
  ]);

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

  return (
    <View style={styles.container}>
      {!isRoleVisible && (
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

      {isSpectator ? (
        <View style={styles.secretCard}>
          <View style={styles.lockBadge}>
            <MaterialCommunityIcons
              name="eye-outline"
              size={activeTokens.semantic.icon.lg}
              color={activeTokens.semantic.color.onActionContainer}
            />
          </View>
          <ExpressiveTag label="Modo Espectador" tone="neutral" />
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.secretTitle}
          >
            Partida em andamento
          </Text>
          <Text allowFontScaling style={styles.secretSubtitle}>
            Você entrou após o sorteio dos papéis. Acompanhe esta rodada em
            silêncio — você jogará normalmente na próxima partida!
          </Text>
          <View style={styles.readyNotice}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={activeTokens.semantic.icon.md}
              color={activeTokens.component.banner.success.text}
            />
            <Text allowFontScaling style={styles.readyNoticeText}>
              {`Aguardando ${remainingReady} jogador(es) confirmarem o papel (${readyCount}/${activePlayers.length}).`}
            </Text>
          </View>
        </View>
      ) : !isRoleVisible ? (
        <Animated.View
          style={[styles.secretCard, { transform: [{ scaleX: flipScaleAnim }] }]}
        >
          <View style={styles.lockBadge}>
            <MaterialCommunityIcons
              name="shield-lock-outline"
              size={activeTokens.semantic.icon.lg}
              color={activeTokens.semantic.color.onActionContainer}
            />
          </View>
          <ExpressiveTag label="Sigilo Individual" tone="neutral" />
          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.secretTitle}
          >
            {`Carta Secreta de ${currentPlayer?.nickname ?? 'Jogador'}`}
          </Text>
          <Text allowFontScaling style={styles.secretSubtitle}>
            Apenas você deve olhar para a tela agora. Proteja o celular antes de revelar.
          </Text>

          <ExpressiveButton
            label="Revelar Meu Papel"
            variant="primaryJumbo"
            icon="eye-outline"
            onPress={onToggleRoleVisibility}
          />
        </Animated.View>
      ) : (
        <Animated.View
          style={[
            styles.revealedCard,
            isAssassin ? styles.revealedCardAssassin : styles.revealedCardCity,
            { transform: [{ scaleX: flipScaleAnim }] },
          ]}
        >
          <ExpressiveTag
            label={roleInfo?.alignmentLabel ?? 'Cidade (Bem)'}
            icon={isAssassin ? 'alert-octagon' : 'shield-check'}
            tone={isAssassin ? 'error' : 'success'}
          />

          <View style={styles.roleBadge}>
            <MaterialCommunityIcons
              name={roleIcon}
              size={activeTokens.semantic.icon.lg}
              color={
                isAssassin
                  ? activeTokens.semantic.color.error
                  : activeTokens.semantic.color.action
              }
            />
          </View>

          <Text
            allowFontScaling
            maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
            style={styles.roleTitle}
          >
            {roleInfo?.title ?? 'Cidadão'}
          </Text>

          <Text allowFontScaling style={styles.roleDescription}>
            {roleInfo?.description ?? ''}
          </Text>

          <ExpressiveButton
            label={
              isSubmittingReady ? 'Confirmando...' : 'Esconder e Estou Pronto'
            }
            variant="successJumbo"
            icon="eye-off-outline"
            loading={isSubmittingReady}
            disabled={isSubmittingReady}
            onPress={() => {
              void onConfirmRoleReady();
            }}
          />
        </Animated.View>
      )}

      {!isSpectator && isPlayerAlreadyReady && (
        <View style={styles.readyNotice}>
          <MaterialCommunityIcons
            name="check-circle"
            size={activeTokens.semantic.icon.md}
            color={activeTokens.component.banner.success.text}
          />
          <Text allowFontScaling style={styles.readyNoticeText}>
            {`Papel ocultado e confirmado! Aguardando ${remainingReady} jogador(es) (${readyCount}/${activePlayers.length}).`}
          </Text>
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
    secretCard: {
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: card.padding,
      alignItems: 'center',
      gap: space.md,
      elevation: elevation.card,
    },
    lockBadge: {
      width: card.badgeSize,
      height: card.badgeSize,
      borderRadius: radius.lg,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secretTitle: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      lineHeight: font.title.lineHeight,
      fontWeight: font.title.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    secretSubtitle: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    revealedCard: {
      backgroundColor: card.bg,
      borderWidth: border.focus,
      padding: card.padding,
      alignItems: 'center',
      gap: space.md,
      elevation: elevation.card,
    },
    revealedCardCity: {
      borderColor: banner.success.border,
      borderRadius: radius.xl,
    },
    revealedCardAssassin: {
      borderColor: banner.error.border,
      borderRadius: radius.md,
    },
    roleBadge: {
      width: card.badgeSize,
      height: card.badgeSize,
      borderRadius: radius.lg,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roleTitle: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      lineHeight: font.display.lineHeight,
      fontWeight: font.display.weight,
      color: color.onSurface,
      textAlign: 'center',
    },
    roleDescription: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    readyNotice: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: banner.success.bg,
      borderColor: banner.success.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      padding: space.md,
      gap: space.sm,
    },
    readyNoticeText: {
      flex: 1,
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      lineHeight: font.tag.lineHeight,
      fontWeight: font.tag.weight,
      color: banner.success.text,
    },
  });
};
