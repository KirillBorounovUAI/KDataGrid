// Contrato en ../../../../engineering/specs/05-scrolling-and-geometry.md

import type { GridState } from './state';
import type { RowNode } from './rowPool';

export interface VerticalEdges {
  top: number;
  bottom: number;
}

// Comparar bordes en el mismo espacio de coordenadas. Las dimensiones enteras del DOM pierden intersecciones subpíxel.
export function measureViewport<T>(g: GridState<T>): VerticalEdges {
  beforeMeasure?.();
  return g.rowsHostEl.getBoundingClientRect();
}

export function measureRow(node: RowNode): VerticalEdges {
  beforeMeasure?.();
  return node.el.getBoundingClientRect();
}

let beforeMeasure: (() => void) | null = null;

// Acotar el hook de medición a la operación y restaurar el anterior incluso si falla.
export function withMeasurePreparation<R>(prepare: () => void, fn: () => R): R {
  const previous = beforeMeasure;
  beforeMeasure = prepare;
  try {
    return fn();
  } finally {
    beforeMeasure = previous;
  }
}

export function prepareMeasure(): void {
  beforeMeasure?.();
}

export function intersectsViewport(row: VerticalEdges, viewport: VerticalEdges): boolean {
  return Math.min(row.bottom, viewport.bottom) > Math.max(row.top, viewport.top);
}

export function fitsInViewport(row: VerticalEdges, viewport: VerticalEdges): boolean {
  return row.top >= viewport.top && row.bottom <= viewport.bottom;
}
