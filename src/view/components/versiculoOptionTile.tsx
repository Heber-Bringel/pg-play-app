import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type VersiculoOptionTileProps = {
  letter: string;
  option: string;
  isSelected: boolean;
  isEliminated: boolean;
  themeMode?: ThemeMode;
  onPress: () => void;
};

/**
 * Alternativa selecionável para preenchimento de lacuna em Complete o Versículo.
 */
export const VersiculoOptionTile = ({
  letter,
  option,
  isSelected,
  isEliminated,
  themeMode,
  onPress,
}: VersiculoOptionTileProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const keyboardFocus = useKeyboardFocus();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );

  return (
    <Pressable
      style={[
        styles.optionTile,
        isSelected ? styles.optionTileSelected : null,
        isEliminated ? styles.optionTileEliminated : null,
        focusRingStyle,
      ]}
      disabled={isEliminated}
      onPressIn={keyboardFocus.onPressIn}
      onPressOut={keyboardFocus.onPressOut}
      onFocus={keyboardFocus.onFocus}
      onBlur={keyboardFocus.onBlur}
      accessibilityRole="button"
      accessibilityState={{
        selected: isSelected,
        disabled: isEliminated,
      }}
      accessibilityLabel={`Opção ${letter}: ${option}`}
      onPress={onPress}
    >
      <View
        style={[
          styles.optionBadge,
          isSelected ? styles.optionBadgeSelected : null,
        ]}
      >
        <Text
          allowFontScaling
          maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
          style={[
            styles.optionLetter,
            isSelected ? styles.optionLetterSelected : null,
          ]}
        >
          {letter}
        </Text>
      </View>
      <Text
        allowFontScaling
        maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
        numberOfLines={2}
        style={[
          styles.optionText,
          isEliminated ? styles.optionTextEliminated : null,
        ]}
      >
        {option}
      </Text>
    </Pressable>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const { option } = activeTokens.component;
  return StyleSheet.create({
    optionTile: {
      width: '48%',
      flexGrow: 1,
      minHeight: option.minHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      backgroundColor: option.bg.default,
      borderWidth: border.thin,
      borderColor: option.border.default,
      borderRadius: radius.md,
      paddingHorizontal: space.sm,
      paddingVertical: space.sm,
    },
    optionTileSelected: {
      backgroundColor: option.bg.selected,
      borderColor: option.border.selected,
    },
    optionTileEliminated: {
      backgroundColor: option.bg.disabled,
      borderColor: option.border.disabled,
    },
    optionBadge: {
      width: space.lg,
      height: space.lg,
      borderRadius: radius.full,
      backgroundColor: color.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    optionBadgeSelected: {
      backgroundColor: color.action,
    },
    optionLetter: {
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    optionLetterSelected: {
      color: color.onAction,
    },
    optionText: {
      flex: 1,
      fontFamily: font.label.family,
      fontSize: font.label.size,
      lineHeight: font.label.lineHeight,
      fontWeight: font.label.weight,
      color: color.onSurface,
    },
    optionTextEliminated: {
      color: color.disabledText,
    },
  });
};
