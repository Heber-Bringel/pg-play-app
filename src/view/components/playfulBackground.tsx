import React, { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Ellipse, Path, Rect, Svg } from 'react-native-svg';
import { useTheme, type ThemeMode } from '@/view/theme';

export type PlayfulBackgroundProps = {
  themeMode?: ThemeMode;
  testID?: string;
};

export const PlayfulBackground = memo(
  ({ themeMode, testID = 'playful-background' }: PlayfulBackgroundProps) => {
    const activeTokens = useTheme(themeMode);
    const pattern = activeTokens.component.backgroundPattern;
    const styles = useMemo(() => createStyles(), []);

    return (
      <Svg
        testID={testID}
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        width="100%"
        height="100%"
        viewBox={pattern.viewBox}
        preserveAspectRatio="xMidYMid slice"
        style={styles.layer}
      >
        {/* Bolha orgânica suave no canto superior direito */}
        <Path
          d="M 276 -28 C 350 -42 426 16 426 98 C 426 166 364 196 306 168 C 254 142 224 62 246 8 C 254 -12 264 -24 276 -28 Z"
          fill={pattern.primaryColor}
          fillOpacity={pattern.primaryOpacity}
        />

        {/* Anel geométrico sutil no topo esquerdo */}
        <Ellipse
          cx="46"
          cy="112"
          rx="58"
          ry="44"
          transform="rotate(-18 46 112)"
          fill="none"
          stroke={pattern.outlineColor}
          strokeOpacity={pattern.strokeOpacity}
          strokeWidth={pattern.strokeWidth}
        />

        {/* Estrela arredondada de 4 pontas M3 Expressive (topo esquerdo) */}
        <Path
          d="M 74 34 Q 78 58 102 62 Q 78 66 74 90 Q 70 66 46 62 Q 70 58 74 34 Z"
          fill={pattern.highlightColor}
          fillOpacity={pattern.highlightOpacity}
        />

        {/* Elipse sutil próxima à borda superior esquerda */}
        <Ellipse
          cx="18"
          cy="248"
          rx="26"
          ry="26"
          fill={pattern.secondaryColor}
          fillOpacity={pattern.secondaryOpacity}
        />

        {/* Pílula inclinada na borda direita intermediária */}
        <Rect
          x="336"
          y="336"
          width="96"
          height="56"
          rx="28"
          transform="rotate(-24 384 364)"
          fill={pattern.secondaryColor}
          fillOpacity={pattern.secondaryOpacity}
        />

        {/* Forma orgânica suave na base esquerda */}
        <Path
          d="M -42 664 C 24 636 106 672 128 738 C 148 796 104 868 24 868 C -46 868 -74 794 -66 724 C -62 694 -54 674 -42 664 Z"
          fill={pattern.secondaryColor}
          fillOpacity={pattern.secondaryOpacity}
        />

        {/* Arco sutil em contorno no canto inferior direito */}
        <Path
          d="M 284 854 C 292 786 346 744 416 752"
          fill="none"
          stroke={pattern.outlineColor}
          strokeOpacity={pattern.strokeOpacity}
          strokeWidth={pattern.strokeWidth}
          strokeLinecap="round"
        />

        {/* Estrela arredondada de 4 pontas M3 Expressive (base direita) */}
        <Path
          d="M 342 674 Q 348 704 378 710 Q 348 716 342 746 Q 336 716 306 710 Q 336 704 342 674 Z"
          fill={pattern.primaryColor}
          fillOpacity={pattern.primaryOpacity}
        />

        {/* Elipse sutil na base direita */}
        <Ellipse
          cx="374"
          cy="792"
          rx="30"
          ry="22"
          transform="rotate(20 374 792)"
          fill={pattern.highlightColor}
          fillOpacity={pattern.highlightOpacity}
        />
      </Svg>
    );
  }
);

const createStyles = () =>
  StyleSheet.create({
    layer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
  });
