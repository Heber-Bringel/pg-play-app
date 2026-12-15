import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import {
  buildSmoothSvgPath,
  buildTrianglePoints,
  decimatePoints,
  DrawingCanvasSvgSurface,
  toLogicalPoint,
} from '@/view/components/drawingCanvasSvg';
import { DrawingCanvasToolbar } from '@/view/components/drawingCanvasToolbar';
import { ThemeProvider } from '@/view/theme';

describe('Subcomponentes do DrawingCanvas (Issue #164)', () => {
  it('helpers geométricos geram caminhos SVG, triângulo, decimação e coordenadas lógicas válidas', () => {
    expect(buildSmoothSvgPath([])).toBe('');
    expect(buildSmoothSvgPath([{ x: 10, y: 20 }])).toBe('M 10 20 L 10 20');
    expect(
      buildSmoothSvgPath([
        { x: 10, y: 20 },
        { x: 30, y: 40 },
      ])
    ).toBe('M 10 20 L 30 40');
    expect(
      buildSmoothSvgPath([
        { x: 0, y: 0 },
        { x: 10, y: 20 },
        { x: 30, y: 40 },
      ])
    ).toContain('Q 10 20');

    expect(buildTrianglePoints({ x: 10, y: 20 }, { x: 50, y: 80 })).toBe(
      '30,20 50,80 10,80'
    );

    const decimated = decimatePoints(
      [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 20, y: 0 },
      ],
      5
    );
    expect(decimated).toEqual([
      { x: 0, y: 0 },
      { x: 20, y: 0 },
    ]);

    const point = toLogicalPoint(150, 200, 300, 400, 900, 1200);
    expect(point).toEqual({ x: 450, y: 600 });
  });

  it('DrawingCanvasSvgSurface exibe marca-d’água correta conforme readOnly e renderiza prévia de traço', async () => {
    const emptyInteractive = await render(
      <ThemeProvider mode="light">
        <DrawingCanvasSvgSurface
          elements={[]}
          activeDraft={null}
          logicalWidth={900}
          logicalHeight={1200}
          readOnly={false}
          showWatermark
        />
      </ThemeProvider>
    );
    expect(
      emptyInteractive.getByText(
        'Arraste o dedo para desenhar · Sem letras nem números'
      )
    ).toBeTruthy();

    const emptyReadOnly = await render(
      <ThemeProvider mode="light">
        <DrawingCanvasSvgSurface
          elements={[]}
          activeDraft={{
            tool: 'line',
            start: { x: 10, y: 10 },
            end: { x: 100, y: 100 },
            fillMode: 'stroke',
            colorId: 'purple',
            widthId: 'medium',
          }}
          logicalWidth={900}
          logicalHeight={1200}
          readOnly
          showWatermark
        />
      </ThemeProvider>
    );
    expect(
      emptyReadOnly.getByText('Aguardando o desenhista começar...')
    ).toBeTruthy();
  });

  it('DrawingCanvasToolbar aciona seleção de ferramenta, preenchimento, cor, espessura e ações', async () => {
    const onSelectTool = jest.fn();
    const onSelectFillMode = jest.fn();
    const onSelectColor = jest.fn();
    const onSelectWidth = jest.fn();
    const onUndo = jest.fn();
    const onRedo = jest.fn();
    const onClear = jest.fn();

    const screen = await render(
      <ThemeProvider mode="light">
        <DrawingCanvasToolbar
          selectedTool="rectangle"
          selectedFillMode="stroke"
          selectedColor="ink"
          selectedWidth="thin"
          disabled={false}
          hasElements
          canRedo
          fillModeEnabled
          onSelectTool={onSelectTool}
          onSelectFillMode={onSelectFillMode}
          onSelectColor={onSelectColor}
          onSelectWidth={onSelectWidth}
          onUndo={onUndo}
          onRedo={onRedo}
          onClear={onClear}
        />
      </ThemeProvider>
    );

    await fireEvent.press(screen.getByLabelText('Forma Círculo'));
    expect(onSelectTool).toHaveBeenCalledWith('circle');

    await fireEvent.press(screen.getByLabelText('Estilo Preenchido'));
    expect(onSelectFillMode).toHaveBeenCalledWith('fill');

    await fireEvent.press(screen.getByLabelText('Cor Roxo'));
    expect(onSelectColor).toHaveBeenCalledWith('purple');

    await fireEvent.press(screen.getByLabelText('Traço Grosso'));
    expect(onSelectWidth).toHaveBeenCalledWith('thick');

    await fireEvent.press(screen.getByLabelText('Desfazer'));
    expect(onUndo).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Refazer'));
    expect(onRedo).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Limpar'));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
