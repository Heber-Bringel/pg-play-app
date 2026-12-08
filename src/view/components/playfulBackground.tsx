import React, { memo, useMemo } from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type ViewStyle,
} from 'react-native';
import { useTheme, type ThemeMode } from '@/view/theme';

export type PlayfulBackgroundProps = {
  themeMode?: ThemeMode;
  testID?: string;
};

type WebPatternStyle = ViewStyle & {
  backgroundImage?: string;
  backgroundRepeat?: string;
  backgroundSize?: string;
};

/* eslint-disable @typescript-eslint/no-require-imports */
const DOODLE_TILE_SOURCE =
  require('../../../assets/images/playful-doodle-tile.png') as ImageSourcePropType;
/* eslint-enable @typescript-eslint/no-require-imports */

const buildWebDoodleSvgDataUri = (
  strokeColor: string,
  opacity: number,
  strokeWidth: number,
  tileSize: number,
  baseTileSize: number,
  patternSize: number
): string => {
  const scale = tileSize / baseTileSize;
  const sw = (strokeWidth / scale).toFixed(3);
  const s = `fill="none" stroke="${strokeColor}" stroke-opacity="${opacity}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const d = `fill="${strokeColor}" fill-opacity="${opacity}" stroke="none"`;

  const tileInner = [
    `<g transform="translate(18 14) rotate(-14)"><rect x="0" y="14" width="12" height="12" rx="2" ${s}/><rect x="12" y="14" width="12" height="12" rx="2" ${s}/><rect x="24" y="14" width="12" height="12" rx="2" ${s}/><rect x="12" y="2" width="12" height="12" rx="2" ${s}/><rect x="12" y="26" width="12" height="12" rx="2" ${s}/><path d="M5 22 L7 17 L9 22 M5.6 20.5 H8.4" ${s}/><path d="M16 18 L20 22 M20 18 L16 22" ${s}/></g>`,
    `<g transform="translate(98 16) rotate(16)"><rect x="0" y="0" width="24" height="24" rx="5" ${s}/><circle cx="6.5" cy="6.5" r="1.7" ${d}/><circle cx="17.5" cy="6.5" r="1.7" ${d}/><circle cx="12" cy="12" r="1.7" ${d}/><circle cx="6.5" cy="17.5" r="1.7" ${d}/><circle cx="17.5" cy="17.5" r="1.7" ${d}/></g>`,
    `<g transform="translate(166 12) rotate(-10)"><circle cx="15" cy="18" r="12" ${s}/><path d="M12 3 H18 M15 3 V6 M23 9 L25 7 M15 18 V12 M15 18 L20 20" ${s}/></g>`,
    `<g transform="translate(220 22) rotate(14)"><path d="M13 0 L2 14 H11 L9 26 L21 11 H12 Z" ${s}/></g>`,
    `<g transform="translate(66 72) rotate(-12)"><path d="M12 6 C7 6 4 9.5 4 13.5 C4 16.5 6 18.5 7.5 20.5 V23 H16.5 V20.5 C18 18.5 20 16.5 20 13.5 C20 9.5 17 6 12 6 Z" ${s}/><path d="M9 26 H15 M12 1 V3 M2 13 H0 M24 13 H22 M4 4 L5.5 5.5 M20 4 L18.5 5.5" ${s}/></g>`,
    `<g transform="translate(134 68) rotate(11)"><path d="M2 20 L4 6 L11 13 L16 3 L21 13 L28 6 L30 20 Z" ${s}/><path d="M3 23 H29" ${s}/></g>`,
    `<g transform="translate(206 78) rotate(32)"><path d="M4 0 H12 V24 L8 31 L4 24 Z M4 6 H12 M4 24 H12" ${s}/></g>`,
    `<g transform="translate(14 106) rotate(-18)"><path d="M16 3 C9.5 3.5 5 9 5 15.5 C5 22.5 10.5 28 17.5 28 C21.5 28 25 26 27 23 C22 23.5 16.5 20 15.5 14 C14.8 9.8 15 6 16 3 Z" ${s}/></g>`,
    `<g transform="translate(106 130) rotate(-16)"><circle cx="11" cy="11" r="9" ${s}/><path d="M18 18 L27 27" ${s}/><path d="M8 8 C9.5 6.5 12 6.5 13.5 7.5" ${s}/></g>`,
    `<g transform="translate(168 128) rotate(8)"><path d="M4 4 H28 C30.5 4 32 5.5 32 8 V20 C32 22.5 30.5 24 28 24 H13 L6 30 V24 H4 C1.5 24 0 22.5 0 20 V8 C0 5.5 1.5 4 4 4 Z" ${s}/><circle cx="11" cy="12" r="1.4" ${d}/><circle cx="21" cy="12" r="1.4" ${d}/><path d="M11 17 C13.5 19.5 18.5 19.5 21 17" ${s}/></g>`,
    `<g transform="translate(22 178) rotate(-10)"><path d="M7 4 H23 V12 C23 16.5 19.5 20 15 20 C10.5 20 7 16.5 7 12 Z" ${s}/><path d="M7 6 H2 C2 11 4.5 13.5 7 13.5 M23 6 H28 C28 11 25.5 13.5 23 13.5 M15 20 V26 M9 26 H21" ${s}/></g>`,
    `<g transform="translate(96 196) rotate(12)"><path d="M2 5 C6 3 12 4 15 7 C18 4 24 3 28 5 V23 C24 21 18 22 15 25 C12 22 6 21 2 23 Z M15 7 V25" ${s}/><path d="M6 10 L11 10.5 M6 15 L11 15.5 M19 10.5 L24 10 M19 15.5 L24 15" ${s}/></g>`,
    `<g transform="translate(174 188) rotate(-14)"><path d="M13 24 C5 18.5 1 13.5 1 8 C1 4.2 4 1.5 7.5 1.5 C10 1.5 12 3 13 5 C14 3 16 1.5 18.5 1.5 C22 1.5 25 4.2 25 8 C25 13.5 21 18.5 13 24 Z" ${s}/></g>`,
    `<g transform="translate(216 206) rotate(18)"><path d="M7 4 H23 C27 4 30 8 30 14 C30 19 27 22 24 22 C22 22 20 19 18 19 H12 C10 19 8 22 6 22 C3 22 0 19 0 14 C0 8 3 4 7 4 Z" ${s}/><path d="M7 9 V14 M4.5 11.5 H9.5" ${s}/><circle cx="21" cy="10" r="1.4" ${d}/><circle cx="24.5" cy="13" r="1.4" ${d}/></g>`,
    `<g transform="translate(52 146) rotate(12)"><path d="M2 0 H16 M2 20 H16 M4 0 C4 6 9 8 9 10 C9 12 4 14 4 20 M14 0 C14 6 9 8 9 10 C9 12 14 14 14 20" ${s}/></g>`,
    `<g transform="translate(138 158) rotate(-14)"><rect x="0" y="3" width="14" height="19" rx="2.5" ${s}/><rect x="7" y="0" width="14" height="19" rx="2.5" ${s}/><path d="M14 7 L17 10 L14 13 L11 10 Z" ${s}/></g>`,
    `<g transform="translate(152 14) rotate(10)"><path d="M2 5 C2 2 4.5 0 7.5 0 C10.5 0 12.5 2 12.5 4.5 C12.5 7 8 8 8 11.5" ${s}/><circle cx="8" cy="15.5" r="1.3" ${d}/></g>`,
    `<g transform="translate(4 226) rotate(-8)"><path d="M2 4 C7 2 13 2 18 4 V11 C18 16 14 20 10 20 C6 20 2 16 2 11 Z" ${s}/><path d="M6 9 H8 M12 9 H14 M7 14 C8.5 15.5 11.5 15.5 13 14" ${s}/></g>`,
    `<path d="M62 20 Q63 26 69 27 Q63 28 62 34 Q61 28 55 27 Q61 26 62 20 Z" ${s}/>`,
    `<path d="M148 222 Q149 228 155 229 Q149 230 148 236 Q147 230 141 229 Q147 228 148 222 Z" ${s}/>`,
    `<path d="M242 138 Q243 143 248 144 Q243 145 242 150 Q241 145 236 144 Q241 143 242 138 Z" ${s}/>`,
    `<path d="M78 134 L86 142 M86 134 L78 142" ${s}/>`,
    `<path d="M188 54 L196 54 M192 50 L192 58" ${s}/>`,
    `<path d="M54 240 L62 248 M62 240 L54 248" ${s}/>`,
    `<path d="M134 114 L140 120 L134 126 L128 120 Z" ${s}/>`,
    `<path d="M114 54 L120 54 M117 51 L117 57" ${s}/>`,
    `<path d="M210 156 L216 162 M216 156 L210 162" ${s}/>`,
    `<circle cx="46" cy="86" r="2.2" ${s}/>`,
    `<circle cx="152" cy="48" r="2.2" ${s}/>`,
    `<circle cx="246" cy="58" r="2" ${d}/>`,
    `<circle cx="18" cy="158" r="2" ${d}/>`,
    `<circle cx="88" cy="174" r="2.3" ${s}/>`,
    `<circle cx="194" cy="244" r="2.2" ${d}/>`,
    `<circle cx="238" cy="182" r="2" ${d}/>`,
    `<circle cx="122" cy="184" r="2.1" ${d}/>`,
    `<circle cx="76" cy="224" r="2.1" ${s}/>`,
    `<circle cx="236" cy="108" r="2.1" ${d}/>`,
    `<circle cx="24" cy="64" r="2.1" ${d}/>`,
  ].join('');

  const tiles: string[] = [];
  for (let row = -1; row <= 2; row += 1) {
    const offsetX = row % 2 !== 0 ? -tileSize * 0.5 : 0;
    for (let col = -1; col <= 3; col += 1) {
      const x = (col * tileSize + offsetX).toFixed(1);
      const y = (row * tileSize).toFixed(1);
      tiles.push(
        `<g transform="translate(${x} ${y}) scale(${scale.toFixed(6)})">${tileInner}</g>`
      );
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${patternSize}" height="${patternSize}" viewBox="0 0 ${patternSize} ${patternSize}">${tiles.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

export const PlayfulBackground = memo(
  ({ themeMode, testID = 'playful-background' }: PlayfulBackgroundProps) => {
    const activeTokens = useTheme(themeMode);
    const pattern = activeTokens.component.backgroundPattern;
    const styles = useMemo(() => createStyles(), []);

    const webPatternStyle = useMemo<WebPatternStyle>(() => {
      if (Platform.OS !== 'web') return {};
      return {
        backgroundImage: buildWebDoodleSvgDataUri(
          pattern.strokeColor,
          pattern.opacity,
          pattern.strokeWidth,
          pattern.tileSize,
          pattern.baseTileSize,
          pattern.patternSize
        ),
        backgroundRepeat: 'repeat',
        backgroundSize: `${pattern.patternSize}px ${pattern.patternSize}px`,
      };
    }, [
      pattern.baseTileSize,
      pattern.opacity,
      pattern.patternSize,
      pattern.strokeColor,
      pattern.strokeWidth,
      pattern.tileSize,
    ]);

    if (Platform.OS === 'web') {
      return (
        <View
          testID={testID}
          pointerEvents="none"
          aria-hidden
          style={[styles.layer, webPatternStyle]}
        />
      );
    }

    return (
      <Image
        testID={testID}
        source={DOODLE_TILE_SOURCE}
        resizeMode="repeat"
        fadeDuration={0}
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.layer,
          styles.imageFill,
          {
            tintColor: pattern.strokeColor,
            opacity: pattern.opacity,
          },
        ]}
      />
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
    imageFill: {
      width: '100%',
      height: '100%',
    },
  });
