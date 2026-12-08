import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { GameCard } from '@/view/components/gameCard';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import { useTheme, type AppTokens } from '@/view/theme';

type EntryMode = 'create' | 'join';
type EntryAction = 'primary' | 'demo';

export type MultiplayerEntrySectionProps = {
  gameTitle: string;
  gameDescription: string;
  playersTag: string;
  gameIcon: keyof typeof MaterialCommunityIcons.glyphMap;
  isRealtimeEnabled: boolean;
  loading?: boolean;
  isLoadingVisible?: boolean;
  isSlow?: boolean;
  error: string | null;
  nicknamePlaceholder?: string;
  nicknameHelperText?: string;
  pinPlaceholder?: string;
  demoButtonLabel?: string;
  onExitArena: () => void;
  onCreateRoom: (nickname: string) => Promise<boolean>;
  onJoinRoom: (code: string, nickname: string) => Promise<boolean>;
  onJoinDemoRoom?: () => Promise<boolean>;
  onCancelRequest?: () => void;
  onRetry?: () => void;
};

export const MultiplayerEntrySection = ({
  gameTitle,
  gameDescription,
  playersTag,
  gameIcon,
  isRealtimeEnabled,
  loading = false,
  isLoadingVisible,
  isSlow = false,
  error,
  nicknamePlaceholder = 'Ex.: Ana ou Lucas',
  nicknameHelperText = 'Mínimo de 2 letras para aparecer no placar',
  pinPlaceholder = 'Ex.: A1B2C3',
  demoButtonLabel = 'Jogar Partida de Exemplo',
  onExitArena,
  onCreateRoom,
  onJoinRoom,
  onJoinDemoRoom,
  onCancelRequest,
  onRetry,
}: MultiplayerEntrySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const [entryMode, setEntryMode] = useState<EntryMode>('create');
  const [nicknameInput, setNicknameInput] = useState<string>('');
  const [roomCodeInput, setRoomCodeInput] = useState<string>('');
  const showConnectingLabel = isLoadingVisible ?? loading;
  // O aviso de espera/erro aparece logo abaixo do botão que foi tocado.
  const [lastAction, setLastAction] = useState<EntryAction>('primary');
  const waitBanner = (
    <ServerWaitBanner
      isSlow={isSlow}
      error={error}
      onCancel={onCancelRequest}
      onRetry={onRetry}
    />
  );

  return (
    <View style={styles.container}>
      <ArenaTopBar
        exitLabel="Voltar"
        onExit={onExitArena}
        rightSlot={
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
        }
      />

      <GameCard
        title={gameTitle}
        description={gameDescription}
        playersTag={playersTag}
        icon={gameIcon}
      />

      <View style={styles.entryCard}>
        <Text allowFontScaling style={styles.sectionTitle}>
          Identificação na Sala
        </Text>

        <ExpressiveTextField
          label="Seu Apelido"
          value={nicknameInput}
          placeholder={nicknamePlaceholder}
          helperText={nicknameHelperText}
          icon="account-outline"
          maxLength={20}
          onChangeText={setNicknameInput}
        />

        <View style={styles.segmentedRow}>
          <ExpressiveChip
            label="Criar Sala"
            icon="plus-box-outline"
            role="tab"
            accessibilityLabel="Modo Criar Sala"
            selected={entryMode === 'create'}
            flexGrow
            singleLine
            onPress={() => setEntryMode('create')}
          />
          <ExpressiveChip
            label="Entrar com PIN"
            icon="login"
            role="tab"
            accessibilityLabel="Modo Entrar com Código PIN"
            selected={entryMode === 'join'}
            flexGrow
            singleLine
            onPress={() => setEntryMode('join')}
          />
        </View>

        {entryMode === 'create' ? (
          <ExpressiveButton
            label={showConnectingLabel ? 'Conectando...' : 'Criar Sala (Moderador)'}
            variant="primaryJumbo"
            icon="crown-outline"
            loading={showConnectingLabel}
            disabled={loading}
            onPress={() => {
              setLastAction('primary');
              void onCreateRoom(nicknameInput);
            }}
          />
        ) : (
          <View style={styles.joinFields}>
            <ExpressiveTextField
              label="Código PIN da Sala"
              value={roomCodeInput}
              placeholder={pinPlaceholder}
              helperText="Peça o código exibido na tela do Moderador"
              icon="pound"
              maxLength={6}
              onChangeText={setRoomCodeInput}
            />
            <ExpressiveButton
              label={showConnectingLabel ? 'Entrando...' : 'Entrar na Sala'}
              variant="primaryJumbo"
              icon="account-arrow-right"
              loading={showConnectingLabel}
              disabled={loading}
              onPress={() => {
                setLastAction('primary');
                void onJoinRoom(roomCodeInput, nicknameInput);
              }}
            />
          </View>
        )}

        {lastAction === 'primary' || !onJoinDemoRoom ? waitBanner : null}
      </View>

      {!isRealtimeEnabled && onJoinDemoRoom && (
        <View style={styles.demoFooter}>
          <Text allowFontScaling style={styles.demoHint}>
            Quer experimentar uma partida rápida?
          </Text>
          <ExpressiveButton
            label={demoButtonLabel}
            variant="outlined"
            icon="play-circle-outline"
            onPress={() => {
              setLastAction('demo');
              void onJoinDemoRoom();
            }}
          />
          {lastAction === 'demo' ? waitBanner : null}
        </View>
      )}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, border, elevation } =
    activeTokens.semantic;
  const { card } = activeTokens.component;
  return StyleSheet.create({
    container: {
      gap: space.lg,
    },
    entryCard: {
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
    segmentedRow: {
      flexDirection: 'row',
      gap: space.sm,
    },
    joinFields: {
      gap: space.md,
    },
    demoFooter: {
      gap: space.sm,
      paddingTop: space.xs,
    },
    demoHint: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      lineHeight: font.body.lineHeight,
      fontWeight: font.body.weight,
      color: color.onSurfaceMuted,
    },
  });
};
