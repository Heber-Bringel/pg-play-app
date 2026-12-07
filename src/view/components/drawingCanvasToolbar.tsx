import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type {
  DrawingFillMode,
  DrawingPenColorId,
  DrawingStrokeWidthId,
  DrawingToolId,
} from '@/model/entities/drawingChallenge';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

type PenColorOption = {
  id: DrawingPenColorId;
  label: string;
};

type StrokeWidthOption = {
  id: DrawingStrokeWidthId;
  label: string;
};

type ToolIconName =
  | 'draw'
  | 'eraser'
  | 'vector-line'
  | 'rectangle-outline'
  | 'circle-outline'
  | 'triangle-outline';

type ToolOption = {
  id: DrawingToolId;
  label: string;
  icon: ToolIconName;
};

type FillModeIconName = 'shape-outline' | 'shape';

type FillModeOption = {
  id: DrawingFillMode;
  label: string;
  icon: FillModeIconName;
};

const TOOL_OPTIONS: readonly ToolOption[] = [
  { id: 'freehand', label: 'Pincel livre', icon: 'draw' },
  { id: 'eraser', label: 'Borracha', icon: 'eraser' },
  { id: 'line', label: 'Forma Linha', icon: 'vector-line' },
  { id: 'rectangle', label: 'Forma Retângulo', icon: 'rectangle-outline' },
  { id: 'circle', label: 'Forma Círculo', icon: 'circle-outline' },
  { id: 'triangle', label: 'Forma Triângulo', icon: 'triangle-outline' },
];

const FILL_MODE_OPTIONS: readonly FillModeOption[] = [
  { id: 'stroke', label: 'Estilo Contorno', icon: 'shape-outline' },
  { id: 'fill', label: 'Estilo Preenchido', icon: 'shape' },
];

const PEN_COLOR_OPTIONS: readonly PenColorOption[] = [
  { id: 'ink', label: 'Cor Grafite' },
  { id: 'white', label: 'Cor Branco' },
  { id: 'coral', label: 'Cor Coral' },
  { id: 'orange', label: 'Cor Laranja' },
  { id: 'yellow', label: 'Cor Amarelo' },
  { id: 'green', label: 'Cor Verde' },
  { id: 'blue', label: 'Cor Azul' },
  { id: 'purple', label: 'Cor Roxo' },
  { id: 'pink', label: 'Cor Rosa' },
  { id: 'brown', label: 'Cor Marrom' },
];

const STROKE_WIDTH_OPTIONS: readonly StrokeWidthOption[] = [
  { id: 'thin', label: 'Traço Fino' },
  { id: 'medium', label: 'Traço Médio' },
  { id: 'thick', label: 'Traço Grosso' },
  { id: 'xthick', label: 'Traço Extra Grosso' },
];

const LIGHT_PEN_COLORS = new Set<DrawingPenColorId>(['white', 'yellow']);

type IconToolButtonProps = {
  label: string;
  icon: ToolIconName | FillModeIconName;
  selected: boolean;
  disabled: boolean;
  activeTokens: AppTokens;
  onPress: () => void;
};

const IconToolButton = ({
  label,
  icon,
  selected,
  disabled,
  activeTokens,
  onPress,
}: IconToolButtonProps) => {
  const keyboardFocus = useKeyboardFocus();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );
  const canvasTokens = activeTokens.component.canvas;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={keyboardFocus.onPressIn}
      onPressOut={keyboardFocus.onPressOut}
      onFocus={keyboardFocus.onFocus}
      onBlur={keyboardFocus.onBlur}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      style={[
        {
          minWidth: canvasTokens.tool.size,
          minHeight: canvasTokens.tool.size,
          width: canvasTokens.tool.size,
          height: canvasTokens.tool.size,
          borderRadius: selected
            ? canvasTokens.tool.radiusSelected
            : canvasTokens.tool.radius,
          borderWidth: activeTokens.semantic.border.thin,
          borderColor: selected
            ? canvasTokens.tool.border.selected
            : canvasTokens.tool.border.default,
          backgroundColor: disabled
            ? activeTokens.semantic.color.disabledBg
            : selected
              ? activeTokens.semantic.color.actionContainer
              : activeTokens.semantic.color.surfaceContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        focusRingStyle,
      ]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={activeTokens.semantic.icon.md}
        color={
          disabled
            ? activeTokens.semantic.color.disabledText
            : selected
              ? activeTokens.semantic.color.onActionContainer
              : activeTokens.semantic.color.onSurface
        }
      />
    </Pressable>
  );
};

