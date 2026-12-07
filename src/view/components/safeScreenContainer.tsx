import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsetsSafe } from '@/view/components/useSafeAreaInsetsSafe';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type SafeScreenContainerProps = {
  children: React.ReactNode;
  maxWidth?: number;
  applyTopInset?: boolean;
  applyBottomInset?: boolean;
  applyHorizontalInsets?: boolean;
  extraBottomPadding?: number;
  centered?: boolean;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  themeMode?: ThemeMode;
  testID?: string;
};

export const SafeScreenContainer = ({
  children,
  maxWidth,
  applyTopInset = false,
  applyBottomInset = false,
  applyHorizontalInsets = false,
  extraBottomPadding,
  centered = true,
  fill = true,
  style,
  themeMode,
  testID,
}: SafeScreenContainerProps) => {
  const activeTokens = useTheme(themeMode);
  const insets = useSafeAreaInsetsSafe();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const dynamicStyle = useMemo<ViewStyle>(
    () => ({
      ...(maxWidth !== undefined ? { maxWidth } : {}),
      ...(applyTopInset ? { paddingTop: insets.top } : {}),
      ...(applyBottomInset
        ? { paddingBottom: insets.bottom + (extraBottomPadding ?? 0) }
        : {}),
      ...(applyHorizontalInsets
        ? { paddingLeft: insets.left, paddingRight: insets.right }
        : {}),
    }),
    [
      applyBottomInset,
      applyHorizontalInsets,
      applyTopInset,
      extraBottomPadding,
      insets.bottom,
      insets.left,
      insets.right,
      insets.top,
      maxWidth,
    ]
  );

  return (
    <View
      testID={testID}
      style={[
        styles.base,
        fill ? styles.fill : null,
        centered ? styles.centered : null,
        dynamicStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    base: {
      width: '100%',
    },
    fill: {
      flex: 1,
    },
    centered: {
      alignSelf: 'center',
      maxWidth: activeTokens.semantic.layout.maxContentWidth,
    },
  });
