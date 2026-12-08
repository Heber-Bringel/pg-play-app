import React, { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Circle, G, Path, Rect, Svg } from 'react-native-svg';
import { useTheme, type ThemeMode } from '@/view/theme';

export type PlayfulBackgroundProps = {
  themeMode?: ThemeMode;
  testID?: string;
};

type DoodleTileProps = {
  strokeColor: string;
  opacity: number;
  strokeWidth: number;
};

const DoodleTile = memo(
  ({ strokeColor, opacity, strokeWidth }: DoodleTileProps) => {
    const strokeProps = {
      fill: 'none' as const,
      stroke: strokeColor,
      strokeOpacity: opacity,
      strokeWidth,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
    };
    const dotProps = {
      fill: strokeColor,
      fillOpacity: opacity,
    };

    return (
      <>
        {/* 1. Grade de palavras cruzadas (Forca / Adedonha) */}
        <G x={18} y={14} rotation={-14}>
          <Rect x={0} y={14} width={12} height={12} rx={2} {...strokeProps} />
          <Rect x={12} y={14} width={12} height={12} rx={2} {...strokeProps} />
          <Rect x={24} y={14} width={12} height={12} rx={2} {...strokeProps} />
          <Rect x={12} y={2} width={12} height={12} rx={2} {...strokeProps} />
          <Rect x={12} y={26} width={12} height={12} rx={2} {...strokeProps} />
          <Path d="M5 22 L7 17 L9 22 M5.6 20.5 H8.4" {...strokeProps} />
          <Path d="M16 18 L20 22 M20 18 L16 22" {...strokeProps} />
        </G>

        {/* 2. Dado D6 */}
        <G x={98} y={16} rotation={16}>
          <Rect x={0} y={0} width={24} height={24} rx={5} {...strokeProps} />
          <Circle cx={6.5} cy={6.5} r={1.7} {...dotProps} />
          <Circle cx={17.5} cy={6.5} r={1.7} {...dotProps} />
          <Circle cx={12} cy={12} r={1.7} {...dotProps} />
          <Circle cx={6.5} cy={17.5} r={1.7} {...dotProps} />
          <Circle cx={17.5} cy={17.5} r={1.7} {...dotProps} />
        </G>

        {/* 3. Cronômetro (Mímica / Quiz / Desenho) */}
        <G x={166} y={12} rotation={-10}>
          <Circle cx={15} cy={18} r={12} {...strokeProps} />
          <Path
            d="M12 3 H18 M15 3 V6 M23 9 L25 7 M15 18 V12 M15 18 L20 20"
            {...strokeProps}
          />
        </G>

        {/* 4. Raio (Quiz Relâmpago) */}
        <G x={220} y={22} rotation={14}>
          <Path d="M13 0 L2 14 H11 L9 26 L21 11 H12 Z" {...strokeProps} />
        </G>

        {/* 5. Lâmpada de ideia */}
        <G x={66} y={72} rotation={-12}>
          <Path
            d="M12 6 C7 6 4 9.5 4 13.5 C4 16.5 6 18.5 7.5 20.5 V23 H16.5 V20.5 C18 18.5 20 16.5 20 13.5 C20 9.5 17 6 12 6 Z"
            {...strokeProps}
          />
          <Path
            d="M9 26 H15 M12 1 V3 M2 13 H0 M24 13 H22 M4 4 L5.5 5.5 M20 4 L18.5 5.5"
            {...strokeProps}
          />
        </G>

        {/* 6. Coroa de líder */}
        <G x={134} y={68} rotation={11}>
          <Path
            d="M2 20 L4 6 L11 13 L16 3 L21 13 L28 6 L30 20 Z"
            {...strokeProps}
          />
          <Path d="M3 23 H29" {...strokeProps} />
        </G>

        {/* 7. Lápis (Desenho Relâmpago) */}
        <G x={206} y={78} rotation={32}>
          <Path
            d="M4 0 H12 V24 L8 31 L4 24 Z M4 6 H12 M4 24 H12"
            {...strokeProps}
          />
        </G>

        {/* 8. Lua crescente (Cidade Dorme) */}
        <G x={14} y={106} rotation={-18}>
          <Path
            d="M16 3 C9.5 3.5 5 9 5 15.5 C5 22.5 10.5 28 17.5 28 C21.5 28 25 26 27 23 C22 23.5 16.5 20 15.5 14 C14.8 9.8 15 6 16 3 Z"
            {...strokeProps}
          />
        </G>

        {/* 9. Lupa de detetive (Cidade Dorme) */}
        <G x={106} y={130} rotation={-16}>
          <Circle cx={11} cy={11} r={9} {...strokeProps} />
          <Path d="M18 18 L27 27" {...strokeProps} />
          <Path d="M8 8 C9.5 6.5 12 6.5 13.5 7.5" {...strokeProps} />
        </G>

        {/* 10. Balão de fala sorridente (Dinâmica em Grupo) */}
        <G x={168} y={128} rotation={8}>
          <Path
            d="M4 4 H28 C30.5 4 32 5.5 32 8 V20 C32 22.5 30.5 24 28 24 H13 L6 30 V24 H4 C1.5 24 0 22.5 0 20 V8 C0 5.5 1.5 4 4 4 Z"
            {...strokeProps}
          />
          <Circle cx={11} cy={12} r={1.4} {...dotProps} />
          <Circle cx={21} cy={12} r={1.4} {...dotProps} />
          <Path d="M11 17 C13.5 19.5 18.5 19.5 21 17" {...strokeProps} />
        </G>

        {/* 11. Troféu (Placar Geral) */}
        <G x={22} y={178} rotation={-10}>
          <Path
            d="M7 4 H23 V12 C23 16.5 19.5 20 15 20 C10.5 20 7 16.5 7 12 Z"
            {...strokeProps}
          />
          <Path
            d="M7 6 H2 C2 11 4.5 13.5 7 13.5 M23 6 H28 C28 11 25.5 13.5 23 13.5 M15 20 V26 M9 26 H21"
            {...strokeProps}
          />
        </G>

        {/* 12. Livro aberto (Complete o Versículo / Adedonha Bíblica) */}
        <G x={96} y={196} rotation={12}>
          <Path
            d="M2 5 C6 3 12 4 15 7 C18 4 24 3 28 5 V23 C24 21 18 22 15 25 C12 22 6 21 2 23 Z M15 7 V25"
            {...strokeProps}
          />
          <Path
            d="M6 10 L11 10.5 M6 15 L11 15.5 M19 10.5 L24 10 M19 15.5 L24 15"
            {...strokeProps}
          />
        </G>

        {/* 13. Coração (Termômetro de Pedidos) */}
        <G x={174} y={188} rotation={-14}>
          <Path
            d="M13 24 C5 18.5 1 13.5 1 8 C1 4.2 4 1.5 7.5 1.5 C10 1.5 12 3 13 5 C14 3 16 1.5 18.5 1.5 C22 1.5 25 4.2 25 8 C25 13.5 21 18.5 13 24 Z"
            {...strokeProps}
          />
        </G>

        {/* 14. Gamepad / Controle (Hub de Jogos) */}
        <G x={216} y={206} rotation={18}>
          <Path
            d="M7 4 H23 C27 4 30 8 30 14 C30 19 27 22 24 22 C22 22 20 19 18 19 H12 C10 19 8 22 6 22 C3 22 0 19 0 14 C0 8 3 4 7 4 Z"
            {...strokeProps}
          />
          <Path d="M7 9 V14 M4.5 11.5 H9.5" {...strokeProps} />
          <Circle cx={21} cy={10} r={1.4} {...dotProps} />
          <Circle cx={24.5} cy={13} r={1.4} {...dotProps} />
        </G>

        {/* 15. Ampulheta */}
        <G x={52} y={146} rotation={12}>
          <Path
            d="M2 0 H16 M2 20 H16 M4 0 C4 6 9 8 9 10 C9 12 4 14 4 20 M14 0 C14 6 9 8 9 10 C9 12 14 14 14 20"
            {...strokeProps}
          />
        </G>

        {/* 16. Cartas de jogo */}
        <G x={138} y={158} rotation={-14}>
          <Rect x={0} y={3} width={14} height={19} rx={2.5} {...strokeProps} />
          <Rect x={7} y={0} width={14} height={19} rx={2.5} {...strokeProps} />
          <Path d="M14 7 L17 10 L14 13 L11 10 Z" {...strokeProps} />
        </G>

        {/* 17. Ponto de interrogação (Quiz / Quem Sou Eu) */}
        <G x={152} y={14} rotation={10}>
          <Path
            d="M2 5 C2 2 4.5 0 7.5 0 C10.5 0 12.5 2 12.5 4.5 C12.5 7 8 8 8 11.5"
            {...strokeProps}
          />
          <Circle cx={8} cy={15.5} r={1.3} {...dotProps} />
        </G>

        {/* 18. Máscara de teatro (Mímica) */}
        <G x={4} y={226} rotation={-8}>
          <Path
            d="M2 4 C7 2 13 2 18 4 V11 C18 16 14 20 10 20 C6 20 2 16 2 11 Z"
            {...strokeProps}
          />
          <Path
            d="M6 9 H8 M12 9 H14 M7 14 C8.5 15.5 11.5 15.5 13 14"
            {...strokeProps}
          />
        </G>

        {/* Micro-preenchedores estilo WhatsApp */}
        <Path
          d="M62 20 Q63 26 69 27 Q63 28 62 34 Q61 28 55 27 Q61 26 62 20 Z"
          {...strokeProps}
        />
        <Path
          d="M148 222 Q149 228 155 229 Q149 230 148 236 Q147 230 141 229 Q147 228 148 222 Z"
          {...strokeProps}
        />
        <Path
          d="M242 138 Q243 143 248 144 Q243 145 242 150 Q241 145 236 144 Q241 143 242 138 Z"
          {...strokeProps}
        />
        <Path d="M78 134 L86 142 M86 134 L78 142" {...strokeProps} />
        <Path d="M188 54 L196 54 M192 50 L192 58" {...strokeProps} />
        <Path d="M54 240 L62 248 M62 240 L54 248" {...strokeProps} />
        <Path d="M134 114 L140 120 L134 126 L128 120 Z" {...strokeProps} />
        <Path d="M114 54 L120 54 M117 51 L117 57" {...strokeProps} />
        <Path d="M210 156 L216 162 M216 156 L210 162" {...strokeProps} />
        <Circle cx={46} cy={86} r={2.2} {...strokeProps} />
        <Circle cx={152} cy={48} r={2.2} {...strokeProps} />
        <Circle cx={246} cy={58} r={2} {...dotProps} />
        <Circle cx={18} cy={158} r={2} {...dotProps} />
        <Circle cx={88} cy={174} r={2.3} {...strokeProps} />
        <Circle cx={194} cy={244} r={2.2} {...dotProps} />
        <Circle cx={238} cy={182} r={2} {...dotProps} />
        <Circle cx={122} cy={184} r={2.1} {...dotProps} />
        <Circle cx={76} cy={224} r={2.1} {...strokeProps} />
        <Circle cx={236} cy={108} r={2.1} {...dotProps} />
        <Circle cx={24} cy={64} r={2.1} {...dotProps} />
      </>
    );
  }
);

