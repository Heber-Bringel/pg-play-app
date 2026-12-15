import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Line } from 'react-native-svg';
import { useTheme, type AppTokens } from '@/view/theme';

export type HangmanFigureProps = {
  remainingAttempts: number;
  maxAttempts: number;
  compact?: boolean;
  testID?: string;
};

const TOTAL_PARTS = 6;

export const getVisibleHangmanParts = (
  remainingAttempts: number,
  maxAttempts: number
): {
  errors: number;
  safeMaxAttempts: number;
  safeRemaining: number;
  partsCount: number;
  isCritical: boolean;
} => {
  const safeMaxAttempts = Math.max(1, maxAttempts);
  const safeRemaining = Math.min(safeMaxAttempts, Math.max(0, remainingAttempts));
  const errors = safeMaxAttempts - safeRemaining;

  let partsCount = 0;
  if (errors > 0) {
    partsCount = Math.min(
      TOTAL_PARTS,
      Math.max(1, Math.round((errors / safeMaxAttempts) * TOTAL_PARTS))
    );
  }

  const isCritical = safeRemaining <= 2 && errors > 0;

  return {
    errors,
    safeMaxAttempts,
    safeRemaining,
    partsCount,
    isCritical,
  };
};

export const HangmanFigure = ({
  remainingAttempts,
  maxAttempts,
  compact = false,
  testID = 'hangman-figure',
}: HangmanFigureProps) => {
  const activeTokens = useTheme();
  const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
  const { color } = activeTokens.semantic;

  const { errors, safeMaxAttempts, safeRemaining, partsCount, isCritical } =
    getVisibleHangmanParts(remainingAttempts, maxAttempts);

  const svgHeight = partsCount === 0 ? 28 : compact ? 92 : 110;
  const svgViewBox = partsCount === 0 ? '0 82 130 28' : '0 0 130 110';

  const structureColor = color.outline;
  const bodyColor = isCritical ? color.error : color.action;
  const headFillColor = isCritical ? color.errorContainer : color.actionContainer;

  const accessibilityLabel = `Progresso da forca: ${errors} de ${safeMaxAttempts} erros, ${safeRemaining} ${
    safeRemaining === 1 ? 'tentativa restante' : 'tentativas restantes'
  }`;

  const statusCaption = isCritical
    ? safeRemaining === 0
      ? `${errors}/${safeMaxAttempts} erros`
      : `${errors}/${safeMaxAttempts} erros · ${
          safeRemaining === 1
            ? 'Última tentativa!'
            : `Últimas ${safeRemaining} tentativas!`
        }`
    : `${errors}/${safeMaxAttempts} ${errors === 1 ? 'erro' : 'erros'} · ${safeRemaining} ${
        safeRemaining === 1 ? 'restante' : 'restantes'
      }`;

  return (
    <View
      testID={testID}
      style={styles.container}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Svg width={130} height={svgHeight} viewBox={svgViewBox}>
        {/* Pedestal / base no chão (sem poste nem corda) */}
        <Line
          x1="25"
          y1="100"
          x2="105"
          y2="100"
          stroke={structureColor}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Line
          x1="38"
          y1="94"
          x2="92"
          y2="94"
          stroke={structureColor}
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {/* 1. Perna esquerda */}
        {partsCount >= 1 && (
          <Line
            x1="65"
            y1="70"
            x2="53"
            y2="93"
            stroke={bodyColor}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* 2. Perna direita */}
        {partsCount >= 2 && (
          <Line
            x1="65"
            y1="70"
            x2="77"
            y2="93"
            stroke={bodyColor}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* 3. Tronco */}
        {partsCount >= 3 && (
          <Line
            x1="65"
            y1="44"
            x2="65"
            y2="70"
            stroke={bodyColor}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* 4. Braço esquerdo */}
        {partsCount >= 4 && (
          <Line
            x1="65"
            y1="50"
            x2="47"
            y2="62"
            stroke={bodyColor}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* 5. Braço direito */}
        {partsCount >= 5 && (
          <Line
            x1="65"
            y1="50"
            x2="83"
            y2="62"
            stroke={bodyColor}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* 6. Cabeça amigável */}
        {partsCount >= 6 && (
          <>
            <Ellipse
              cx="65"
              cy="31"
              rx="13"
              ry="13"
              fill={headFillColor}
              stroke={bodyColor}
              strokeWidth={3}
            />
            <Ellipse cx="60.5" cy="28.5" rx="1.6" ry="1.6" fill={bodyColor} />
            <Ellipse cx="69.5" cy="28.5" rx="1.6" ry="1.6" fill={bodyColor} />
            <Ellipse
              cx="65"
              cy="36.5"
              rx="2.5"
              ry="2.5"
              fill="none"
              stroke={bodyColor}
              strokeWidth={1.8}
            />
          </>
        )}
      </Svg>

      <Text
        allowFontScaling
        style={[styles.caption, isCritical ? styles.captionCritical : null]}
      >
        {statusCaption}
      </Text>
    </View>
  );
};

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, space } = activeTokens.semantic;

  return StyleSheet.create({
    container: {
      alignItems: 'center',
      gap: space.xs,
    },
    caption: {
      fontFamily: font.caption.family,
      fontSize: font.caption.size,
      fontWeight: font.caption.weight,
      lineHeight: font.caption.lineHeight,
      color: color.onSurfaceMuted,
      textAlign: 'center',
    },
    captionCritical: {
      color: color.error,
      fontWeight: font.label.weight,
    },
  });
};
