// Contrato en ../../../../engineering/specs/03-columns.md

import type { GridVisualStyle, RendererContext } from '../types';

interface Font {
  style: string;
  weight: string;
  sizeAndFamily: string;
  spacing: string;
}

export interface CellMetrics {
  font: Font;
  inset: number;
}

// El renderer puede venir de otra entrada (ESM o CommonJS) o recibir el contexto
// desde un renderer propio que delega la medición. La firma pública sigue igual.
export const CELL_METRICS: unique symbol = Symbol.for('kdatagrid-core.cellMetrics');
export type WidthContext<T> = RendererContext<T> & { [CELL_METRICS]?: () => CellMetrics };

// También se puede invocar al renderer directamente, fuera de una grilla.
const standard: CellMetrics = {
  font: { style: 'normal', weight: '400', sizeAndFamily: '13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif', spacing: '0px' },
  inset: 21,
};

export function cellMetrics(context?: WidthContext<unknown>): CellMetrics {
  return context?.[CELL_METRICS]?.() ?? standard;
}

export function horizontalInset(style: CSSStyleDeclaration): number {
  return parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
}

export function readFont(style: CSSStyleDeclaration): Font {
  return {
    style: style.fontStyle,
    weight: style.fontWeight,
    sizeAndFamily: `${style.fontSize} ${style.fontFamily}`,
    spacing: style.letterSpacing === 'normal' ? '0px' : style.letterSpacing,
  };
}

let sharedContext: CanvasRenderingContext2D | null = null;
let currentFont = '';

function getContext(): CanvasRenderingContext2D {
  if (!sharedContext) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('kdatagrid-core: no se pudo obtener contexto 2D para medir texto.');
    sharedContext = ctx;
  }
  return sharedContext;
}

export function measureTextWidth(text: string, font: Font, override?: GridVisualStyle): number {
  const ctx = getContext();
  const next = `${override?.fontStyle ?? font.style} ${override?.fontWeight ?? font.weight} ${font.sizeAndFamily}`;
  if (currentFont !== next) {
    ctx.font = next;
    currentFont = next;
  }
  if (ctx.letterSpacing !== font.spacing) ctx.letterSpacing = font.spacing;
  if (!/[\r\n]/.test(text)) return ctx.measureText(text).width;
  let widest = 0;
  for (const line of text.split(/\r\n?|\n/)) widest = Math.max(widest, ctx.measureText(line).width);
  return widest;
}

export function measureTextCellPreferredWidth(text: string, context: WidthContext<unknown>): number {
  const { font, inset } = cellMetrics(context);
  return Math.ceil(measureTextWidth(text, font, context.resolvedStyle) + inset);
}