type ColorSwatchButtonProps = {
  option: PenColorOption;
  penColor: string;
  selected: boolean;
  disabled: boolean;
  activeTokens: AppTokens;
  onPress: () => void;
};

const ColorSwatchButton = ({
  option,
  penColor,
  selected,
  disabled,
  activeTokens,
  onPress,
}: ColorSwatchButtonProps) => {
  const keyboardFocus = useKeyboardFocus();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );
  const canvasTokens = activeTokens.component.canvas;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={keyboardFocus.onPressIn}
      onPressOut={keyboardFocus.onPressOut}
      onFocus={keyboardFocus.onFocus}
      onBlur={keyboardFocus.onBlur}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityState={{ disabled, selected }}
      style={[
        {
          minWidth: canvasTokens.tool.size,
          minHeight: canvasTokens.tool.size,
          width: canvasTokens.tool.size,
          height: canvasTokens.tool.size,
          borderRadius: selected
            ? canvasTokens.tool.radiusSelected
            : canvasTokens.tool.radius,
          borderWidth: activeTokens.semantic.border.thin,
          borderColor: selected
            ? canvasTokens.tool.border.selected
            : canvasTokens.tool.border.default,
          backgroundColor: disabled
            ? activeTokens.semantic.color.disabledBg
            : penColor,
          alignItems: 'center',
          justifyContent: 'center',
        },
        focusRingStyle,
      ]}
    >
      {selected && (
        <MaterialCommunityIcons
          name="check"
          size={activeTokens.semantic.icon.md}
          color={
            disabled
              ? activeTokens.semantic.color.disabledText
              : LIGHT_PEN_COLORS.has(option.id)
                ? canvasTokens.pen.onPenLight
                : canvasTokens.pen.onPen
          }
        />
      )}
    </Pressable>
  );
};

type WidthToggleButtonProps = {
  option: StrokeWidthOption;
  strokeThickness: number;
  selected: boolean;
  disabled: boolean;
  activeTokens: AppTokens;
  onPress: () => void;
};

const WidthToggleButton = ({
  option,
  strokeThickness,
  selected,
  disabled,
  activeTokens,
  onPress,
}: WidthToggleButtonProps) => {
  const keyboardFocus = useKeyboardFocus();
  const focusRingStyle = getFocusRingStyle(
    activeTokens,
    keyboardFocus.focusVisible
  );
  const canvasTokens = activeTokens.component.canvas;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={keyboardFocus.onPressIn}
      onPressOut={keyboardFocus.onPressOut}
      onFocus={keyboardFocus.onFocus}
      onBlur={keyboardFocus.onBlur}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityState={{ disabled, selected }}
      style={[
        {
          minWidth: canvasTokens.tool.size,
          minHeight: canvasTokens.tool.size,
          paddingHorizontal: activeTokens.semantic.space.sm,
          borderRadius: selected
            ? canvasTokens.tool.radiusSelected
            : canvasTokens.tool.radius,
          borderWidth: activeTokens.semantic.border.thin,
          borderColor: selected
            ? canvasTokens.tool.border.selected
            : canvasTokens.tool.border.default,
          backgroundColor: disabled
            ? activeTokens.semantic.color.disabledBg
            : selected
              ? activeTokens.semantic.color.actionContainer
              : activeTokens.semantic.color.surfaceContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        focusRingStyle,
      ]}
    >
      <View
        style={{
          width: strokeThickness,
          height: strokeThickness,
          borderRadius: activeTokens.semantic.radius.full,
          backgroundColor: disabled
            ? activeTokens.semantic.color.disabledText
            : selected
              ? activeTokens.semantic.color.onActionContainer
              : activeTokens.semantic.color.onSurface,
        }}
      />
    </Pressable>
  );
};

