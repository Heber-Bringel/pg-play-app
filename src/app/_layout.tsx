import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
import { ThemeProvider, useTheme, type AppTokens } from '@/view/theme';
import { useSoundPreferenceViewModel } from '@/viewmodel/useSoundPreferenceViewModel';
import { useThemePreferenceViewModel } from '@/viewmodel/useThemePreferenceViewModel';

export const unstable_settings = {
  anchor: 'index',
};

// Mantém o splash nativo na tela durante o carregamento do bundle e das fontes
// (spec 082, RF-02): sem isso o Expo o esconde no primeiro frame e aparece a
// tela branca antes do WelcomeSplashOverlay.
void SplashScreen.preventAutoHideAsync();

type LayoutShellProps = {
  preferenceError?: string | null;
  onDismissPreferenceError?: () => void;
  onRetryPreference?: () => void;
};

const LayoutShell = ({
  preferenceError,
  onDismissPreferenceError,
  onRetryPreference,
}: LayoutShellProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  return (
    <SafeAreaProvider>
      <StatusBar style={activeTokens.mode === 'dark' ? 'light' : 'dark'} />
      <Head>
        <title>PG PLAY</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&display=swap"
          rel="stylesheet"
        />
        <style type="text/css">{`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&display=swap');
          body, html, * {
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            font-synthesis: none;
          }
          :focus:not(:focus-visible) {
            outline: none;
          }
        `}</style>
      </Head>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {preferenceError ? (
          <View style={styles.globalBannerWrap}>
            <FeedbackBanner
              testID="root-preference-error-banner"
              message={preferenceError}
              kind="storage"
              onDismiss={onDismissPreferenceError}
              primaryActionLabel="Tentar novamente"
              onPrimaryAction={onRetryPreference}
            />
          </View>
        ) : null}
        {/* Transição padronizada (spec 040): a pilha não anima em nenhuma rota e
            cada tela entra com o "fade through" do M3 pelo FadeThroughView
            (abas, jogos e boas-vindas). */}
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'none',
            contentStyle: { backgroundColor: activeTokens.semantic.color.surface },
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const ErrorBoundaryContent = ({ retry }: ErrorBoundaryProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  return (
    <View style={styles.errorBoundaryScreen}>
      <View style={styles.errorBoundaryCardWrap}>
        <ErrorStateCard
          testID="root-error-boundary-card"
          title="Algo inesperado aconteceu"
          description="Tivemos um contratempo ao exibir esta tela. Toque abaixo para tentar abrir novamente."
          onRetry={() => {
            void retry();
          }}
        />
      </View>
    </View>
  );
};

export const ErrorBoundary = (props: ErrorBoundaryProps) => {
  return (
    <ThemeProvider>
      <ErrorBoundaryContent {...props} />
    </ThemeProvider>
  );
};

export const RootLayout = () => {
  const [fontsLoaded, fontsError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [themeState, themeActions] = useThemePreferenceViewModel();
  const [soundState, soundActions] = useSoundPreferenceViewModel();

  const preferenceError = themeState.error ?? soundState.error ?? null;
  // Falha ao baixar a fonte não pode prender o app no splash nativo: seguimos
  // com a tipografia do sistema em vez de deixar a tela travada (spec 082).
  const isBootReady = fontsLoaded || fontsError !== null;

  useEffect(() => {
    if (isBootReady) {
      void SplashScreen.hideAsync();
    }
  }, [isBootReady]);

  if (!isBootReady) {
    return null;
  }

  return (
    <ThemeProvider
      preference={themeState.preference}
      onChangePreference={(next) => {
        void themeActions.handleSetThemePreference(next);
      }}
      soundEnabled={soundState.soundEnabled}
      onChangeSoundEnabled={(next) => {
        void soundActions.handleSetSoundEnabled(next);
      }}
    >
      <LayoutShell
        preferenceError={preferenceError}
        onDismissPreferenceError={() => {
          themeActions.handleDismissError?.();
          soundActions.handleDismissError?.();
        }}
        onRetryPreference={() => {
          if (themeState.error) {
            void themeActions.handleRetry?.();
          }
          if (soundState.error) {
            void soundActions.handleRetry?.();
          }
        }}
      />
    </ThemeProvider>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: activeTokens.semantic.color.surface,
    },
    globalBannerWrap: {
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: activeTokens.semantic.space.md,
      paddingTop: activeTokens.semantic.space.sm,
    },
    errorBoundaryScreen: {
      flex: 1,
      backgroundColor: activeTokens.semantic.color.surface,
      justifyContent: 'center',
    },
    errorBoundaryCardWrap: {
      width: '100%',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
      alignSelf: 'center',
      padding: activeTokens.semantic.space.md,
    },
  });

export default RootLayout;
