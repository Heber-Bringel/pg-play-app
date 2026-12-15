import React from 'react';
import { View } from 'react-native';
import type { RoomConnectionStatus } from '@/model/entities/multiplayerSession';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';
import type { ThemeMode } from '@/view/theme';

export type RoomConnectionBannerProps = {
  connectionStatus: RoomConnectionStatus;
  roomClosedMessage: string | null;
  onReturnToEntry: () => void;
  onRetry?: () => void;
  themeMode?: ThemeMode;
  reduceMotion?: boolean;
};

const DEFAULT_ROOM_CLOSED_MESSAGE =
  'Esta sala foi encerrada. Volte para a tela de entrada para criar ou entrar em outra sala.';

/**
 * Exibe o estado da conexão WebSocket da sala multiplayer (#207):
 * - `closed`: sala encerrada no servidor com retorno à tela de entrada;
 * - `disconnected`: múltiplas falhas de reconexão com opção de tentar novamente;
 * - `reconnecting`: pílula compacta indicando reconexão em andamento.
 */
export const RoomConnectionBanner = ({
  connectionStatus,
  roomClosedMessage,
  onReturnToEntry,
  onRetry,
  themeMode,
  reduceMotion,
}: RoomConnectionBannerProps) => {
  if (connectionStatus === 'closed' || roomClosedMessage) {
    return (
      <FeedbackBanner
        testID="room-closed-banner"
        tone="error"
        kind="connection"
        icon="alert-circle"
        title="Sala encerrada"
        message={roomClosedMessage ?? DEFAULT_ROOM_CLOSED_MESSAGE}
        primaryActionLabel="Voltar para a entrada"
        primaryActionIcon="arrow-left"
        onPrimaryAction={onReturnToEntry}
        themeMode={themeMode}
        reduceMotion={reduceMotion}
      />
    );
  }

  if (connectionStatus === 'disconnected') {
    return (
      <FeedbackBanner
        testID="room-disconnected-banner"
        tone="warning"
        kind="connection"
        title="Sem conexão com a sala"
        message="Não conseguimos reconectar ainda. Verifique sua internet ou tente atualizar."
        primaryActionLabel={onRetry ? 'Tentar novamente' : undefined}
        primaryActionIcon="refresh"
        onPrimaryAction={onRetry}
        themeMode={themeMode}
        reduceMotion={reduceMotion}
      />
    );
  }

  if (connectionStatus === 'reconnecting') {
    return (
      <View testID="room-reconnecting-banner">
        <ServerWaitBanner
          isSlow
          slowMessage="Reconectando à sala..."
          error={null}
          variant="compact"
          themeMode={themeMode}
          reduceMotion={reduceMotion}
        />
      </View>
    );
  }

  return null;
};
