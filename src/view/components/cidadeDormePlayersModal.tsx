import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CidadeDormePlayer } from '@/model/entities/multiplayerSession';
import { getAvatarInitials } from '@/view/components/cidadeDormeCityPanel';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type CidadeDormePlayersModalProps = {
  visible: boolean;
  players: CidadeDormePlayer[];
  aliveCount: number;
  eliminatedCount: number;
  themeMode?: ThemeMode;
  onClose: () => void;
};

export const CidadeDormePlayersModal = ({
  visible,
  players,
  aliveCount,
  eliminatedCount,
  themeMode,
  onClose,
}: CidadeDormePlayersModalProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeModalContainer
        variant="dialog"
        themeMode={themeMode}
        testID="cidade-dorme-players-modal-safe-container"
        backdropDismiss={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar lista de jogadores na roda"
            onPress={onClose}
            style={styles.backdropDismiss}
          />
        }
      >
        <View
          testID="cidade-dorme-players-modal-dialog"
          style={styles.dialogCard}
        >
          <View style={styles.headerRow}>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={styles.title}
            >
              Jogadores na Roda
            </Text>
            <ExpressiveTag
              label={`${aliveCount} vivos · ${eliminatedCount} elim.`}
              tone="action"
              themeMode={themeMode}
            />
          </View>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {players.map((player) => {
              const isAlive = player.isAlive;
              const isSpectator = Boolean(player.isSpectator);
              const initials = getAvatarInitials(player.nickname);
              return (
                <View
                  key={player.id}
                  style={[
                    styles.playerRow,
                    !isAlive && styles.playerRowEliminated,
                  ]}
                  accessibilityRole="text"
                  accessibilityLabel={
                    isAlive
                      ? `${player.nickname}: Vivo`
                      : isSpectator
                        ? `${player.nickname}: Espectador`
                        : `${player.nickname}: Eliminado`
                  }
                >
                  <View style={styles.playerLeft}>
                    <View
                      style={[
                        styles.avatarCircle,
                        !isAlive && styles.avatarCircleEliminated,
                      ]}
                    >
                      <Text
                        allowFontScaling
                        style={[
                          styles.avatarInitial,
                          !isAlive && styles.avatarInitialEliminated,
                        ]}
                      >
                        {initials}
                      </Text>
                    </View>
                    <Text
                      allowFontScaling
                      numberOfLines={1}
                      style={[
                        styles.playerName,
                        !isAlive && styles.playerNameEliminated,
                      ]}
                    >
                      {player.nickname}
                    </Text>
                  </View>

                  <ExpressiveTag
                    label={
                      isAlive
                        ? 'Vivo'
                        : isSpectator
                          ? 'Espectador'
                          : 'Eliminado'
                    }
                    icon={
                      isAlive
                        ? 'check-circle'
                        : isSpectator
                          ? 'eye-outline'
                          : 'ghost-outline'
                    }
                    tone={isAlive ? 'success' : 'neutral'}
                    themeMode={themeMode}
                  />
                </View>
              );
            })}
          </ScrollView>

          <ExpressiveButton
            label="Fechar"
            variant="outlined"
            icon="close"
            themeMode={themeMode}
            onPress={onClose}
          />
        </View>
      </SafeModalContainer>
    </Modal>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border, elevation, layout } =
    activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    backdropDismiss: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    dialogCard: {
      width: '100%',
      maxWidth: layout.modalMaxWidth,
      maxHeight: '80%',
      backgroundColor: card.bg,
      borderRadius: card.radius,
      borderWidth: border.thin,
      borderColor: card.border,
      padding: card.padding,
      gap: space.md,
      elevation: elevation.floating,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    title: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
    },
    listScroll: {
      flexGrow: 0,
    },
    listContent: {
      gap: space.sm,
    },
    playerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      minHeight: space['2xl'],
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: card.border,
      backgroundColor: color.surface,
    },
    playerRowEliminated: {
      backgroundColor: color.disabledBg,
    },
    playerLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    avatarCircle: {
      width: space.xl,
      height: space.xl,
      borderRadius: radius.full,
      backgroundColor: color.actionContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarCircleEliminated: {
      backgroundColor: color.surfaceVariant,
    },
    avatarInitial: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onActionContainer,
    },
    avatarInitialEliminated: {
      color: color.disabledText,
    },
    playerName: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      fontWeight: font.label.weight,
      lineHeight: font.label.lineHeight,
      color: color.onSurface,
    },
    playerNameEliminated: {
      color: color.disabledText,
    },
  });
};
