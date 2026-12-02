import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import type {
  DrawingElement,
  DrawingElementDraft,
  DrawingFillMode,
  DrawingPenColorId,
  DrawingPoint,
  DrawingShapeToolId,
  DrawingStrokeWidthId,
  DrawingToolId,
} from '@/model/entities/drawingChallenge';
import { ExpressiveButton } from '@/view/components/expressiveButton';
import {
  getFocusRingStyle,
  useKeyboardFocus,
} from '@/view/components/useKeyboardFocus';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export type DrawingThemeOverlay = {
  word: string;
  category: string;
  secondsLeft: number;
};

export type DrawingCanvasProps = {
  elements: DrawingElement[];
  selectedTool?: DrawingToolId;
  selectedFillMode?: DrawingFillMode;
  selectedColor?: DrawingPenColorId;
  selectedWidth?: DrawingStrokeWidthId;
  expanded?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  canRedo?: boolean;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
  themeOverlay?: DrawingThemeOverlay | null;
  onElementComplete?: (draft: DrawingElementDraft) => void;
  onSelectTool?: (tool: DrawingToolId) => void;
  onSelectFillMode?: (fillMode: DrawingFillMode) => void;
  onSelectColor?: (colorId: DrawingPenColorId) => void;
  onSelectWidth?: (widthId: DrawingStrokeWidthId) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
  onDrawingStart?: () => void;
  onDrawingEnd?: () => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
};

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

const clampNumber = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const toLogicalPoint = (
  px: number,
  py: number,
  paperWidth: number,
  paperHeight: number,
  logicalWidth: number,
  logicalHeight: number
): DrawingPoint => {
  if (paperWidth <= 0 || paperHeight <= 0) {
    return {
      x: clampNumber(Math.round(px), 0, logicalWidth),
      y: clampNumber(Math.round(py), 0, logicalHeight),
    };
  }
  const scale = Math.min(
    paperWidth / logicalWidth,
    paperHeight / logicalHeight
  );
  const offsetX = (paperWidth - logicalWidth * scale) / 2;
  const offsetY = (paperHeight - logicalHeight * scale) / 2;
  return {
    x: clampNumber(Math.round((px - offsetX) / scale), 0, logicalWidth),
    y: clampNumber(Math.round((py - offsetY) / scale), 0, logicalHeight),
  };
};

const isPathTool = (tool: DrawingToolId): boolean =>
  tool === 'freehand' || tool === 'eraser';

const isFillableTool = (tool: DrawingToolId): boolean =>
  tool === 'rectangle' || tool === 'circle' || tool === 'triangle';

