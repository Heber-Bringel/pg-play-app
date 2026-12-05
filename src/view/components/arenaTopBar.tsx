import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ArenaTopBarProps = {
  exitLabel?: 'Sair' | 'Voltar';
  onExit: () => void;
  exitAccessibilityLabel?: string;
  title?: string;
  subtitle?: string;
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
  onExit,
  exitAccessibilityLabel,
  title,
  subtitle,
  rightSlot,
  themeMode,
  testID,
}: ArenaTopBarProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const hasCenterContent = Boolean(title || subtitle);

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.leftSlot}>
        <ExpressiveButton
          label={exitLabel}
          variant="outlined"
          icon="arrow-left"
          accessibilityLabel={exitAccessibilityLabel ?? exitLabel}
          onPress={onExit}
          themeMode={themeMode}
        />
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
              style={styles.title}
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
        </View>
      ) : null}

      {rightSlot ? (
        <View
          testID={testID ? `${testID}-right` : 'arena-top-bar-right'}
          style={[
            styles.rightSlot,
            !hasCenterContent ? styles.rightSlotFlexible : null,
          ]}
        >
          {rightSlot}
        </View>
      ) : hasCenterContent ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          testID={
            testID ? `${testID}-right-spacer` : 'arena-top-bar-right-spacer'
          }
          style={styles.rightSpacer}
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
    leftSlot: {
      flexShrink: 0,
    },
    centerSlot: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontFamily: font.subtitle.family,
      fontSize: font.subtitle.size,
      fontWeight: font.subtitle.weight,
      lineHeight: font.subtitle.lineHeight,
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