export type DrawingCanvasToolbarProps = {
  selectedTool: DrawingToolId;
  selectedFillMode: DrawingFillMode;
  selectedColor: DrawingPenColorId;
  selectedWidth: DrawingStrokeWidthId;
  disabled: boolean;
  hasElements: boolean;
  canRedo: boolean;
  fillModeEnabled: boolean;
  themeMode?: ThemeMode;
  onSelectTool?: (tool: DrawingToolId) => void;
  onSelectFillMode?: (fillMode: DrawingFillMode) => void;
  onSelectColor?: (colorId: DrawingPenColorId) => void;
  onSelectWidth?: (widthId: DrawingStrokeWidthId) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
};

export const DrawingCanvasToolbar = ({
  selectedTool,
  selectedFillMode,
  selectedColor,
  selectedWidth,
  disabled,
  hasElements,
  canRedo,
  fillModeEnabled,
  themeMode,
  onSelectTool,
  onSelectFillMode,
  onSelectColor,
  onSelectWidth,
  onUndo,
  onRedo,
  onClear,
}: DrawingCanvasToolbarProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const canvasTokens = activeTokens.component.canvas;

  return (
    <View style={styles.toolbar}>
      <View style={styles.toolsRow}>
        <View style={styles.toolGroup}>
          {TOOL_OPTIONS.map((option) => (
            <IconToolButton
              key={option.id}
              label={option.label}
              icon={option.icon}
              selected={selectedTool === option.id}
              disabled={disabled}
              activeTokens={activeTokens}
              onPress={() => onSelectTool?.(option.id)}
            />
          ))}
        </View>

        <View style={styles.toolGroup}>
          {FILL_MODE_OPTIONS.map((option) => (
            <IconToolButton
              key={option.id}
              label={option.label}
              icon={option.icon}
              selected={fillModeEnabled && selectedFillMode === option.id}
              disabled={!fillModeEnabled}
              activeTokens={activeTokens}
              onPress={() => onSelectFillMode?.(option.id)}
            />
          ))}
        </View>
      </View>

      <View style={styles.toolsRow}>
        <View style={styles.toolGroup}>
          {PEN_COLOR_OPTIONS.map((option) => (
            <ColorSwatchButton
              key={option.id}
              option={option}
              penColor={canvasTokens.pen[option.id]}
              selected={selectedColor === option.id}
              disabled={disabled}
              activeTokens={activeTokens}
              onPress={() => onSelectColor?.(option.id)}
            />
          ))}
        </View>

        <View style={styles.toolGroup}>
          {STROKE_WIDTH_OPTIONS.map((option) => (
            <WidthToggleButton
              key={option.id}
              option={option}
              strokeThickness={canvasTokens.stroke[option.id]}
              selected={selectedWidth === option.id}
              disabled={disabled}
              activeTokens={activeTokens}
              onPress={() => onSelectWidth?.(option.id)}
            />
          ))}
        </View>
      </View>

      <View style={styles.actionsRow}>
        <View style={styles.actionItem}>
          <ExpressiveButton
            label="Desfazer"
            variant="tonal"
            icon="undo-variant"
            disabled={disabled || !hasElements}
            themeMode={themeMode}
            onPress={() => onUndo?.()}
          />
        </View>
        <View style={styles.actionItem}>
          <ExpressiveButton
            label="Refazer"
            variant="tonal"
            icon="redo-variant"
            disabled={disabled || !canRedo}
            themeMode={themeMode}
            onPress={() => onRedo?.()}
          />
        </View>
        <View style={styles.actionItem}>
          <ExpressiveButton
            label="Limpar"
            variant="outlined"
            icon="trash-can-outline"
            disabled={disabled || !hasElements}
            themeMode={themeMode}
            onPress={() => onClear?.()}
          />
        </View>
      </View>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { space } = activeTokens.semantic;
  const { canvas } = activeTokens.component;

  return StyleSheet.create({
    toolbar: {
      gap: space.sm,
    },
    toolsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    toolGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: space.sm,
    },
    actionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    actionItem: {
      flexGrow: 1,
      minWidth: canvas.tool.size,
    },
  });
};
