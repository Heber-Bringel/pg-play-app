import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import type {
  DrawingElement,
  DrawingElementDraft,
  DrawingPoint,
  DrawingToolId,
} from '@/model/entities/drawingChallenge';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

export const clampNumber = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export const toLogicalPoint = (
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

export const isPathTool = (tool: DrawingToolId): boolean =>
  tool === 'freehand' || tool === 'eraser';

export const isFillableTool = (tool: DrawingToolId): boolean =>
  tool === 'rectangle' || tool === 'circle' || tool === 'triangle';

export const decimatePoints = (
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

export const buildSmoothSvgPath = (points: DrawingPoint[]): string => {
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

export const buildTrianglePoints = (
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

export const renderSvgElement = (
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

export type DrawingCanvasSvgSurfaceProps = {
  elements: DrawingElement[];
  activeDraft: DrawingElementDraft | null;
  logicalWidth: number;
  logicalHeight: number;
  readOnly: boolean;
  showWatermark: boolean;
  themeMode?: ThemeMode;
};

export const DrawingCanvasSvgSurface = ({
  elements,
  activeDraft,
  logicalWidth,
  logicalHeight,
  readOnly,
  showWatermark,
  themeMode,
}: DrawingCanvasSvgSurfaceProps) => {
  const activeTokens = useTheme(themeMode);
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);

  const renderedElements = useMemo(
    () => elements.map((element) => renderSvgElement(element, activeTokens)),
    [elements, activeTokens]
  );

  return (
    <>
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

      {showWatermark && (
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
    </>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space } = activeTokens.semantic;

  return StyleSheet.create({
    svgSurface: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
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
  });
};
