import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
import {
  clampNumber,
  decimatePoints,
  DrawingCanvasSvgSurface,
  isFillableTool,
  isPathTool,
  toLogicalPoint,
} from '@/view/components/drawingCanvasSvg';
import { DrawingCanvasToolbar } from '@/view/components/drawingCanvasToolbar';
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
          <DrawingCanvasSvgSurface
            elements={elements}
            activeDraft={activeDraft}
            logicalWidth={logicalWidth}
            logicalHeight={logicalHeight}
            readOnly={readOnly}
            showWatermark={isEmpty && themeOverlay === null}
            themeMode={themeMode}
          />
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
        <DrawingCanvasToolbar
          selectedTool={selectedTool}
          selectedFillMode={selectedFillMode}
          selectedColor={selectedColor}
          selectedWidth={selectedWidth}
          disabled={disabled}
          hasElements={hasElements}
          canRedo={canRedo}
          fillModeEnabled={fillModeEnabled}
          themeMode={themeMode}
          onSelectTool={onSelectTool}
          onSelectFillMode={onSelectFillMode}
          onSelectColor={onSelectColor}
          onSelectWidth={onSelectWidth}
          onUndo={onUndo}
          onRedo={onRedo}
          onClear={onClear}
        />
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
  });
};
