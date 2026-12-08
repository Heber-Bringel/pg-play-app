import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useTheme, type AppTokens, type ThemeMode } from '@/view/theme';

/** Voltas completas pelas letras antes de parar na letra sorteada. */
export const REEL_LAPS = 2;
/** Peças visíveis na janela; a do meio é a que trava. */
export const REEL_VISIBLE_TILES = 5;
const REEL_CENTER_INDEX = Math.floor(REEL_VISIBLE_TILES / 2);
/** Corrida do rolo: 4 × `motion.duration.long` (2,4 s). */
const REEL_RUN_DURATION_FACTOR = 4;
/** Escala do pulso da peça sorteada ao travar. */
export const REEL_PULSE_SCALE = 1.15;
/** Intervalo mínimo entre "tiques": `motion.duration.short / 3` (50 ms). */
const REEL_TICK_INTERVAL_FACTOR = 3;
/** Curva *emphasized decelerate* do Material 3. */
const EMPHASIZED_DECELERATE = Easing.bezier(0.05, 0.7, 0.1, 1);

export type AdedonhaReelSequence = {
  letters: string[];
  targetIndex: number;
};

/**
 * Monta a faixa do rolo: `REEL_LAPS` voltas pelas letras da rodada, depois as
 * letras até a sorteada (que fica no centro) e mais peças à direita para a
 * janela nunca ficar vazia. A letra sorteada entra no rolo mesmo que não
 * esteja na lista (por exemplo, por já ter saído em rodada anterior).
 */
export const buildAdedonhaReelSequence = (
  availableLetters: string[],
  finalLetter: string
): AdedonhaReelSequence => {
  const target = finalLetter.toUpperCase();
  const pool = Array.from(
    new Set(availableLetters.map((letter) => letter.toUpperCase()).filter(Boolean))
  );
  if (!pool.includes(target)) {
    pool.push(target);
  }
  const finalIndex = pool.indexOf(target);
  const laps = Array.from({ length: REEL_LAPS }, () => pool).flat();
  const tail = Array.from(
    { length: REEL_CENTER_INDEX },
    (_, offset) => pool[(finalIndex + offset + 1) % pool.length]
  );
  return {
    letters: [...laps, ...pool.slice(0, finalIndex + 1), ...tail],
    targetIndex: laps.length + finalIndex,
  };
};

export type AdedonhaLetterReelProps = {
  availableLetters: string[];
  finalLetter: string;
  reduceMotion?: boolean;
  /** Uma letra cruzou o centro do rolo (som de caça-níquel). */
  onTick?: () => void;
  /** O rolo acabou de travar na letra sorteada (antes do pulso). */
  onLocked?: () => void;
  /** Chamado quando o rolo trava na letra sorteada (e o pulso termina). */
  onSettled?: () => void;
  themeMode?: ThemeMode;
};

/**
 * Roleta Expressiva da Adedonha (issue #209): rolo de caça-níquel deitado.
 * As letras correm de lado (curva *emphasized decelerate*), o rolo passa um
 * pouco do ponto e trava na letra sorteada com `motion.spring.spatial`; a
 * peça sorteada pulsa ao travar. Com "Reduzir movimento", já aparece parado.
 */
