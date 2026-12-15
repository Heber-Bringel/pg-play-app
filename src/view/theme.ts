import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import type { ThemePreference } from '@/model/entities/themePreference';

export type { ThemePreference };
export type ThemeMode = 'light' | 'dark';

const primitive = {
  color: {
    purple50: '#F5F3FF',
    purple100: '#EDE9FE',
    purple200: '#DDD6FE',
    purple300: '#D8B4FE',
    purple600: '#5B21B6',
    purple700: '#4C1D95',
    purple800: '#3B0764',
    purple950: '#2E1065',
    coral100: '#FFEDD5',
    coral300: '#FDBA74',
    coral700: '#C2410C',
    coral800: '#9A3412',
    coral950: '#431407',
    gold100: '#FEF9C3',
    gold400: '#FACC15',
    gold700: '#A16207',
    gold950: '#422006',
    green100: '#DCFCE7',
    green300: '#86EFAC',
    green700: '#15803D',
    green950: '#052E16',
    red100: '#FEE2E2',
    red300: '#FCA5A5',
    red700: '#B91C1C',
    red950: '#450A0A',
    orange600: '#EA580C',
    blue700: '#1D4ED8',
    pink600: '#DB2777',
    brown800: '#92400E',
    neutral0: '#FFFFFF',
    neutral50: '#FDF8FF',
    neutral100: '#F3EDF7',
    neutral200: '#E6E0E9',
    neutral300: '#CAC4D0',
    neutral400: '#938F99',
    neutral500: '#79747E',
    neutral600: '#49454F',
    neutral800: '#2B2930',
    neutral900: '#1D1B20',
    neutral950: '#141218',
    scrim: 'rgba(20, 18, 24, 0.55)',
    transparent: 'transparent',
  },
  space: {
    space4: 4,
    space8: 8,
    space12: 12,
    space16: 16,
    space24: 24,
    space32: 32,
    space48: 48,
    space56: 56,
    space64: 64,
  },
} as const;

