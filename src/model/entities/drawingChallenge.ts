export type DrawingPenColorId =
  | 'ink'
  | 'white'
  | 'coral'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'brown';

export type DrawingStrokeWidthId = 'thin' | 'medium' | 'thick' | 'xthick';

export type DrawingShapeToolId = 'line' | 'rectangle' | 'circle' | 'triangle';

export type DrawingToolId = 'freehand' | 'eraser' | DrawingShapeToolId;

export type DrawingFillMode = 'stroke' | 'fill';

export type DrawingPoint = {
  x: number;
  y: number;
};

export type DrawingFreehandElement = {
  id: string;
  tool: 'freehand';
  points: DrawingPoint[];
  colorId: DrawingPenColorId;
  widthId: DrawingStrokeWidthId;
};

export type DrawingEraserElement = {
  id: string;
  tool: 'eraser';
  points: DrawingPoint[];
  widthId: DrawingStrokeWidthId;
};

export type DrawingShapeElement = {
  id: string;
  tool: DrawingShapeToolId;
  start: DrawingPoint;
  end: DrawingPoint;
  fillMode: DrawingFillMode;
  colorId: DrawingPenColorId;
  widthId: DrawingStrokeWidthId;
};

export type DrawingElement =
  | DrawingFreehandElement
  | DrawingEraserElement
  | DrawingShapeElement;

export type DrawingElementDraft =
  | Omit<DrawingFreehandElement, 'id'>
  | Omit<DrawingEraserElement, 'id'>
  | Omit<DrawingShapeElement, 'id'>;

export type DesenhoCategory =
  | 'Bíblico'
  | 'Animais'
  | 'Objetos'
  | 'Comidas'
  | 'Lugares e Natureza'
  | 'Transportes'
  | 'Profissões'
  | 'Esportes'
  | 'Ações'
  | 'Instrumentos Musicais';

export type DesenhoCard = {
  id: string;
  word: string;
  category: DesenhoCategory;
  points: number;
};
