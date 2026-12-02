import React from 'react';
import * as ReactNative from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { fireEvent, render } from '@testing-library/react-native';
import type { DrawingElement } from '@/model/entities/drawingChallenge';
import { DrawingCanvas } from '@/view/components/drawingCanvas';
import { ThemeProvider, darkTokens, tokens } from '@/view/theme';

const SAMPLE_ELEMENTS: DrawingElement[] = [
  {
    id: 'el-1',
    tool: 'freehand',
    points: [
      { x: 10, y: 20 },
      { x: 40, y: 60 },
    ],
    colorId: 'ink',
    widthId: 'thin',
  },
  {
    id: 'el-2',
    tool: 'line',
    start: { x: 5, y: 5 },
    end: { x: 80, y: 80 },
    fillMode: 'stroke',
    colorId: 'purple',
    widthId: 'thick',
  },
  {
    id: 'el-3',
    tool: 'rectangle',
    start: { x: 10, y: 10 },
    end: { x: 90, y: 70 },
    fillMode: 'fill',
    colorId: 'coral',
    widthId: 'thin',
  },
  {
    id: 'el-4',
    tool: 'circle',
    start: { x: 20, y: 20 },
    end: { x: 100, y: 100 },
    fillMode: 'stroke',
    colorId: 'green',
    widthId: 'thick',
  },
  {
    id: 'el-5',
    tool: 'triangle',
    start: { x: 15, y: 15 },
    end: { x: 115, y: 115 },
    fillMode: 'fill',
    colorId: 'purple',
    widthId: 'thin',
  },
];