const decimatePoints = (
  points: DrawingPoint[],
  minDistance: number
): DrawingPoint[] => {
  if (points.length <= 2) {
    return points.map((p) => ({ x: p.x, y: p.y }));
  }
  const minDistSq = minDistance * minDistance;
  const kept: DrawingPoint[] = [{ x: points[0].x, y: points[0].y }];
  for (let i = 1; i < points.length; i += 1) {
    const prev = kept[kept.length - 1];
    const curr = points[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    if (dx * dx + dy * dy >= minDistSq) {
      kept.push({ x: curr.x, y: curr.y });
    }
  }
  return kept;
};

const buildSmoothSvgPath = (points: DrawingPoint[]): string => {
  if (points.length === 0) return '';
  const first = points[0];
  if (points.length === 1) {
    return `M ${first.x} ${first.y} L ${first.x} ${first.y}`;
  }
  if (points.length === 2) {
    return `M ${first.x} ${first.y} L ${points[1].x} ${points[1].y}`;
  }
  let path = `M ${first.x} ${first.y}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    path += ` Q ${curr.x} ${curr.y} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  path += ` L ${last.x} ${last.y}`;
  return path;
};

const buildTrianglePoints = (
  start: DrawingPoint,
  end: DrawingPoint
): string => {
  const minX = Math.min(start.x, end.x);
  const maxX = Math.max(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const maxY = Math.max(start.y, end.y);
  const topX = Math.round((minX + maxX) / 2);
  return `${topX},${minY} ${maxX},${maxY} ${minX},${maxY}`;
};

const renderSvgElement = (
  element: DrawingElement | (DrawingElementDraft & { id: string }),
  activeTokens: AppTokens
): React.ReactNode => {
  const canvasTokens = activeTokens.component.canvas;
  const strokeWidth = canvasTokens.stroke[element.widthId];

  if (element.tool === 'freehand' || element.tool === 'eraser') {
    const path = buildSmoothSvgPath(element.points);
    if (!path) return null;
    const strokeColor =
      element.tool === 'eraser'
        ? canvasTokens.paperBg
        : canvasTokens.pen[element.colorId];
    return (
      <Path
        key={element.id}
        d={path}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );
  }

  const strokeColor = canvasTokens.pen[element.colorId];

  const { start, end, fillMode } = element;
  if (element.tool === 'line') {
    return (
      <Line
        key={element.id}
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    );
  }

  const minX = Math.min(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const width = Math.abs(end.x - start.x);
  const height = Math.abs(end.y - start.y);
  const fillColor = fillMode === 'fill' ? strokeColor : 'none';

  if (element.tool === 'rectangle') {
    return (
      <Rect
        key={element.id}
        x={minX}
        y={minY}
        width={width}
        height={height}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={fillColor}
      />
    );
  }

  if (element.tool === 'circle') {
    const rx = width / 2;
    const ry = height / 2;
    return (
      <Ellipse
        key={element.id}
        cx={minX + rx}
        cy={minY + ry}
        rx={rx}
        ry={ry}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        fill={fillColor}
      />
    );
  }

  return (
    <Polygon
      key={element.id}
      points={buildTrianglePoints(start, end)}
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      fill={fillColor}
    />
  );
};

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

export const DrawingCanvas = ({
  elements,
  selectedTool = 'freehand',
  selectedFillMode = 'stroke',
  selectedColor = 'ink',
  selectedWidth = 'thin',
  expanded = false,
  readOnly = false,
  disabled = false,
  canRedo = false,
  themeMode,
  themeOverlay = null,
  onElementComplete,
  onSelectTool,
  onSelectFillMode,
  onSelectColor,
  onSelectWidth,
  onUndo,
  onRedo,
  onClear,
  onDrawingStart,
  onDrawingEnd,
  onResizeStart,
  onResizeEnd,
}: DrawingCanvasProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const canvasTokens = activeTokens.component.canvas;
  const logicalWidth = canvasTokens.logicalWidth;
  const logicalHeight = canvasTokens.logicalHeight;
  const aspectRatio = logicalWidth / logicalHeight;
  const inverseAspectRatio = logicalHeight / logicalWidth;

  const [stageWidth, setStageWidth] = useState<number | null>(null);
  const [paperLayout, setPaperLayout] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [manualHeight, setManualHeight] = useState<number | null>(null);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const fallbackAvailableWidth = Math.max(
    windowWidth - activeTokens.semantic.space.md * 2,
    activeTokens.semantic.space['3xl']
  );
  const availableWidth =
    stageWidth !== null && stageWidth > 0 ? stageWidth : fallbackAvailableWidth;
  const rawMaxHeight = Math.min(
    availableWidth * inverseAspectRatio,
    windowHeight * 0.7
  );
  const maxHeight = Math.max(Math.round(rawMaxHeight), 1);
  const effectiveMinHeight = Math.min(canvasTokens.minHeight, maxHeight);
  const initialHeightRatio = expanded ? 0.6 : 0.5;
  const defaultHeight = clampNumber(
    Math.round(windowHeight * initialHeightRatio),
    effectiveMinHeight,
    maxHeight
  );
  const currentHeight = clampNumber(
    manualHeight ?? defaultHeight,
    effectiveMinHeight,
    maxHeight
  );
  const currentWidth = Math.round(currentHeight * aspectRatio);

  const [activeDraft, setActiveDraft] = useState<DrawingElementDraft | null>(
    null
  );

  const activeDraftRef = useRef<DrawingElementDraft | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const interactiveBlocked = readOnly || disabled;
  const blockedRef = useRef<boolean>(interactiveBlocked);
  blockedRef.current = interactiveBlocked;
  const resizeBlocked = disabled;
  const resizeBlockedRef = useRef<boolean>(resizeBlocked);
  resizeBlockedRef.current = resizeBlocked;
  const isResizingRef = useRef<boolean>(false);
  const resizeStartHeightRef = useRef<number>(currentHeight);
  const resizeStartPageYRef = useRef<number | null>(null);
  const heightBoundsRef = useRef({
    minHeight: effectiveMinHeight,
    maxHeight,
    currentHeight,
  });
  heightBoundsRef.current = {
    minHeight: effectiveMinHeight,
    maxHeight,
    currentHeight,
  };
  const surfaceMetricsRef = useRef({
    width: currentWidth,
    height: currentHeight,
    logicalWidth,
    logicalHeight,
  });
  surfaceMetricsRef.current = {
    width: paperLayout?.width ?? currentWidth,
    height: paperLayout?.height ?? currentHeight,
    logicalWidth,
    logicalHeight,
  };
  const minPointDistanceRef = useRef<number>(activeTokens.semantic.space.xs);
  minPointDistanceRef.current = activeTokens.semantic.space.xs;

  const toolConfigRef = useRef({
    selectedTool,
    selectedFillMode,
    selectedColor,
    selectedWidth,
  });
  toolConfigRef.current = {
    selectedTool,
    selectedFillMode,
    selectedColor,
    selectedWidth,
  };

  const callbacksRef = useRef({
    onElementComplete,
    onDrawingStart,
    onDrawingEnd,
    onResizeStart,
    onResizeEnd,
  });
  callbacksRef.current = {
    onElementComplete,
    onDrawingStart,
    onDrawingEnd,
    onResizeStart,
    onResizeEnd,
  };

  useEffect(() => {
    if (interactiveBlocked && isDrawingRef.current) {
      isDrawingRef.current = false;
      activeDraftRef.current = null;
      setActiveDraft(null);
      callbacksRef.current.onDrawingEnd?.();
    }
  }, [interactiveBlocked]);

  useEffect(() => {
    if (resizeBlocked && isResizingRef.current) {
      isResizingRef.current = false;
      setIsResizing(false);
      callbacksRef.current.onResizeEnd?.();
    }
  }, [resizeBlocked]);

  useEffect(() => {
    setManualHeight((prev) =>
      prev === null ? null : clampNumber(prev, effectiveMinHeight, maxHeight)
    );
  }, [effectiveMinHeight, maxHeight]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !blockedRef.current,
        onMoveShouldSetPanResponder: () => !blockedRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          if (blockedRef.current) return;
          const metrics = surfaceMetricsRef.current;
          const startPoint = toLogicalPoint(
            event.nativeEvent.locationX ?? 0,
            event.nativeEvent.locationY ?? 0,
            metrics.width,
            metrics.height,
            metrics.logicalWidth,
            metrics.logicalHeight
          );
          const {
            selectedTool: tool,
            selectedFillMode: fillMode,
            selectedColor: colorId,
            selectedWidth: widthId,
          } = toolConfigRef.current;

          const draft: DrawingElementDraft =
            tool === 'freehand'
              ? {
                  tool: 'freehand',
                  points: [startPoint],
                  colorId,
                  widthId,
                }
              : tool === 'eraser'
                ? {
                    tool: 'eraser',
                    points: [startPoint],
                    widthId,
                  }
                : {
                    tool: tool as DrawingShapeToolId,
                    start: startPoint,
                    end: startPoint,
                    fillMode: tool === 'line' ? 'stroke' : fillMode,
                    colorId,
                    widthId,
                  };

          isDrawingRef.current = true;
          activeDraftRef.current = draft;
          setActiveDraft(draft);
          callbacksRef.current.onDrawingStart?.();
        },
        onPanResponderMove: (event) => {
          if (blockedRef.current || !isDrawingRef.current) return;
          const current = activeDraftRef.current;
          if (!current) return;
          const metrics = surfaceMetricsRef.current;
          const { x, y } = toLogicalPoint(
            event.nativeEvent.locationX ?? 0,
            event.nativeEvent.locationY ?? 0,
            metrics.width,
            metrics.height,
            metrics.logicalWidth,
            metrics.logicalHeight
          );
          const minDistSq =
            minPointDistanceRef.current * minPointDistanceRef.current;

          if (isPathTool(current.tool)) {
            const pathCurrent = current as Extract<
              DrawingElementDraft,
              { points: DrawingPoint[] }
            >;
            const lastPoint =
              pathCurrent.points[pathCurrent.points.length - 1];
            if (lastPoint) {
              const dx = x - lastPoint.x;
              const dy = y - lastPoint.y;
              if (dx * dx + dy * dy < minDistSq) {
                return;
              }
            }
          } else if (
            (current as Extract<DrawingElementDraft, { end: DrawingPoint }>).end
              .x === x &&
            (current as Extract<DrawingElementDraft, { end: DrawingPoint }>).end
              .y === y
          ) {
            return;
          }

          const next: DrawingElementDraft =
            current.tool === 'freehand' || current.tool === 'eraser'
              ? {
                  ...current,
                  points: [...current.points, { x, y }],
                }
              : {
                  ...current,
                  end: { x, y },
                };

          activeDraftRef.current = next;
          setActiveDraft(next);
        },
        onPanResponderRelease: () => {
          if (!isDrawingRef.current) return;
          const finished = activeDraftRef.current;
          isDrawingRef.current = false;
          activeDraftRef.current = null;
          callbacksRef.current.onDrawingEnd?.();

          if (!blockedRef.current && finished) {
            if (finished.tool === 'freehand' || finished.tool === 'eraser') {
              const decimatedPoints = decimatePoints(
                finished.points,
                minPointDistanceRef.current
              );
              if (decimatedPoints.length > 0) {
                callbacksRef.current.onElementComplete?.({
                  ...finished,
                  points: decimatedPoints,
                });
              }
            } else {
              const dx = Math.abs(finished.end.x - finished.start.x);
              const dy = Math.abs(finished.end.y - finished.start.y);
              if (dx >= 2 || dy >= 2) {
                callbacksRef.current.onElementComplete?.(finished);
              }
            }
          }

          setActiveDraft(null);
        },
        onPanResponderTerminate: () => {
          if (!isDrawingRef.current) return;
          isDrawingRef.current = false;
          activeDraftRef.current = null;
          setActiveDraft(null);
          callbacksRef.current.onDrawingEnd?.();
        },
      }),
    []
  );

  const resizePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !resizeBlockedRef.current,
        onMoveShouldSetPanResponder: () => !resizeBlockedRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          if (resizeBlockedRef.current) return;
          resizeStartHeightRef.current = heightBoundsRef.current.currentHeight;
          resizeStartPageYRef.current =
            typeof event.nativeEvent?.pageY === 'number'
              ? event.nativeEvent.pageY
              : null;
          isResizingRef.current = true;
          setIsResizing(true);
          callbacksRef.current.onResizeStart?.();
        },
        onPanResponderMove: (event, gestureState) => {
          if (resizeBlockedRef.current || !isResizingRef.current) return;
          const gestureDy = gestureState?.dy ?? 0;
          const pageY = event.nativeEvent?.pageY;
          const dy =
            gestureDy !== 0
              ? gestureDy
              : typeof pageY === 'number' && resizeStartPageYRef.current !== null
                ? pageY - resizeStartPageYRef.current
                : 0;
          const nextHeight = clampNumber(
            Math.round(resizeStartHeightRef.current + dy),
            heightBoundsRef.current.minHeight,
            heightBoundsRef.current.maxHeight
          );
          setManualHeight(nextHeight);
        },
        onPanResponderRelease: () => {
          if (!isResizingRef.current) return;
          isResizingRef.current = false;
          resizeStartPageYRef.current = null;
          setIsResizing(false);
          callbacksRef.current.onResizeEnd?.();
        },
        onPanResponderTerminate: () => {
          if (!isResizingRef.current) return;
          isResizingRef.current = false;
          resizeStartPageYRef.current = null;
          setIsResizing(false);
          callbacksRef.current.onResizeEnd?.();
        },
      }),
    []
  );

  const handleStageLayout = (event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;
    if (measuredWidth > 0) {
      setStageWidth(measuredWidth);
    }
  };

  const handlePaperLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setPaperLayout({ width, height });
    }
  };

  const handleResizeAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (resizeBlocked) return;
    const step = canvasTokens.resizeHandle.step;
    if (event.nativeEvent.actionName === 'increment') {
      setManualHeight(
        clampNumber(currentHeight + step, effectiveMinHeight, maxHeight)
      );
    } else if (event.nativeEvent.actionName === 'decrement') {
      setManualHeight(
        clampNumber(currentHeight - step, effectiveMinHeight, maxHeight)
      );
    }
  };

  const renderedElements = useMemo(
    () => elements.map((element) => renderSvgElement(element, activeTokens)),
    [elements, activeTokens]
  );

  const hasElements = elements.length > 0;
  const isEmpty = !hasElements && activeDraft === null;
  const fillModeEnabled = !disabled && isFillableTool(selectedTool);

  return (
    <View style={styles.wrapper}>
      <View style={styles.paperStage} onLayout={handleStageLayout}>
        <View
          testID="drawing-canvas-paper"
          onLayout={handlePaperLayout}
          accessible
          accessibilityRole="image"
          accessibilityLabel={
            isEmpty
              ? readOnly
                ? 'Área de desenho em branco aguardando o desenhista'
                : 'Área de desenho em branco. Sem letras nem números'
              : `Área de desenho com ${elements.length} ${
                  elements.length === 1 ? 'elemento' : 'elementos'
                }`
          }
          accessibilityState={{ disabled: disabled && !readOnly }}
          style={[
            styles.paper,
            {
              width: currentWidth,
              height: currentHeight,
              minHeight: effectiveMinHeight,
            },
            disabled && !readOnly && styles.paperDisabled,
          ]}
          {...(interactiveBlocked ? {} : panResponder.panHandlers)}
        >
          <Svg
            style={styles.svgSurface}
            width="100%"
            height="100%"
            viewBox={`0 0 ${logicalWidth} ${logicalHeight}`}
            preserveAspectRatio="xMidYMid meet"
          >
            {renderedElements}
            {activeDraft !== null &&
              renderSvgElement(
                { ...activeDraft, id: 'active-preview' },
                activeTokens
              )}
          </Svg>

          {isEmpty && themeOverlay === null && (
            <View style={styles.watermark} pointerEvents="none">
              <MaterialCommunityIcons
                name={readOnly ? 'eye-outline' : 'gesture-swipe'}
                size={activeTokens.semantic.icon.lg}
                color={activeTokens.semantic.color.canvasInk}
              />
              <Text allowFontScaling style={styles.watermarkText}>
                {readOnly
                  ? 'Aguardando o desenhista começar...'
                  : 'Arraste o dedo para desenhar · Sem letras nem números'}
              </Text>
            </View>
          )}
        </View>

        <View
          testID="drawing-canvas-resize-handle"
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Redimensionar altura do quadro de desenho"
          accessibilityValue={{
            min: effectiveMinHeight,
            max: maxHeight,
            now: currentHeight,
          }}
          accessibilityState={{ disabled: resizeBlocked }}
          accessibilityActions={[
            { name: 'increment', label: 'Aumentar altura do quadro' },
            { name: 'decrement', label: 'Diminuir altura do quadro' },
          ]}
          onAccessibilityAction={handleResizeAccessibilityAction}
          style={[
            styles.resizeHandle,
            { width: currentWidth },
            isResizing && styles.resizeHandleActive,
            resizeBlocked && styles.resizeHandleDisabled,
          ]}
          {...(resizeBlocked ? {} : resizePanResponder.panHandlers)}
        >
          <View
            style={[
              styles.resizeHandleBar,
              isResizing && styles.resizeHandleBarActive,
            ]}
          />
          <MaterialCommunityIcons
            name="drag-horizontal"
            size={activeTokens.semantic.icon.sm}
            color={
              isResizing
                ? canvasTokens.resizeHandle.barActiveColor
                : canvasTokens.resizeHandle.barColor
            }
          />
        </View>

        {themeOverlay !== null && (
          <View
            testID="drawing-canvas-theme-overlay"
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={styles.themeOverlay}
          >
            <View style={styles.themeOverlayHeader}>
              <Text allowFontScaling style={styles.themeOverlayCategory}>
                {themeOverlay.category}
              </Text>
              <Text allowFontScaling style={styles.themeOverlayCountdown}>
                {`Some em ${themeOverlay.secondsLeft}s`}
              </Text>
            </View>
            <Text
              allowFontScaling
              maxFontSizeMultiplier={activeTokens.semantic.typography.maxScale}
              style={styles.themeOverlayWord}
            >
              {themeOverlay.word}
            </Text>
            <View style={styles.themeOverlayRule}>
              <MaterialCommunityIcons
                name="pencil-off-outline"
                size={activeTokens.semantic.icon.sm}
                color={activeTokens.component.banner.warning.text}
              />
              <Text allowFontScaling style={styles.themeOverlayRuleText}>
                Sem letras nem números
              </Text>
            </View>
          </View>
        )}
      </View>

      {!readOnly && (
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
      )}
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space, border, elevation } = activeTokens.semantic;
  const { canvas, card, banner } = activeTokens.component;

  return StyleSheet.create({
    wrapper: {
      gap: space.sm,
    },
    paperStage: {
      position: 'relative',
      width: '100%',
      alignItems: 'center',
      gap: space.xs,
    },
    paper: {
      backgroundColor: canvas.paperBg,
      borderColor: canvas.border,
      borderWidth: border.thin,
      borderRadius: canvas.radius,
      overflow: 'hidden',
      position: 'relative',
    },
    paperDisabled: {
      opacity: 0.7,
    },
    resizeHandle: {
      minHeight: canvas.resizeHandle.minHeight,
      backgroundColor: canvas.resizeHandle.bg,
      borderColor: canvas.resizeHandle.border,
      borderWidth: border.thin,
      borderRadius: canvas.radius,
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.xs,
    },
    resizeHandleActive: {
      backgroundColor: canvas.resizeHandle.bgActive,
      borderColor: canvas.resizeHandle.borderActive,
    },
    resizeHandleDisabled: {
      opacity: 0.5,
    },
    resizeHandleBar: {
      width: canvas.resizeHandle.barWidth,
      height: canvas.resizeHandle.barHeight,
      borderRadius: canvas.resizeHandle.barRadius,
      backgroundColor: canvas.resizeHandle.barColor,
    },
    resizeHandleBarActive: {
      backgroundColor: canvas.resizeHandle.barActiveColor,
    },
    svgSurface: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    themeOverlay: {
      position: 'absolute',
      top: space.sm,
      right: space.sm,
      left: space.sm,
      backgroundColor: card.bg,
      borderColor: card.border,
      borderWidth: border.thin,
      borderRadius: card.radius,
      padding: space.md,
      elevation: elevation.card,
      alignItems: 'center',
      gap: space.xs,
    },
    themeOverlayHeader: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: space.sm,
    },
    themeOverlayCategory: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: color.secondary,
    },
    themeOverlayCountdown: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: color.action,
    },
    themeOverlayWord: {
      fontFamily: font.display.family,
      fontSize: font.display.size,
      fontWeight: font.display.weight,
      lineHeight: font.display.lineHeight,
      color: color.onSurface,
      textAlign: 'center',
    },
    themeOverlayRule: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      backgroundColor: banner.warning.bg,
      borderColor: banner.warning.border,
      borderWidth: border.thin,
      borderRadius: banner.radius,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
    },
    themeOverlayRuleText: {
      fontFamily: font.tag.family,
      fontSize: font.tag.size,
      fontWeight: font.tag.weight,
      lineHeight: font.tag.lineHeight,
      color: banner.warning.text,
    },
    watermark: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: space.lg,
      gap: space.xs,
    },
    watermarkText: {
      fontFamily: font.body.family,
      fontSize: font.body.size,
      fontWeight: font.body.weight,
      lineHeight: font.body.lineHeight,
      color: color.canvasInk,
      textAlign: 'center',
    },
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