export const AdedonhaLetterReel = memo(
  ({
    availableLetters,
    finalLetter,
    reduceMotion = false,
    onTick,
    onLocked,
    onSettled,
    themeMode,
  }: AdedonhaLetterReelProps) => {
    const activeTokens = useTheme(themeMode);
    const styles = useMemo(() => createStyles(activeTokens), [activeTokens]);
    const { motion, space, border } = activeTokens.semantic;
    const tileSize = space.container;
    const step = tileSize + space.sm;
    const maxWindowWidth = REEL_VISIBLE_TILES * step - space.sm + border.focus * 2;
    // Em telas estreitas (ex.: dentro de um modal) a janela encolhe; o rolo
    // se centraliza pela largura real medida.
    const [windowWidth, setWindowWidth] = useState<number>(maxWindowWidth);
    const centerOffset = windowWidth / 2 - (border.focus + tileSize / 2);

    const { letters, targetIndex } = useMemo(
      () => buildAdedonhaReelSequence(availableLetters, finalLetter),
      [availableLetters, finalLetter]
    );
    const finalX = centerOffset - targetIndex * step;
    const startX = centerOffset - REEL_CENTER_INDEX * step;

    const translateX = useRef(new Animated.Value(reduceMotion ? finalX : startX)).current;
    const pulse = useRef(new Animated.Value(1)).current;
    const onSettledRef = useRef(onSettled);
    onSettledRef.current = onSettled;
    const onTickRef = useRef(onTick);
    onTickRef.current = onTick;
    const onLockedRef = useRef(onLocked);
    onLockedRef.current = onLocked;

    useEffect(() => {
      if (reduceMotion) {
        translateX.setValue(finalX);
        pulse.setValue(1);
        onSettledRef.current?.();
        return undefined;
      }

      const spatial = {
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      };
      translateX.setValue(startX);
      pulse.setValue(1);

      // "Tique" a cada letra que cruza o centro, com intervalo mínimo: rápido no
      // começo e cada vez mais espaçado conforme o rolo desacelera.
      const tickIntervalMs = motion.duration.short / REEL_TICK_INTERVAL_FACTOR;
      let lastIndex = 0;
      let lastTickAt = 0;
      const listenerId = translateX.addListener(({ value }) => {
        const index = Math.round((startX - value) / step);
        if (index === lastIndex) return;
        lastIndex = index;
        const now = Date.now();
        if (now - lastTickAt >= tickIntervalMs) {
          lastTickAt = now;
          onTickRef.current?.();
        }
      });

      const run = Animated.sequence([
        // Corre de lado por todas as letras e passa um pouco do ponto...
        Animated.timing(translateX, {
          toValue: finalX - space.lg,
          duration: motion.duration.long * REEL_RUN_DURATION_FACTOR,
          easing: EMPHASIZED_DECELERATE,
          useNativeDriver: true,
        }),
        // ...e trava na letra sorteada com mola.
        Animated.spring(translateX, { toValue: finalX, ...spatial }),
      ]);
      let settle: Animated.CompositeAnimation | null = null;
      run.start(({ finished }) => {
        if (!finished) return;
        onLockedRef.current?.();
        // A peça sorteada pulsa.
        settle = Animated.sequence([
          Animated.spring(pulse, { toValue: REEL_PULSE_SCALE, ...spatial }),
          Animated.spring(pulse, { toValue: 1, ...spatial }),
        ]);
        settle.start(({ finished: pulsed }) => {
          if (pulsed) onSettledRef.current?.();
        });
      });
      return () => {
        translateX.removeListener(listenerId);
        run.stop();
        settle?.stop();
      };
    }, [finalX, motion, pulse, reduceMotion, space.lg, startX, step, translateX]);

    const handleLayout = (event: LayoutChangeEvent) => {
      const measured = Math.round(event.nativeEvent.layout.width);
      if (measured > 0 && measured !== Math.round(windowWidth)) {
        setWindowWidth(measured);
      }
    };

    return (
      <View
        testID="adedonha-letter-reel"
        accessible
        accessibilityRole="text"
        accessibilityLabel="Sorteando a letra da rodada"
        onLayout={handleLayout}
        style={styles.window}
      >
        <Animated.View
          testID="adedonha-letter-reel-strip"
          importantForAccessibility="no-hide-descendants"
          style={[styles.strip, { transform: [{ translateX }] }]}
        >
          {letters.map((letter, index) => (
            <Animated.View
              key={`${letter}-${index}`}
              testID={index === targetIndex ? 'adedonha-letter-reel-target' : undefined}
              style={[
                styles.tile,
                index === targetIndex ? { transform: [{ scale: pulse }] } : null,
              ]}
            >
              <Text
                allowFontScaling={false}
                style={styles.tileText}
              >
                {letter}
              </Text>
            </Animated.View>
          ))}
        </Animated.View>
        <View
          testID="adedonha-letter-reel-center-frame"
          pointerEvents="none"
          style={[styles.centerFrame, { left: windowWidth / 2 - tileSize / 2 - border.focus }]}
        />
      </View>
    );
  }
);

AdedonhaLetterReel.displayName = 'AdedonhaLetterReel';

const createStyles = (activeTokens: AppTokens) => {
  const { color, font, radius, space, border } = activeTokens.semantic;
  const tileSize = space.container;
  const step = tileSize + space.sm;
  const windowWidth = REEL_VISIBLE_TILES * step - space.sm + border.focus * 2;

  return StyleSheet.create({
    window: {
      width: windowWidth,
      maxWidth: '100%',
      height: tileSize + border.focus * 2,
      overflow: 'hidden',
      alignSelf: 'center',
    },
    strip: {
      flexDirection: 'row',
      gap: space.sm,
      paddingHorizontal: border.focus,
      paddingVertical: border.focus,
    },
    tile: {
      width: tileSize,
      height: tileSize,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: color.outline,
      backgroundColor: color.surfaceContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileText: {
      fontFamily: font.title.family,
      fontSize: font.title.size,
      fontWeight: font.title.weight,
      lineHeight: font.title.lineHeight,
      color: color.onSurface,
    },
    centerFrame: {
      position: 'absolute',
      top: 0,
      width: tileSize + border.focus * 2,
      height: tileSize + border.focus * 2,
      borderRadius: radius.md + border.focus,
      borderWidth: border.focus,
      borderColor: color.action,
    },
  });
};