export function createTokens(
  mode: ThemeMode = 'light',
  platformOs: string = Platform.OS
) {
  const isDark = mode === 'dark';
  const isWeb = platformOs === 'web';

  const semanticColor = {
    action: isDark ? primitive.color.purple300 : primitive.color.purple600,
    actionHover: isDark ? primitive.color.purple200 : primitive.color.purple700,
    actionPressed: isDark ? primitive.color.purple100 : primitive.color.purple800,
    onAction: isDark ? primitive.color.purple950 : primitive.color.neutral0,
    actionContainer: isDark ? primitive.color.purple800 : primitive.color.purple100,
    onActionContainer: isDark ? primitive.color.purple100 : primitive.color.purple950,
    secondary: isDark ? primitive.color.coral300 : primitive.color.coral700,
    onSecondary: isDark ? primitive.color.coral950 : primitive.color.neutral0,
    secondaryContainer: isDark ? primitive.color.coral800 : primitive.color.coral100,
    onSecondaryContainer: isDark ? primitive.color.coral100 : primitive.color.coral950,
    highlight: primitive.color.gold400,
    onHighlight: primitive.color.neutral900,
    highlightContainer: isDark ? primitive.color.gold950 : primitive.color.gold100,
    onHighlightContainer: isDark ? primitive.color.gold100 : primitive.color.neutral900,
    highlightBorder: isDark ? primitive.color.gold400 : primitive.color.gold700,
    surface: isDark ? primitive.color.neutral950 : primitive.color.neutral50,
    surfaceContainer: isDark ? primitive.color.neutral900 : primitive.color.neutral0,
    surfaceVariant: isDark ? primitive.color.neutral800 : primitive.color.neutral100,
    onSurface: isDark ? primitive.color.neutral200 : primitive.color.neutral900,
    onSurfaceMuted: isDark ? primitive.color.neutral300 : primitive.color.neutral600,
    outline: isDark ? primitive.color.neutral400 : primitive.color.neutral500,
    success: isDark ? primitive.color.green300 : primitive.color.green700,
    onSuccess: isDark ? primitive.color.green950 : primitive.color.neutral0,
    successContainer: isDark ? primitive.color.green950 : primitive.color.green100,
    onSuccessContainer: isDark ? primitive.color.green100 : primitive.color.green950,
    error: isDark ? primitive.color.red300 : primitive.color.red700,
    onError: isDark ? primitive.color.red950 : primitive.color.neutral0,
    errorContainer: isDark ? primitive.color.red950 : primitive.color.red100,
    onErrorContainer: isDark ? primitive.color.red300 : primitive.color.red950,
    focus: isDark ? primitive.color.neutral200 : primitive.color.neutral900,
    focusOffset: isDark ? primitive.color.neutral950 : primitive.color.neutral50,
    disabledBg: isDark ? primitive.color.neutral800 : primitive.color.neutral200,
    disabledText: isDark ? primitive.color.neutral400 : primitive.color.neutral600,
    scrim: primitive.color.scrim,
    transparent: primitive.color.transparent,
    canvasPaper: primitive.color.neutral50,
    canvasInk: primitive.color.neutral900,
    canvasWhite: primitive.color.neutral0,
    canvasPurple: primitive.color.purple600,
    canvasCoral: primitive.color.coral700,
    canvasOrange: primitive.color.orange600,
    canvasYellow: primitive.color.gold400,
    canvasGreen: primitive.color.green700,
    canvasBlue: primitive.color.blue700,
    canvasPink: primitive.color.pink600,
    canvasBrown: primitive.color.brown800,
  };

  const semanticSpace = {
    xs: primitive.space.space4,
    sm: primitive.space.space8,
    md: primitive.space.space16,
    lg: primitive.space.space24,
    xl: primitive.space.space32,
    '2xl': primitive.space.space48,
    container: primitive.space.space56,
    '3xl': primitive.space.space64,
  };

  const semanticRadius = {
    sm: 8,
    md: 16,
    lg: 20,
    xl: 28,
    full: 9999,
  };

  const semanticFont = {
    display: {
      family: 'PlusJakartaSans_800ExtraBold',
      size: 30,
      weight: isWeb ? ('400' as const) : ('800' as const),
      lineHeight: 36,
    },
    title: {
      family: 'PlusJakartaSans_800ExtraBold',
      size: 24,
      weight: isWeb ? ('400' as const) : ('800' as const),
      lineHeight: 32,
    },
    subtitle: {
      family: 'PlusJakartaSans_700Bold',
      size: 18,
      weight: isWeb ? ('400' as const) : ('700' as const),
      lineHeight: 24,
    },
    body: {
      family: 'PlusJakartaSans_400Regular',
      size: 16,
      weight: '400' as const,
      lineHeight: 24,
    },
    label: {
      family: 'PlusJakartaSans_700Bold',
      size: 16,
      weight: isWeb ? ('400' as const) : ('700' as const),
      lineHeight: 20,
    },
    tag: {
      family: 'PlusJakartaSans_700Bold',
      size: 14,
      weight: isWeb ? ('400' as const) : ('700' as const),
      lineHeight: 18,
    },
    caption: {
      family: 'PlusJakartaSans_700Bold',
      size: 12,
      weight: isWeb ? ('400' as const) : ('700' as const),
      lineHeight: 16,
    },
  };

  const semantic = {
    color: semanticColor,
    space: semanticSpace,
    radius: semanticRadius,
    font: semanticFont,
    border: {
      thin: 2,
      focus: 3,
    },
    icon: {
      sm: 16,
      md: 24,
      lg: 28,
    },
    typography: {
      maxScale: 1.5,
    },
    elevation: {
      none: 0,
      card: 4,
      floating: 12,
    },
    motion: {
      duration: {
        short: 150,
        medium: 300,
        long: 600,
      },
      spring: {
        spatial: { damping: 14, stiffness: 280 },
        effects: { damping: 22, stiffness: 300 },
      },
      scale: {
        rest: 1,
        pressed: 0.96,
        pressedSubtle: 0.98,
      },
      morphCeiling: semanticSpace.xl, // 32 dp — teto efetivo de pílula para shape morphing contínuo
    },
    layout: {
      maxContentWidth: 560, // 70 × 8 dp (grade de 8 pontos)
      modalMaxWidth: 448, // 56 × 8 dp (space['3xl'] * 7)
      safeBottomGap: semanticSpace.md, // 16 dp
    },
  };

  const component = {
    button: {
      bg: semantic.color.action,
      label: semantic.color.onAction,
      bgHover: semantic.color.actionHover,
      bgPressed: semantic.color.actionPressed,
      bgDisabled: semantic.color.disabledBg,
      labelDisabled: semantic.color.disabledText,
      border: {
        outlined: semantic.color.outline,
        focus: semantic.color.focus,
      },
      radius: semantic.radius.full,
      radiusPressed: semantic.radius.md,
      minHeight: semantic.space['2xl'],
      iconSize: semantic.space['2xl'],
      jumbo: {
        height: semantic.space['3xl'],
      },
      compact: {
        minHeight: semantic.space.xl + semantic.space.sm,
        paddingHorizontal: semantic.space.sm + semantic.space.xs,
        hitSlop: semantic.space.xs,
      },
    },
    input: {
      bg: semantic.color.surfaceContainer,
      text: semantic.color.onSurface,
      border: semantic.color.outline,
      borderFocus: semantic.color.action,
      borderError: semantic.color.error,
      bgError: semantic.color.errorContainer,
      radius: semantic.radius.md,
      minHeight: semantic.space.container,
    },
    card: {
      bg: semantic.color.surfaceContainer,
      bgSuccess: semantic.color.successContainer,
      bgHighlight: semantic.color.highlightContainer,
      border: semantic.color.outline,
      borderSuccess: semantic.color.success,
      borderError: semantic.color.error,
      borderHighlight: semantic.color.highlightBorder,
      borderLeader: semantic.color.highlightBorder,
      borderPressed: semantic.color.action,
      borderFocus: semantic.color.focus,
      radius: semantic.radius.xl,
      radiusPressed: semantic.radius.md,
      padding: semantic.space.lg,
      badgeSize: semantic.space.container,
    },
    chip: {
      bg: {
        default: semantic.color.surfaceContainer,
        pressed: semantic.color.surfaceVariant,
        selected: semantic.color.actionContainer,
        disabled: semantic.color.disabledBg,
      },
      border: {
        default: semantic.color.outline,
        selected: semantic.color.action,
        focus: semantic.color.focus,
        disabled: semantic.color.outline,
        error: semantic.color.error,
        success: semantic.color.success,
        secondary: semantic.color.secondary,
      },
      radius: semantic.radius.full,
      radiusPressed: semantic.radius.md,
      minHeight: semantic.space['2xl'],
      minWidth: semantic.space['3xl'],
      compact: {
        minHeight: semantic.space.xl + semantic.space.sm,
        minWidth: semantic.space['2xl'],
        paddingHorizontal: semantic.space.sm + semantic.space.xs,
        paddingVertical: semantic.space.xs,
        hitSlop: semantic.space.xs,
      },
    },
    option: {
      bg: {
        default: semantic.color.surfaceContainer,
        selected: semantic.color.actionContainer,
        disabled: semantic.color.disabledBg,
        error: semantic.color.errorContainer,
      },
      border: {
        default: semantic.color.outline,
        selected: semantic.color.action,
        focus: semantic.color.focus,
        disabled: semantic.color.outline,
        error: semantic.color.error,
        success: semantic.color.success,
      },
      radius: semantic.radius.lg,
      radiusPressed: semantic.radius.md,
      minHeight: semantic.space.container,
    },
    tag: {
      neutral: {
        bg: semantic.color.surfaceVariant,
        border: semantic.color.outline,
        text: semantic.color.onSurface,
      },
      action: {
        bg: semantic.color.actionContainer,
        border: semantic.color.action,
        text: semantic.color.onActionContainer,
      },
      secondary: {
        bg: semantic.color.secondaryContainer,
        border: semantic.color.secondary,
        text: semantic.color.onSecondaryContainer,
      },
      success: {
        bg: semantic.color.successContainer,
        border: semantic.color.success,
        text: semantic.color.onSuccessContainer,
      },
      error: {
        bg: semantic.color.errorContainer,
        border: semantic.color.error,
        text: semantic.color.onErrorContainer,
      },
      highlight: {
        bg: semantic.color.highlightContainer,
        border: semantic.color.highlightBorder,
        text: semantic.color.onHighlightContainer,
      },
      radius: semantic.radius.full,
    },
    banner: {
      info: {
        bg: semantic.color.actionContainer,
        border: semantic.color.action,
        text: semantic.color.onActionContainer,
      },
      success: {
        bg: semantic.color.successContainer,
        border: semantic.color.success,
        text: semantic.color.onSuccessContainer,
      },
      warning: {
        bg: semantic.color.secondaryContainer,
        border: semantic.color.secondary,
        text: semantic.color.onSecondaryContainer,
      },
      error: {
        bg: semantic.color.errorContainer,
        border: semantic.color.error,
        text: semantic.color.onErrorContainer,
      },
      radius: semantic.radius.lg,
    },
    timer: {
      bg: {
        normal: semantic.color.highlight,
        critical: semantic.color.error,
        calm: semantic.color.action,
      },
      text: {
        normal: semantic.color.onHighlight,
        critical: semantic.color.onError,
      },
      radius: {
        normal: semantic.radius.full,
        critical: semantic.radius.md,
      },
    },
    quiz: {
      option: {
        bg: semantic.color.surfaceContainer,
        border: semantic.color.outline,
        radius: semantic.radius.lg,
        radiusPressed: semantic.radius.md,
        correct: {
          bg: semantic.color.success,
        },
        wrong: {
          bg: semantic.color.error,
        },
        minHeight: semantic.space.container,
      },
    },
    key: {
      size: semantic.space['2xl'],
      radius: semantic.radius.md,
      radiusPressed: semantic.radius.sm,
      hit: {
        bg: semantic.color.success,
      },
      miss: {
        bg: semantic.color.errorContainer,
      },
    },
    canvas: {
      paperBg: semantic.color.canvasPaper,
      border: semantic.color.outline,
      radius: semantic.radius.lg,
      minHeight: semantic.space['3xl'] * 5,
      logicalWidth: 900,
      logicalHeight: 1200,
      resizeHandle: {
        minHeight: semantic.space['2xl'],
        barWidth: semantic.space['2xl'],
        barHeight: semantic.space.xs,
        barRadius: semantic.radius.full,
        barColor: semantic.color.outline,
        barActiveColor: semantic.color.action,
        bg: semantic.color.surfaceVariant,
        bgActive: semantic.color.actionContainer,
        border: semantic.color.outline,
        borderActive: semantic.color.action,
        step: semantic.space.lg * 2,
      },
      pen: {
        ink: semantic.color.canvasInk,
        white: semantic.color.canvasWhite,
        coral: semantic.color.canvasCoral,
        orange: semantic.color.canvasOrange,
        yellow: semantic.color.canvasYellow,
        green: semantic.color.canvasGreen,
        blue: semantic.color.canvasBlue,
        purple: semantic.color.canvasPurple,
        pink: semantic.color.canvasPink,
        brown: semantic.color.canvasBrown,
        onPen: semantic.color.canvasPaper,
        onPenLight: semantic.color.canvasInk,
      },
      stroke: {
        thin: semantic.space.xs,
        medium: semantic.space.sm,
        thick: semantic.space.xs * 3,
        xthick: semantic.space.md,
      },
      tool: {
        size: semantic.space['2xl'],
        radius: semantic.radius.full,
        radiusSelected: semantic.radius.md,
        border: {
          default: semantic.color.outline,
          selected: semantic.color.action,
          focus: semantic.color.focus,
        },
      },
    },
    guessFeed: {
      maxHeight: semantic.space['3xl'] * 3,
      bg: semantic.color.surfaceContainer,
      border: semantic.color.outline,
      radius: semantic.radius.lg,
      padding: semantic.space.sm,
      gap: semantic.space.sm,
      bubble: {
        commonBg: semantic.color.surfaceVariant,
        commonBorder: semantic.color.outline,
        commonText: semantic.color.onSurface,
        commonAuthor: semantic.color.onSurfaceMuted,
        ownBg: semantic.color.actionContainer,
        ownBorder: semantic.color.action,
        ownText: semantic.color.onActionContainer,
        ownAuthor: semantic.color.onActionContainer,
        successBg: semantic.color.successContainer,
        successBorder: semantic.color.success,
        successText: semantic.color.onSuccessContainer,
        warningBg: semantic.color.secondaryContainer,
        warningBorder: semantic.color.secondary,
        warningText: semantic.color.onSecondaryContainer,
        radius: semantic.radius.md,
      },
    },
    navBar: {
      bg: semantic.color.surfaceContainer,
      borderTop: semantic.color.outline,
      indicatorBg: semantic.color.actionContainer,
      activeIcon: semantic.color.onActionContainer,
      activeLabel: semantic.color.onSurface,
      inactiveIcon: semantic.color.onSurfaceMuted,
      inactiveLabel: semantic.color.onSurfaceMuted,
      indicatorWidth: semantic.space.container,
      indicatorHeight: semantic.space.xl,
      itemMinHeight: semantic.space['2xl'],
      radius: semantic.radius.full,
      borderWidth: 1,
    },
    podium: {
      firstBg: semantic.color.highlightContainer,
      firstText: semantic.color.onHighlightContainer,
      firstBadgeBg: semantic.color.highlight,
      firstBadgeText: semantic.color.onHighlight,
      secondBg: semantic.color.actionContainer,
      secondText: semantic.color.onActionContainer,
      secondBadgeBg: semantic.color.action,
      secondBadgeText: semantic.color.onAction,
      thirdBg: semantic.color.secondaryContainer,
      thirdText: semantic.color.onSecondaryContainer,
      thirdBadgeBg: semantic.color.secondary,
      thirdBadgeText: semantic.color.onSecondary,
      firstMinHeight: 192,
      secondMinHeight: 152,
      thirdMinHeight: 128,
      firstBadgeSize: 42,
      badgeSize: 34,
      radiusFirst: semantic.radius.xl,
      radiusOther: semantic.radius.lg,
    },
    rankBadge: {
      size: semantic.space.xl + semantic.space.md, // 48 dp — linhas do Placar
      sizeCompact: semantic.space.xl + semantic.space.sm, // 40 dp — listas dos jogos
      otherBg: semantic.color.surfaceVariant,
      otherText: semantic.color.onSurface,
      // Shape Library M3 Expressive: r(θ) = R · (1 + amplitude · cos(lobes · θ))
      shapes: {
        first: { lobes: 8, amplitude: 0.1 }, // Sunny
        second: { lobes: 6, amplitude: 0.07 }, // Cookie
        third: { lobes: 4, amplitude: 0.12 }, // Clover
      },
      entryScale: 0.6,
      entryRotationDeg: -45,
      staggerStep: semantic.motion.duration.short / 2, // 75 ms entre posições
    },
    rankBar: {
      height: semantic.space.sm, // 8 dp
      radius: semantic.radius.full,
      track: semantic.color.surfaceVariant,
      firstFill: semantic.color.highlightBorder,
      secondFill: semantic.color.action,
      thirdFill: semantic.color.secondary,
      otherFill: semantic.color.outline,
    },
    splash: {
      bg: isDark ? semantic.color.surface : semantic.color.action,
      accentShapeTop: isDark
        ? semantic.color.actionContainer
        : semantic.color.actionHover,
      accentShapeBottom: isDark
        ? semantic.color.actionContainer
        : semantic.color.actionPressed,
      emblemBg: semantic.color.surfaceContainer,
      emblemBorder: isDark
        ? semantic.color.action
        : semantic.color.transparent,
      emblemIcon: semantic.color.action,
      emblemIconSize: 52,
      titleColor: isDark ? semantic.color.onSurface : semantic.color.onAction,
      subtitleColor: isDark
        ? semantic.color.onSurfaceMuted
        : semantic.color.onAction,
      dotActive: semantic.color.highlight,
      dotInactive: isDark
        ? semantic.color.surfaceVariant
        : semantic.color.actionContainer,
      emblemSize: 104,
      emblemRadius: 32,
      haloSize: 210,
      stageWidth: 260,
      stageHeight: 192,
      ambientTopSize: 260,
      ambientTopRadius: 96,
      ambientTopOffsetY: -70,
      ambientTopOffsetX: -80,
      ambientBottomSize: 280,
      ambientBottomRadius: 140,
      ambientBottomOffsetX: -95,
      ambientBottomOffsetY: -66,
      orbitalLarge: 52,
      orbitalMedium: 48,
      orbitalSmall: 34,
      orbitalRadiusLarge: 18,
      orbitalRadiusSmall: 12,
      orbitalTrophyTop: 8,
      orbitalTrophyLeft: 10,
      orbitalGroupTop: 20,
      orbitalGroupRight: 12,
      orbitalSparkleBottom: 16,
      orbitalSparkleRight: 24,
      orbitalSparkleBg: semantic.color.actionContainer,
      orbitalSparkleIcon: semantic.color.onActionContainer,
      titleSize: 40,
      titleLineHeight: 46,
      displayDuration: 2000,
      orbitDelay: 350,
      subtitleDelay: 800,
      fadeOutStart: 1700,
      dotActiveWidth: 24,
      dotSize: 8,
    },
    backgroundPattern: {
      strokeColor: semantic.color.onSurface,
      opacity: isDark ? 0.065 : 0.055,
      strokeWidth: 1.25,
      tileSize: 200,
      baseTileSize: 260,
      patternSize: 400,
    },
  };

  return {
    mode,
    semantic,
    component,
  };
}