describe('DrawingCanvas — Formas Geométricas, Preenchimento, Expansão e ReadOnly (UC12)', () => {
  let windowDimensionsSpy: jest.SpyInstance;

  beforeEach(() => {
    windowDimensionsSpy = jest
      .spyOn(ReactNative, 'useWindowDimensions')
      .mockReturnValue({
        width: 400,
        height: 800,
        scale: 2,
        fontScale: 1,
      });
  });

  afterEach(() => {
    windowDimensionsSpy.mockRestore();
  });

  it('deve renderizar folha vazia com marca-d’água e desabilitar Desfazer/Limpar e Preenchimento no modo pincel', async () => {
    const screen = await render(
      <DrawingCanvas
        elements={[]}
        selectedTool="freehand"
        selectedFillMode="stroke"
        selectedColor="ink"
        selectedWidth="thin"
        onElementComplete={jest.fn()}
        onSelectTool={jest.fn()}
        onSelectFillMode={jest.fn()}
        onSelectColor={jest.fn()}
        onSelectWidth={jest.fn()}
        onUndo={jest.fn()}
        onClear={jest.fn()}
      />
    );

    expect(
      screen.getByText('Arraste o dedo para desenhar · Sem letras nem números')
    ).toBeTruthy();

    expect(screen.getByLabelText('Desfazer').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByLabelText('Limpar').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(
      screen.getByLabelText('Estilo Preenchido').props.accessibilityState
    ).toMatchObject({
      disabled: true,
    });

    const paper = screen.getByTestId('drawing-canvas-paper');
    const paperStyle = Array.isArray(paper.props.style)
      ? Object.assign({}, ...paper.props.style.filter(Boolean))
      : paper.props.style;
    expect(paperStyle.minHeight).toBe(tokens.component.canvas.minHeight);
    expect(paperStyle.height).toBe(400);
    expect(paperStyle.width).toBe(300);
  });

  it('deve renderizar Path, Line, Rect, Ellipse e Polygon no viewBox 900x1200 com altura responsiva expandida', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider mode="dark">
          <DrawingCanvas
            elements={SAMPLE_ELEMENTS}
            selectedTool="rectangle"
            selectedFillMode="fill"
            selectedColor="coral"
            selectedWidth="thick"
            expanded
            onElementComplete={jest.fn()}
            onSelectTool={jest.fn()}
            onSelectFillMode={jest.fn()}
            onSelectColor={jest.fn()}
            onSelectWidth={jest.fn()}
            onUndo={jest.fn()}
            onClear={jest.fn()}
          />
        </ThemeProvider>
      );
    });

    const paper = tree.root.findByProps({ testID: 'drawing-canvas-paper' });
    const paperStyle = Array.isArray(paper.props.style)
      ? Object.assign({}, ...paper.props.style.filter(Boolean))
      : paper.props.style;
    expect(paperStyle.backgroundColor).toBe(darkTokens.component.canvas.paperBg);
    expect(paperStyle.height).toBe(480);
    expect(paperStyle.width).toBe(360);

    const svgs = tree.root.findAllByType('Svg' as any);
    expect(svgs).toHaveLength(1);
    expect(svgs[0].props.viewBox).toBe('0 0 900 1200');
    expect(svgs[0].props.preserveAspectRatio).toBe('xMidYMid meet');

    expect(tree.root.findAllByType('Path' as any)).toHaveLength(1);
    expect(tree.root.findAllByType('Line' as any)).toHaveLength(1);
    const rects = tree.root.findAllByType('Rect' as any);
    expect(rects).toHaveLength(1);
    expect(rects[0].props.fill).toBe(darkTokens.component.canvas.pen.coral);

    const ellipses = tree.root.findAllByType('Ellipse' as any);
    expect(ellipses).toHaveLength(1);
    expect(ellipses[0].props.fill).toBe('none');

    const polygons = tree.root.findAllByType('Polygon' as any);
    expect(polygons).toHaveLength(1);
    expect(polygons[0].props.fill).toBe(darkTokens.component.canvas.pen.purple);

    act(() => {
      tree.unmount();
    });
  });

  it('deve emitir onElementComplete com forma geométrica (triângulo preenchido) e callbacks de scroll via PanResponder', async () => {
    const onElementComplete = jest.fn();
    const onDrawingStart = jest.fn();
    const onDrawingEnd = jest.fn();
    const onSelectTool = jest.fn();
    const onSelectFillMode = jest.fn();
    const onSelectColor = jest.fn();
    const onSelectWidth = jest.fn();
    const onUndo = jest.fn();
    const onClear = jest.fn();

    const screen = await render(
      <DrawingCanvas
        elements={SAMPLE_ELEMENTS}
        selectedTool="triangle"
        selectedFillMode="fill"
        selectedColor="coral"
        selectedWidth="thick"
        expanded
        onElementComplete={onElementComplete}
        onSelectTool={onSelectTool}
        onSelectFillMode={onSelectFillMode}
        onSelectColor={onSelectColor}
        onSelectWidth={onSelectWidth}
        onUndo={onUndo}
        onClear={onClear}
        onDrawingStart={onDrawingStart}
        onDrawingEnd={onDrawingEnd}
      />
    );

    // Com viewport 400x800 e expanded=true, a folha tem 360x480 (escala 0.4 -> 1px = 2.5 unidades lógicas)
    const paper = screen.getByTestId('drawing-canvas-paper');
    await act(async () => {
      paper.props.onResponderGrant({ nativeEvent: { locationX: 20, locationY: 30 } });
      paper.props.onResponderMove({ nativeEvent: { locationX: 120, locationY: 140 } });
      paper.props.onResponderRelease();
    });

    expect(onDrawingStart).toHaveBeenCalledTimes(1);
    expect(onDrawingEnd).toHaveBeenCalledTimes(1);
    expect(onElementComplete).toHaveBeenCalledWith({
      tool: 'triangle',
      start: { x: 50, y: 75 },
      end: { x: 300, y: 350 },
      fillMode: 'fill',
      colorId: 'coral',
      widthId: 'thick',
    });

    await fireEvent.press(screen.getByLabelText('Forma Retângulo'));
    await fireEvent.press(screen.getByLabelText('Estilo Contorno'));
    await fireEvent.press(screen.getByLabelText('Cor Verde'));
    await fireEvent.press(screen.getByLabelText('Traço Fino'));
    await fireEvent.press(screen.getByLabelText('Desfazer'));
    await fireEvent.press(screen.getByLabelText('Limpar'));

    expect(onSelectTool).toHaveBeenCalledWith('rectangle');
    expect(onSelectFillMode).toHaveBeenCalledWith('stroke');
    expect(onSelectColor).toHaveBeenCalledWith('green');
    expect(onSelectWidth).toHaveBeenCalledWith('thin');
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('deve ocultar barra de ferramentas em readOnly e exibir themeOverlay temporário quando fornecido', async () => {
    const screen = await render(
      <DrawingCanvas
        elements={[]}
        readOnly
        expanded
        themeOverlay={{
          word: 'Arca de Noé',
          category: 'Bíblico',
          secondsLeft: 3,
        }}
      />
    );

    expect(screen.queryByLabelText('Desfazer')).toBeNull();
    expect(screen.queryByLabelText('Forma Triângulo')).toBeNull();
    expect(screen.getByTestId('drawing-canvas-theme-overlay')).toBeTruthy();
    expect(screen.getByText('Arca de Noé')).toBeTruthy();
    expect(screen.getByText('Some em 3s')).toBeTruthy();
  });

  it('deve filtrar pontos muito próximos (< 3px) no pincel livre para reduzir o payload do traço', async () => {
    const onElementComplete = jest.fn();

    const screen = await render(
      <DrawingCanvas
        elements={[]}
        selectedTool="freehand"
        selectedColor="ink"
        selectedWidth="thin"
        onElementComplete={onElementComplete}
      />
    );

    // Com viewport 400x800 e expanded=false, a folha tem 300x400 (escala 1/3 -> 1px = 3 unidades lógicas)
    const paper = screen.getByTestId('drawing-canvas-paper');
    await act(async () => {
      paper.props.onResponderGrant({ nativeEvent: { locationX: 10, locationY: 10 } });
      // Pontos a 1px (3 unidades lógicas < 4) devem ser ignorados
      paper.props.onResponderMove({ nativeEvent: { locationX: 11, locationY: 10 } });
      // Ponto a 4px (12 unidades lógicas >= 4) deve ser aceito
      paper.props.onResponderMove({ nativeEvent: { locationX: 14, locationY: 10 } });
      // Ponto a 1px do anterior (ignorado)
      paper.props.onResponderMove({ nativeEvent: { locationX: 15, locationY: 10 } });
      // Novo ponto distante (aceito)
      paper.props.onResponderMove({ nativeEvent: { locationX: 25, locationY: 20 } });
      paper.props.onResponderRelease();
    });

    expect(onElementComplete).toHaveBeenCalledTimes(1);
    expect(onElementComplete).toHaveBeenCalledWith({
      tool: 'freehand',
      points: [
        { x: 30, y: 30 },
        { x: 42, y: 30 },
        { x: 75, y: 60 },
      ],
      colorId: 'ink',
      widthId: 'thin',
    });
  });

  it('deve suportar paleta de 10 cores, 4 espessuras, borracha, refazer e suavização por curva (Issue #123)', async () => {
    const onElementComplete = jest.fn();
    const onSelectTool = jest.fn();
    const onSelectColor = jest.fn();
    const onSelectWidth = jest.fn();
    const onRedo = jest.fn();

    const elementsWithEraserAndSmoothPath: DrawingElement[] = [
      {
        id: 'el-smooth',
        tool: 'freehand',
        points: [
          { x: 0, y: 0 },
          { x: 20, y: 30 },
          { x: 50, y: 10 },
        ],
        colorId: 'blue',
        widthId: 'medium',
      },
      {
        id: 'el-eraser',
        tool: 'eraser',
        points: [
          { x: 10, y: 10 },
          { x: 30, y: 30 },
        ],
        widthId: 'xthick',
      },
    ];

    const screen = await render(
      <DrawingCanvas
        elements={elementsWithEraserAndSmoothPath}
        selectedTool="eraser"
        selectedColor="yellow"
        selectedWidth="xthick"
        canRedo
        onElementComplete={onElementComplete}
        onSelectTool={onSelectTool}
        onSelectColor={onSelectColor}
        onSelectWidth={onSelectWidth}
        onRedo={onRedo}
      />
    );

    // Preenchimento fica desabilitado no modo Borracha
    expect(
      screen.getByLabelText('Estilo Preenchido').props.accessibilityState
    ).toMatchObject({ disabled: true });

    // Todas as 10 cores e 4 espessuras presentes
    for (const label of [
      'Cor Grafite',
      'Cor Branco',
      'Cor Coral',
      'Cor Laranja',
      'Cor Amarelo',
      'Cor Verde',
      'Cor Azul',
      'Cor Roxo',
      'Cor Rosa',
      'Cor Marrom',
      'Traço Fino',
      'Traço Médio',
      'Traço Grosso',
      'Traço Extra Grosso',
    ]) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }

    await fireEvent.press(screen.getByLabelText('Cor Rosa'));
    await fireEvent.press(screen.getByLabelText('Traço Médio'));
    await fireEvent.press(screen.getByLabelText('Borracha'));
    await fireEvent.press(screen.getByLabelText('Refazer'));

    expect(onSelectColor).toHaveBeenCalledWith('pink');
    expect(onSelectWidth).toHaveBeenCalledWith('medium');
    expect(onSelectTool).toHaveBeenCalledWith('eraser');
    expect(onRedo).toHaveBeenCalledTimes(1);

    // Verifica suavização (comando Q) e cor da borracha (paperBg) via ReactTestRenderer
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <DrawingCanvas
          elements={elementsWithEraserAndSmoothPath}
          selectedTool="eraser"
          selectedColor="yellow"
          selectedWidth="xthick"
          canRedo
        />
      );
    });
    const paths = tree.root.findAllByType('Path' as any);
    expect(paths).toHaveLength(2);
    expect(paths[0].props.d).toContain(' Q ');
    expect(paths[0].props.stroke).toBe(tokens.component.canvas.pen.blue);
    expect(paths[1].props.stroke).toBe(tokens.component.canvas.paperBg);
    expect(paths[1].props.strokeWidth).toBe(tokens.component.canvas.stroke.xthick);
    act(() => {
      tree.unmount();
    });

    // Desenho com borracha emite elemento tool: 'eraser' sem colorId (em coordenadas lógicas 900x1200)
    const paper = screen.getByTestId('drawing-canvas-paper');
    await act(async () => {
      paper.props.onResponderGrant({ nativeEvent: { locationX: 5, locationY: 5 } });
      paper.props.onResponderMove({ nativeEvent: { locationX: 25, locationY: 25 } });
      paper.props.onResponderRelease();
    });
    expect(onElementComplete).toHaveBeenCalledWith({
      tool: 'eraser',
      points: [
        { x: 15, y: 15 },
        { x: 75, y: 75 },
      ],
      widthId: 'xthick',
    });
  });

  it('deve adaptar dimensões proporcionalmente em telas pequenas e grandes sem overflow (Issue #124)', async () => {
    // Tela muito estreita: availableWidth = 240 - 32 = 208 -> maxHeight = round(208 * 4/3) = 277 (< 320)
    windowDimensionsSpy.mockReturnValue({
      width: 240,
      height: 600,
      scale: 2,
      fontScale: 1,
    });
    const smallScreen = await render(<DrawingCanvas elements={[]} />);
    const smallPaper = smallScreen.getByTestId('drawing-canvas-paper');
    const smallStyle = Object.assign(
      {},
      ...(Array.isArray(smallPaper.props.style)
        ? smallPaper.props.style.filter(Boolean)
        : [smallPaper.props.style])
    );
    expect(smallStyle.height).toBe(277);
    expect(smallStyle.width).toBe(208);

    // Tela grande: width = 500 -> availableWidth = 468 -> maxHeight = min(624, 0.7 * 900 = 630) = 624
    // altura inicial (expanded=false): 0.5 * 900 = 450, largura = 450 * 3/4 = 338
    windowDimensionsSpy.mockReturnValue({
      width: 500,
      height: 900,
      scale: 3,
      fontScale: 1,
    });
    const largeScreen = await render(<DrawingCanvas elements={[]} />);
    const largePaper = largeScreen.getByTestId('drawing-canvas-paper');
    const largeStyle = Object.assign(
      {},
      ...(Array.isArray(largePaper.props.style)
        ? largePaper.props.style.filter(Boolean)
        : [largePaper.props.style])
    );
    expect(largeStyle.height).toBe(450);
    expect(largeStyle.width).toBe(338);
  });

  it('deve converter toques para as mesmas coordenadas lógicas 900x1200 em dispositivos de tamanhos distintos', async () => {
    const onCompleteSmall = jest.fn();
    const onCompleteLarge = jest.fn();

    // Dispositivo A: 300x400 (centro físico: 150, 200)
    windowDimensionsSpy.mockReturnValue({
      width: 400,
      height: 800,
      scale: 2,
      fontScale: 1,
    });
    const screenA = await render(
      <DrawingCanvas
        elements={[]}
        selectedTool="line"
        onElementComplete={onCompleteSmall}
      />
    );
    const paperA = screenA.getByTestId('drawing-canvas-paper');
    await act(async () => {
      paperA.props.onResponderGrant({ nativeEvent: { locationX: 0, locationY: 0 } });
      paperA.props.onResponderMove({ nativeEvent: { locationX: 150, locationY: 200 } });
      paperA.props.onResponderRelease();
    });

    // Dispositivo B: 450x600 via onLayout (centro físico: 225, 300)
    windowDimensionsSpy.mockReturnValue({
      width: 600,
      height: 1000,
      scale: 3,
      fontScale: 1,
    });
    const screenB = await render(
      <DrawingCanvas
        elements={[]}
        selectedTool="line"
        onElementComplete={onCompleteLarge}
      />
    );
    const paperB = screenB.getByTestId('drawing-canvas-paper');
    await act(async () => {
      fireEvent(paperB, 'layout', {
        nativeEvent: { layout: { width: 450, height: 600 } },
      });
    });
    await act(async () => {
      paperB.props.onResponderGrant({ nativeEvent: { locationX: 0, locationY: 0 } });
      paperB.props.onResponderMove({ nativeEvent: { locationX: 225, locationY: 300 } });
      paperB.props.onResponderRelease();
    });

    expect(onCompleteSmall).toHaveBeenCalledWith(
      expect.objectContaining({
        start: { x: 0, y: 0 },
        end: { x: 450, y: 600 },
      })
    );
    expect(onCompleteLarge).toHaveBeenCalledWith(
      expect.objectContaining({
        start: { x: 0, y: 0 },
        end: { x: 450, y: 600 },
      })
    );
  });

  it('deve redimensionar via alça inferior (PanResponder e acessibilidade adjustable) inclusive em readOnly e emitir callbacks', async () => {
    const onResizeStart = jest.fn();
    const onResizeEnd = jest.fn();

    // Viewport 400x800: availableWidth = 368 -> maxHeight = round(368 * 4/3) = 491, minHeight = 320, inicial = 400
    const screen = await render(
      <DrawingCanvas
        elements={[]}
        readOnly
        onResizeStart={onResizeStart}
        onResizeEnd={onResizeEnd}
      />
    );

    const handle = screen.getByTestId('drawing-canvas-resize-handle');
    const handleStyle = Object.assign(
      {},
      ...(Array.isArray(handle.props.style)
        ? handle.props.style.filter(Boolean)
        : [handle.props.style])
    );
    expect(handleStyle.minHeight).toBeGreaterThanOrEqual(48);
    expect(handle.props.accessibilityRole).toBe('adjustable');
    expect(handle.props.accessibilityValue).toEqual({
      min: 320,
      max: 491,
      now: 400,
    });

    // Arraste via PanResponder (+60 dp -> 460 dp, largura 345 dp)
    await act(async () => {
      handle.props.onResponderGrant({ nativeEvent: { pageY: 500 } });
      handle.props.onResponderMove({ nativeEvent: { pageY: 560 } });
      handle.props.onResponderRelease();
    });

    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResizeEnd).toHaveBeenCalledTimes(1);

    const paperAfterDrag = screen.getByTestId('drawing-canvas-paper');
    const styleAfterDrag = Object.assign(
      {},
      ...(Array.isArray(paperAfterDrag.props.style)
        ? paperAfterDrag.props.style.filter(Boolean)
        : [paperAfterDrag.props.style])
    );
    expect(styleAfterDrag.height).toBe(460);
    expect(styleAfterDrag.width).toBe(345);

    // Incremento acessível (+48 dp, clamp em maxHeight = 491)
    await act(async () => {
      fireEvent(handle, 'accessibilityAction', {
        nativeEvent: { actionName: 'increment' },
      });
    });
    expect(
      screen.getByTestId('drawing-canvas-resize-handle').props.accessibilityValue.now
    ).toBe(491);

    // Decremento acessível (-48 dp -> 443)
    await act(async () => {
      fireEvent(handle, 'accessibilityAction', {
        nativeEvent: { actionName: 'decrement' },
      });
    });
    expect(
      screen.getByTestId('drawing-canvas-resize-handle').props.accessibilityValue.now
    ).toBe(443);
  });
});
