import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { StatusBannerCard } from '@/view/components/statusBannerCard';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ServerWaitBannerProps = {
  isSlow?: boolean;
  slowMessage?: string;
  error: string | null;
  onCancel?: () => void;
  onRetry?: () => void;
  themeMode?: ThemeMode;
};

/**
 * Feedback de espera do servidor (issue #185): compõe o `StatusBannerCard`
 * do Design System (tons `warning` e `error`) com a ação de Cancelar ou
 * Tentar novamente logo abaixo, para que o botão seja focável à parte.
 */
export const ServerWaitBanner = ({
  isSlow = false,
  slowMessage = 'O servidor está demorando mais que o normal...',
  error,
  onCancel,
  onRetry,
  themeMode,
}: ServerWaitBannerProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  if (!isSlow && !error) {
    return null;
  }

  if (isSlow) {
    return (
      <View style={styles.container}>
        <StatusBannerCard
          tone="warning"
          icon="clock-alert-outline"
          title="Aguardando o servidor"
          description={slowMessage}
          themeMode={themeMode}
        />
        {onCancel ? (
          <ExpressiveButton
            label="Cancelar"
            variant="outlined"
            size="compact"
            icon="close"
            themeMode={themeMode}
            onPress={onCancel}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBannerCard
        tone="error"
        icon="alert-circle-outline"
        title="Não deu certo"
        description={error ?? ''}
        themeMode={themeMode}
      />
      {onRetry ? (
        <ExpressiveButton
          label="Tentar novamente"
          variant="outlined"
          size="compact"
          icon="refresh"
          themeMode={themeMode}
          onPress={onRetry}
        />
      ) : null}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { space } = activeTokens.semantic;

  return StyleSheet.create({
    container: {
      gap: space.sm,
    },
  });
};