export const PlayfulBackground = memo(
  ({ themeMode, testID = 'playful-background' }: PlayfulBackgroundProps) => {
    const activeTokens = useTheme(themeMode);
    const pattern = activeTokens.component.backgroundPattern;
    const { width, height } = useWindowDimensions();
    const styles = useMemo(() => createStyles(), []);

    const safeWidth = Math.max(width || 360, pattern.tileSize);
    const safeHeight = Math.max(height || 640, pattern.tileSize);
    const scale = pattern.tileSize / pattern.baseTileSize;
    const scaledStrokeWidth = pattern.strokeWidth / scale;

    const tilePositions = useMemo(() => {
      const positions: Array<{ key: string; x: number; y: number }> = [];
      const rows = Math.ceil(safeHeight / pattern.tileSize) + 1;
      const cols = Math.ceil(safeWidth / pattern.tileSize) + 2;

      for (let row = 0; row < rows; row++) {
        const offsetX = row % 2 === 1 ? -pattern.tileSize * 0.5 : 0;
        for (let col = 0; col < cols; col++) {
          positions.push({
            key: `${row}-${col}`,
            x: col * pattern.tileSize + offsetX,
            y: row * pattern.tileSize,
          });
        }
      }
      return positions;
    }, [pattern.tileSize, safeHeight, safeWidth]);

    return (
      <Svg
        testID={testID}
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        width="100%"
        height="100%"
        viewBox={`0 0 ${safeWidth} ${safeHeight}`}
        preserveAspectRatio="xMidYMid slice"
        style={styles.layer}
      >
        {tilePositions.map((pos) => (
          <G key={pos.key} x={pos.x} y={pos.y} scale={scale}>
            <DoodleTile
              strokeColor={pattern.strokeColor}
              opacity={pattern.opacity}
              strokeWidth={scaledStrokeWidth}
            />
          </G>
        ))}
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
