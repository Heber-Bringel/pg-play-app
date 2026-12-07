import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ArenaTopBarProps = {
  exitLabel?: 'Sair' | 'Voltar' | 'Início';
  exitSize?: 'default' | 'compact';
  onExit: () => void;
  exitAccessibilityLabel?: string;
  title?: string;
  subtitle?: string;
  centerAccessory?: React.ReactNode;
  rightSlot?: React.ReactNode;
  themeMode?: ThemeMode;
  testID?: string;
};

/**
 * Cabeçalho padrão de arena (Padrão 5 do PG Play Expressive).
 * Mantém botão de saída à esquerda (>= 48 dp), título central flexível
 * com truncamento em 1 linha sem position absolute e slot opcional à direita.
 */
export const ArenaTopBar = ({
  exitLabel = 'Sair',
  exitSize = 'default',
  onExit,
  exitAccessibilityLabel,
  title,
  subtitle,
  centerAccessory,
  rightSlot,
  themeMode,
  testID,
}: ArenaTopBarProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const isCompact = exitSize === 'compact';
  const hasCenterContent = Boolean(title || subtitle || centerAccessory);
  const [leftWidth, setLeftWidth] = useState(0);
  const [rightWidth, setRightWidth] = useState(0);

  const handleLeftLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.ceil(event.nativeEvent.layout.width);
    setLeftWidth((prev) => (prev === next ? prev : next));
  }, []);

  const handleRightLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.ceil(event.nativeEvent.layout.width);
    setRightWidth((prev) => (prev === next ? prev : next));
  }, []);

  const maxSymmetricSide = activeTokens.semantic.space['3xl'] * 2;
  const effectiveRightWidth = rightSlot ? rightWidth : 0;
  const rawBalancedWidth = Math.max(leftWidth, effectiveRightWidth);
  const balancedSideWidth =
    hasCenterContent &&
    rawBalancedWidth > 0 &&
    rawBalancedWidth <= maxSymmetricSide
      ? rawBalancedWidth
      : 0;
  const spacerWidth =
    leftWidth > 0 && leftWidth <= maxSymmetricSide
      ? leftWidth
      : activeTokens.semantic.space['2xl'];

  return (
    <View
      testID={testID}
      style={[styles.container, isCompact ? styles.containerCompact : null]}
    >
      <View
        style={[
          styles.leftSlot,
          balancedSideWidth > 0 ? { minWidth: balancedSideWidth } : null,
        ]}
      >
        <View
          testID={testID ? `${testID}-left-measure` : 'arena-top-bar-left-measure'}
          onLayout={handleLeftLayout}
        >
          <ExpressiveButton
            label={exitLabel}
            variant="outlined"
            size={exitSize}
            icon="arrow-left"
            accessibilityLabel={exitAccessibilityLabel ?? exitLabel}
            onPress={onExit}
            themeMode={themeMode}
          />
        </View>
      </View>

      {hasCenterContent ? (
        <View
          testID={testID ? `${testID}-center` : 'arena-top-bar-center'}
          style={styles.centerSlot}
        >
          {title ? (
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              numberOfLines={1}
              ellipsizeMode="tail"
              style={isCompact ? styles.titleCompact : styles.title}
            >
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.subtitle}
            >
              {subtitle}
            </Text>
          ) : null}
          {centerAccessory}
        </View>
      ) : null}

      {rightSlot ? (
        <View
          testID={testID ? `${testID}-right` : 'arena-top-bar-right'}
          style={[
            styles.rightSlot,
            !hasCenterContent ? styles.rightSlotFlexible : null,
            hasCenterContent && balancedSideWidth > 0
              ? { minWidth: balancedSideWidth }
              : null,
          ]}
        >
          {hasCenterContent ? (
            <View
              testID={
                testID
                  ? `${testID}-right-measure`
                  : 'arena-top-bar-right-measure'
              }
              style={styles.rightSlotInner}
              onLayout={handleRightLayout}
            >
              {rightSlot}
            </View>
          ) : (
            rightSlot
          )}
        </View>
      ) : hasCenterContent ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          testID={
            testID ? `${testID}-right-spacer` : 'arena-top-bar-right-spacer'
          }
          style={[styles.rightSpacer, { width: spacerWidth }]}
        />
      ) : null}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space } = activeTokens.semantic;
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: space.sm,
      minHeight: space['2xl'],
    },
    containerCompact: {
      gap: space.xs,
    },
    leftSlot: {
      flexShrink: 0,
      alignItems: 'flex-start',
    },
    centerSlot: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
    },
    title: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    titleCompact: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    subtitle: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    rightSlot: {
      flexShrink: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: space.xs,
    },
    rightSlotInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
    },
    rightSlotFlexible: {
      flexShrink: 1,
      minWidth: 0,
    },
    rightSpacer: {
      width: space['2xl'],
      flexShrink: 0,
    },
  });
};
