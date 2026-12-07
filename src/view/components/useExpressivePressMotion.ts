import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable } from 'react-native';
import { useReduceMotion } from '@/view/components/useReduceMotion';
import { useTheme, type ThemeMode } from '@/view/theme';

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ExpressivePressMotionOptions = {
  restRadius: number;
  pressedRadius: number;
  pressedScale?: number;
  disabled?: boolean;
  reduceMotion?: boolean;
  themeMode?: ThemeMode;
};

export type ExpressivePressMotionResult = {
  pressed: boolean;
  scale: Animated.Value;
  borderRadius: number | Animated.AnimatedInterpolation<number>;
  onPressIn: () => void;
  onPressOut: () => void;
};

export const useExpressivePressMotion = ({
  restRadius,
  pressedRadius,
  pressedScale,
  disabled = false,
  reduceMotion,
  themeMode,
}: ExpressivePressMotionOptions): ExpressivePressMotionResult => {
  const activeTokens = useTheme(themeMode);
  const { motion } = activeTokens.semantic;
  const systemReduceMotion = useReduceMotion();
  const shouldReduceMotion = reduceMotion ?? systemReduceMotion;
  const targetPressedScale = pressedScale ?? motion.scale.pressed;

  const [pressed, setPressed] = useState(false);
  const scaleAnim = useRef(new Animated.Value(motion.scale.rest)).current;
  const shapeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
  const shapeAnimationRef = useRef<Animated.CompositeAnimation | null>(null);

  const stopAnimations = useCallback(() => {
    scaleAnimationRef.current?.stop();
    scaleAnimationRef.current = null;
    shapeAnimationRef.current?.stop();
    shapeAnimationRef.current = null;
  }, []);

  useEffect(() => stopAnimations, [stopAnimations]);

  const animateTo = useCallback(
    (nextPressed: boolean) => {
      stopAnimations();

      if (shouldReduceMotion) {
        scaleAnim.setValue(motion.scale.rest);
        shapeAnim.setValue(nextPressed ? 1 : 0);
        return;
      }

      const scaleAnimation = Animated.spring(scaleAnim, {
        toValue: nextPressed ? targetPressedScale : motion.scale.rest,
        damping: motion.spring.spatial.damping,
        stiffness: motion.spring.spatial.stiffness,
        useNativeDriver: true,
      });
      scaleAnimationRef.current = scaleAnimation;
      scaleAnimation.start();

      if (restRadius !== pressedRadius) {
        const shapeAnimation = Animated.timing(shapeAnim, {
          toValue: nextPressed ? 1 : 0,
          duration: motion.duration.short,
          useNativeDriver: false,
        });
        shapeAnimationRef.current = shapeAnimation;
        shapeAnimation.start();
      } else {
        shapeAnim.setValue(nextPressed ? 1 : 0);
      }
    },
    [
      motion.duration.short,
      motion.scale.rest,
      motion.spring.spatial.damping,
      motion.spring.spatial.stiffness,
      pressedRadius,
      restRadius,
      scaleAnim,
      shapeAnim,
      shouldReduceMotion,
      stopAnimations,
      targetPressedScale,
    ]
  );

  useEffect(() => {
    if (!disabled) return;
    stopAnimations();
    setPressed(false);
    scaleAnim.setValue(motion.scale.rest);
    shapeAnim.setValue(0);
  }, [disabled, motion.scale.rest, scaleAnim, shapeAnim, stopAnimations]);

  const onPressIn = useCallback(() => {
    if (disabled) return;
    animateTo(true);
    setPressed(true);
  }, [animateTo, disabled]);

  const onPressOut = useCallback(() => {
    animateTo(false);
    setPressed(false);
  }, [animateTo]);

  const borderRadius = useMemo<number | Animated.AnimatedInterpolation<number>>(() => {
    if (shouldReduceMotion || restRadius === pressedRadius) {
      return pressed ? pressedRadius : restRadius;
    }

    if (restRadius > motion.morphCeiling) {
      return shapeAnim.interpolate({
        inputRange: [0, 0.01, 1],
        outputRange: [restRadius, motion.morphCeiling, pressedRadius],
        extrapolate: 'clamp',
      });
    }

    return shapeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [restRadius, pressedRadius],
      extrapolate: 'clamp',
    });
  }, [
    motion.morphCeiling,
    pressed,
    pressedRadius,
    restRadius,
    shapeAnim,
    shouldReduceMotion,
  ]);

  return {
    pressed,
    scale: scaleAnim,
    borderRadius,
    onPressIn,
    onPressOut,
  };
};