export type AppTokens = ReturnType<typeof createTokens>;

export const tokens = createTokens('light');
export const darkTokens = createTokens('dark');

type ThemeOverrideSetter = (mode: ThemeMode | null) => void;

type ThemePreferenceContextValue = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

type SoundPreferenceContextValue = {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSoundEnabled: () => void;
};

const ThemeModeContext = createContext<ThemeMode | null>(null);
const ThemeOverrideSetterContext = createContext<ThemeOverrideSetter | null>(
  null
);
const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(
  null
);
const SoundPreferenceContext = createContext<SoundPreferenceContextValue | null>(
  null
);

export type ThemeProviderProps = {
  mode?: ThemeMode;
  preference?: ThemePreference;
  onChangePreference?: (preference: ThemePreference) => void;
  soundEnabled?: boolean;
  onChangeSoundEnabled?: (enabled: boolean) => void;
  children: React.ReactNode;
};

export const ThemeProvider = ({
  mode,
  preference,
  onChangePreference,
  soundEnabled,
  onChangeSoundEnabled,
  children,
}: ThemeProviderProps) => {
  const systemScheme = useColorScheme();
  const parentMode = useContext(ThemeModeContext);
  const parentOverrideSetter = useContext(ThemeOverrideSetterContext);
  const [overrideMode, setOverrideMode] = useState<ThemeMode | null>(null);
  const [internalPreference, setInternalPreference] =
    useState<ThemePreference>(preference ?? 'auto');
  const [internalSoundEnabled, setInternalSoundEnabled] = useState<boolean>(
    soundEnabled ?? true
  );

  const activePreference: ThemePreference = preference ?? internalPreference;
  const activeSoundEnabled: boolean = soundEnabled ?? internalSoundEnabled;

  const handleSetPreference = useCallback(
    (next: ThemePreference) => {
      setInternalPreference(next);
      onChangePreference?.(next);
    },
    [onChangePreference]
  );

  const handleSetSoundEnabled = useCallback(
    (next: boolean) => {
      setInternalSoundEnabled(next);
      onChangeSoundEnabled?.(next);
    },
    [onChangeSoundEnabled]
  );

  const handleToggleSoundEnabled = useCallback(() => {
    handleSetSoundEnabled(!activeSoundEnabled);
  }, [activeSoundEnabled, handleSetSoundEnabled]);

  const preferenceContextValue = useMemo<ThemePreferenceContextValue>(
    () => ({
      preference: activePreference,
      setPreference: handleSetPreference,
    }),
    [activePreference, handleSetPreference]
  );

  const soundContextValue = useMemo<SoundPreferenceContextValue>(
    () => ({
      soundEnabled: activeSoundEnabled,
      setSoundEnabled: handleSetSoundEnabled,
      toggleSoundEnabled: handleToggleSoundEnabled,
    }),
    [activeSoundEnabled, handleSetSoundEnabled, handleToggleSoundEnabled]
  );

  const isRootAutoProvider = parentMode === null && mode === undefined;
  const preferenceMode: ThemeMode | null =
    isRootAutoProvider && activePreference !== 'auto'
      ? activePreference
      : null;

  const resolvedMode: ThemeMode =
    mode ??
    parentMode ??
    (isRootAutoProvider ? overrideMode : null) ??
    preferenceMode ??
    (systemScheme === 'dark' ? 'dark' : 'light');

  const modeElement = React.createElement(
    ThemeModeContext.Provider,
    { value: resolvedMode },
    children
  );

  if (isRootAutoProvider && parentOverrideSetter === null) {
    return React.createElement(
      ThemePreferenceContext.Provider,
      { value: preferenceContextValue },
      React.createElement(
        SoundPreferenceContext.Provider,
        { value: soundContextValue },
        React.createElement(
          ThemeOverrideSetterContext.Provider,
          { value: setOverrideMode },
          modeElement
        )
      )
    );
  }

  return modeElement;
};

