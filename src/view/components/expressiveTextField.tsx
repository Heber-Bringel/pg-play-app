import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type ExpressiveTextFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  helperText?: string;
  errorText?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  maxLength?: number;
  disabled?: boolean;
  themeMode?: ThemeMode;
  testID?: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
};

export const ExpressiveTextField = ({
  label,
  value,
  placeholder,
  helperText,
  errorText,
  icon = 'account-multiple-plus',
  maxLength = 20,
  disabled = false,
  themeMode,
  testID,
  onChangeText,
  onSubmitEditing,
}: ExpressiveTextFieldProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(errorText);
  const maxScale = activeTokens.semantic.typography.maxScale;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          importantForAccessibility="no"
          style={styles.label}
        >
          {label}
        </Text>
        <Text
          allowFontScaling
          maxFontSizeMultiplier={maxScale}
          accessibilityLabel={`${value.length} de ${maxLength} caracteres`}
          style={styles.counter}
        >
          {`${value.length}/${maxLength}`}
        </Text>
      </View>

      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: disabled
              ? activeTokens.semantic.color.disabledBg
              : hasError
                ? activeTokens.component.input.bgError
                : activeTokens.component.input.bg,
            borderColor: hasError
              ? activeTokens.component.input.borderError
              : focused
                ? activeTokens.component.input.borderFocus
                : activeTokens.component.input.border,
          },
        ]}
      >
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons
            name={icon}
            size={activeTokens.semantic.icon.md}
            color={
              hasError
                ? activeTokens.semantic.color.error
                : activeTokens.semantic.color.onSurfaceMuted
            }
          />
        </View>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={activeTokens.semantic.color.onSurfaceMuted}
          maxLength={maxLength}
          editable={!disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          accessibilityHint={hasError ? errorText : helperText}
          accessibilityState={{ disabled }}
          style={[
            styles.input,
            {
              color: disabled
                ? activeTokens.semantic.color.disabledText
                : activeTokens.component.input.text,
            },
          ]}
        />
      </View>

      {(hasError || helperText) && (
        <View
          style={styles.helperRow}
          accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
        >
          {hasError && (
            <View
              accessible={false}
              importantForAccessibility="no-hide-descendants"
            >
              <MaterialCommunityIcons
                name="alert-circle"
                size={activeTokens.semantic.icon.sm}
                color={activeTokens.semantic.color.error}
              />
            </View>
          )}
          <Text
            allowFontScaling
            maxFontSizeMultiplier={maxScale}
            accessibilityRole={hasError ? 'alert' : undefined}
            style={[
              styles.helperText,
              {
                color: hasError
                  ? activeTokens.semantic.color.error
                  : activeTokens.semantic.color.onSurfaceMuted,
              },
            ]}
          >
            {hasError ? errorText : helperText}
          </Text>
        </View>
      )}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) =>
  StyleSheet.create({
    container: {
      gap: activeTokens.semantic.space.sm,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    label: {
      fontFamily: activeTokens.semantic.font.caption.family,
      fontSize: activeTokens.semantic.font.caption.size,
      fontWeight: activeTokens.semantic.font.caption.weight,
      lineHeight: activeTokens.semantic.font.caption.lineHeight,
      color: activeTokens.semantic.color.onSurface,
    },
    counter: {
      fontFamily: activeTokens.semantic.font.caption.family,
      fontSize: activeTokens.semantic.font.caption.size,
      fontWeight: activeTokens.semantic.font.caption.weight,
      lineHeight: activeTokens.semantic.font.caption.lineHeight,
      color: activeTokens.semantic.color.onSurfaceMuted,
    },
    inputWrapper: {
      minHeight: activeTokens.component.input.minHeight,
      borderRadius: activeTokens.component.input.radius,
      borderWidth: activeTokens.semantic.border.thin,
      paddingHorizontal: activeTokens.semantic.space.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: activeTokens.semantic.space.sm,
    },
    input: {
      flex: 1,
      fontFamily: activeTokens.semantic.font.body.family,
      fontSize: activeTokens.semantic.font.body.size,
      fontWeight: activeTokens.semantic.font.body.weight,
      lineHeight: activeTokens.semantic.font.body.lineHeight,
    },
    helperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: activeTokens.semantic.space.xs,
    },
    helperText: {
      flex: 1,
      fontFamily: activeTokens.semantic.font.body.family,
      fontSize: activeTokens.semantic.font.body.size,
      fontWeight: activeTokens.semantic.font.body.weight,
      lineHeight: activeTokens.semantic.font.body.lineHeight,
    },
  });
