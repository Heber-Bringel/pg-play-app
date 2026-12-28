import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  ErrorFieldTarget,
  ErrorVisualKind,
} from '@/model/entities/errorFeedback';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { ExpressiveChip } from '@/view/components/expressiveChip';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ExpressiveTextField } from '@/view/components/expressiveTextField';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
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
  errorVisualKind?: ErrorVisualKind | null;
  errorFieldTarget?: ErrorFieldTarget | null;
  nicknamePlaceholder?: string;
  nicknameHelperText?: string;
  pinPlaceholder?: string;
  initialNickname?: string;
  initialRoomCode?: string;
  demoButtonLabel?: string;
  onExitArena: () => void;
  onCreateRoom: (nickname: string) => Promise<boolean>;
  onJoinRoom: (code: string, nickname: string) => Promise<boolean>;
  onJoinDemoRoom?: () => Promise<boolean>;
  onClearError?: () => void;
  /** Cancela a criação/entrada em andamento quando a espera fica lenta. */
  onCancelRequest?: () => void;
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
  errorVisualKind = null,
  errorFieldTarget = null,
  nicknamePlaceholder = 'Ex.: Ana ou Lucas',
  nicknameHelperText = 'Mínimo de 2 letras para aparecer no placar',
  pinPlaceholder = 'Ex.: A1B2C3',
  initialNickname = '',
  initialRoomCode = '',
  demoButtonLabel = 'Jogar Partida de Exemplo',
  onExitArena,
  onCreateRoom,
  onJoinRoom,
  onJoinDemoRoom,
  onClearError,
  onCancelRequest,
}: MultiplayerEntrySectionProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const [entryMode, setEntryMode] = useState<EntryMode>(
    initialRoomCode ? 'join' : 'create'
  );
  const [nicknameInput, setNicknameInput] = useState<string>(initialNickname);
  const [roomCodeInput, setRoomCodeInput] = useState<string>(initialRoomCode);
  const hasEditedNicknameRef = useRef<boolean>(false);
  const hasEditedPinRef = useRef<boolean>(false);
  const hasEditedModeRef = useRef<boolean>(false);
  const showConnectingLabel = isLoadingVisible ?? loading;
  const maxScale = activeTokens.semantic.typography.maxScale;
  // O aviso de espera/erro aparece logo abaixo do botão que foi tocado.
  const [lastAction, setLastAction] = useState<EntryAction>('primary');

  useEffect(() => {
    if (initialNickname && !hasEditedNicknameRef.current) {
      setNicknameInput(initialNickname);
    }
  }, [initialNickname]);

  useEffect(() => {
    if (initialRoomCode && !hasEditedPinRef.current) {
      setRoomCodeInput(initialRoomCode);
    }
    if (initialRoomCode && !hasEditedModeRef.current) {
      setEntryMode('join');
    }
  }, [initialRoomCode]);

  const nicknameError =
    error && errorFieldTarget === 'nickname' ? error : undefined;
  const pinError = error && errorFieldTarget === 'pin' ? error : undefined;

  const handleChangeNickname = (text: string) => {
    hasEditedNicknameRef.current = true;
    setNicknameInput(text);
    if (error) onClearError?.();
  };

  const handleChangePin = (text: string) => {
    hasEditedPinRef.current = true;
    setRoomCodeInput(text);
    if (error) onClearError?.();
  };

  const handleSelectMode = (mode: EntryMode) => {
    hasEditedModeRef.current = true;
    setEntryMode(mode);
    if (error) onClearError?.();
  };

  // PIN inexistente (NOT_FOUND) também permite tentar de novo: a sala pode ainda estar subindo (#191).
  const isRetryablePinError =
    errorFieldTarget === 'pin' && entryMode === 'join';
  const canRetryEntry = Boolean(
    error &&
      errorFieldTarget !== 'nickname' &&
      (isRetryablePinError ||
        (errorFieldTarget !== 'pin' &&
          (errorVisualKind === 'conflict' ||
            errorVisualKind === 'connection')))
  );

  const handleRetryLastAction = () => {
    if (lastAction === 'demo' && onJoinDemoRoom) {
      void onJoinDemoRoom();
      return;
    }
    if (entryMode === 'create') {
      void onCreateRoom(nicknameInput);
      return;
    }
    void onJoinRoom(roomCodeInput, nicknameInput);
  };

  const slowMessage =
    lastAction === 'demo'
      ? 'Estamos preparando a partida de exemplo. Se demorar, você pode cancelar e tentar de novo.'
      : entryMode === 'create'
        ? 'Estamos criando sua sala. Se demorar, você pode cancelar e tentar de novo.'
        : 'Estamos conectando você à sala. Se demorar, você pode cancelar e tentar de novo.';
  const cancelSlowRequest = loading ? onCancelRequest : undefined;

  const waitBanner = isSlow ? (
    <ServerWaitBanner
      isSlow
      slowMessage={cancelSlowRequest ? slowMessage : undefined}
      error={null}
      onCancel={cancelSlowRequest}
    />
  ) : error ? (
    <FeedbackBanner
      testID="multiplayer-entry-error-banner"
      message={error}
      kind={errorVisualKind ?? 'generic'}
      onDismiss={onClearError}
      primaryActionLabel={
        canRetryEntry && !loading ? 'Tentar novamente' : undefined
      }
      primaryActionIcon={canRetryEntry && !loading ? 'refresh' : undefined}
      onPrimaryAction={
        canRetryEntry && !loading ? handleRetryLastAction : undefined
      }
      secondaryActionLabel={
        errorVisualKind === 'connection' && onJoinDemoRoom
          ? 'Continuar offline'
          : undefined
      }
      secondaryActionIcon={
        errorVisualKind === 'connection' && onJoinDemoRoom
          ? 'play-circle-outline'
          : undefined
      }
      onSecondaryAction={
        errorVisualKind === 'connection' && onJoinDemoRoom
          ? () => {
              void onJoinDemoRoom();
            }
          : undefined
      }
    />
  ) : null;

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
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          accessibilityRole="header"
          style={styles.sectionTitle}
        >
          Identificação na Sala
        </Text>

        <ExpressiveTextField
          label="Seu Apelido"
          value={nicknameInput}
          placeholder={nicknamePlaceholder}
          helperText={nicknameHelperText}
          errorText={nicknameError}
          icon="account-outline"
          maxLength={20}
          onChangeText={handleChangeNickname}
          onSubmitEditing={
            entryMode === 'create'
              ? () => {
                  void onCreateRoom(nicknameInput);
                }
              : undefined
          }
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
            onPress={() => handleSelectMode('create')}
          />
          <ExpressiveChip
            label="Entrar com PIN"
            icon="login"
            role="tab"
            accessibilityLabel="Modo Entrar com Código PIN"
            selected={entryMode === 'join'}
            flexGrow
            singleLine
            onPress={() => handleSelectMode('join')}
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
              errorText={pinError}
              icon="pound"
              maxLength={6}
              onChangeText={handleChangePin}
              onSubmitEditing={() => {
                setLastAction('primary');
                void onJoinRoom(roomCodeInput, nicknameInput);
              }}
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
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            style={styles.demoHint}
          >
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
  const { color, font, space, border, elevation } = activeTokens.semantic;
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