export function useTheme(overrideMode?: ThemeMode): AppTokens {
  const systemScheme = useColorScheme();
  const contextMode = useContext(ThemeModeContext);
  const resolvedMode: ThemeMode =
    overrideMode ?? contextMode ?? (systemScheme === 'dark' ? 'dark' : 'light');

  return useMemo(
    () => (resolvedMode === 'dark' ? darkTokens : tokens),
    [resolvedMode]
  );
}

export function useThemePreference(): ThemePreferenceContextValue {
  const context = useContext(ThemePreferenceContext);
  return useMemo(
    () =>
      context ?? {
        preference: 'auto',
        setPreference: () => {},
      },
    [context]
  );
}

export function useSoundPreference(): SoundPreferenceContextValue {
  const context = useContext(SoundPreferenceContext);
  return useMemo(
    () =>
      context ?? {
        soundEnabled: true,
        setSoundEnabled: () => {},
        toggleSoundEnabled: () => {},
      },
    [context]
  );
}

export function useThemeOverride(mode: ThemeMode | null): void {
  const setOverrideMode = useContext(ThemeOverrideSetterContext);

  useEffect(() => {
    if (!setOverrideMode) return;
    setOverrideMode(mode);
  }, [mode, setOverrideMode]);

  useEffect(() => {
    if (!setOverrideMode) return;
    return () => {
      setOverrideMode(null);
    };
  }, [setOverrideMode]);
}

export const {
  color,
  space,
  radius,
  font,
  border,
  icon,
  typography,
  elevation,
  motion,
  layout,
} = tokens.semantic;

export const {
  button,
  input,
  card,
  chip,
  option,
  tag,
  banner,
  timer,
  quiz,
  key,
  canvas,
  guessFeed,
  navBar,
  podium,
  rankBadge,
  rankBar,
  splash,
  backgroundPattern,
} = tokens.component;
