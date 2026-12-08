// Contrato en ../../../../engineering/specs/03-columns.md

const DEFAULT_CELL_FONT_STYLE = 'normal';
const DEFAULT_CELL_FONT_WEIGHT = '400';
const CELL_FONT_SIZE_FAMILY = '13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const CELL_HORIZONTAL_CHROME_PX = 20 + 1;

let sharedContext: CanvasRenderingContext2D | null = null;

function getContext(): CanvasRenderingContext2D {
  if (!sharedContext) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('kdatagrid-core: no se pudo obtener contexto 2D para medir texto.');
    sharedContext = ctx;
  }
  return sharedContext;
}

export interface CellFontStyleOverride {
  fontWeight?: string | number;
  fontStyle?: string;
}

export function measureTextCellPreferredWidth(text: string, styleOverride?: CellFontStyleOverride): number {
  const fontWeight = styleOverride?.fontWeight !== undefined ? String(styleOverride.fontWeight) : DEFAULT_CELL_FONT_WEIGHT;
  const fontStyle = styleOverride?.fontStyle ?? DEFAULT_CELL_FONT_STYLE;
  const font = `${fontStyle} ${fontWeight} ${CELL_FONT_SIZE_FAMILY}`;

  const ctx = getContext();
  if (ctx.font !== font) ctx.font = font;
  return Math.ceil(ctx.measureText(text).width) + CELL_HORIZONTAL_CHROME_PX;
}
