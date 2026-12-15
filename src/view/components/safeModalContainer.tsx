import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type SafeModalVariant = 'dialog' | 'sheet' | 'fullscreen';

export type SafeModalContainerProps = {
  children: React.ReactNode;
  variant?: SafeModalVariant;
  backdropDismiss?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  themeMode?: ThemeMode;
  testID?: string;
  accessibilityViewIsModal?: boolean;
  accessible?: boolean;
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
  accessibilityLabel?: string;
};

export const SafeModalContainer = ({
  children,
  variant = 'dialog',
  backdropDismiss,
  style,
  themeMode,
  testID,
  accessibilityViewIsModal = true,
  accessible,
  accessibilityLiveRegion,
  accessibilityLabel,
}: SafeModalContainerProps) => {
  const activeTokens = useTheme(themeMode);
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const insetStyle = useMemo<ViewStyle>(() => {
    const { space } = activeTokens.semantic;
    if (variant === 'sheet') {
      return {
        paddingTop: insets.top + space.lg,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      };
    }
    if (variant === 'fullscreen') {
      return {
        paddingTop: insets.top + space.xl,
        paddingBottom: insets.bottom + space.xl,
        paddingLeft: insets.left + space.xl,
        paddingRight: insets.right + space.xl,
      };
    }
    return {
      paddingTop: insets.top + space.lg,
      paddingBottom: insets.bottom + space.lg,
      paddingLeft: insets.left + space.lg,
      paddingRight: insets.right + space.lg,
    };
  }, [
    activeTokens.semantic,
    insets.bottom,
    insets.left,
    insets.right,
    insets.top,
    variant,
  ]);

  const variantStyle =
    variant === 'sheet'
      ? styles.sheet
      : variant === 'fullscreen'
        ? styles.fullscreen
        : styles.dialog;

  return (
    <View
      testID={testID}
      accessibilityViewIsModal={accessibilityViewIsModal}
      accessible={accessible}
      accessibilityLiveRegion={accessibilityLiveRegion}
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, variantStyle, insetStyle, style]}
    >
      {backdropDismiss}
      {children}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color } = activeTokens.semantic;
  return StyleSheet.create({
    base: {
      flex: 1,
      alignItems: 'center',
    },
    dialog: {
      justifyContent: 'center',
      backgroundColor: color.scrim,
    },
    sheet: {
      justifyContent: 'flex-end',
      backgroundColor: color.scrim,
    },
    fullscreen: {
      justifyContent: 'center',
    },
  });
};
