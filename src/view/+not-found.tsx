import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { useTheme, type AppTokens } from '@/view/theme';
import { useNotFoundViewModel } from '@/viewmodel/useNotFoundViewModel';

export const NotFoundScreen = () => {
  const [state, actions] = useNotFoundViewModel();
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  return (
    <View style={styles.screen}>
      <PlayfulBackground />
      <View style={styles.center}>
        <ErrorStateCard
          testID="not-found-error-card"
          title={state.title}
          description={state.description}
          kind="validation"
          icon="compass-off-outline"
          retryLabel="Voltar ao Início"
          onRetry={actions.handleGoHome}
        />
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, layout, space } = activeTokens.semantic;
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: color.surface,
    },
    center: {
      flex: 1,
      width: '100%',
      maxWidth: layout.maxContentWidth,
      alignSelf: 'center',
      justifyContent: 'center',
      padding: space.md,
    },
  });
};

export default NotFoundScreen;
