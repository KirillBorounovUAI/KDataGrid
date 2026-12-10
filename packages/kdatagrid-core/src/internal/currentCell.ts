// Contrato en ../../../../engineering/specs/08-navigation-and-focus.md

import type { GridState } from './state';
import { navigateToRevealRow } from './deferredNavigation';

export function ensureRowVisible<T>(g: GridState<T>, targetViewIndex: number): void {
  navigateToRevealRow(g, targetViewIndex);
}

export function ensureColumnVisible<T>(g: GridState<T>, columnIndex: number): void {
  const span = g.columnSpans.get(columnIndex);
  if (!span || span.frozen) return;

  const viewport = g.scrollViewportEl;
  const left = viewport.scrollLeft + g.frozenWidth;
  const right = viewport.scrollLeft + viewport.clientWidth;
  if (span.right - span.left > right - left) {
    // Una columna más ancha que el espacio útil puede estar en plena lectura.
    if (span.right <= left || span.left >= right) viewport.scrollLeft = span.left - g.frozenWidth;
  } else if (span.left < left) {
    viewport.scrollLeft = span.left - g.frozenWidth;
  } else if (span.right > right) {
    viewport.scrollLeft = span.right - viewport.clientWidth;
  }
}

export function ensureCurrentCellVisible<T>(g: GridState<T>): void {
  if (!g.currentCell) return;
  ensureRowVisible(g, g.currentCell.viewIndex);
  ensureColumnVisible(g, g.currentCell.columnIndex);
}

export function initializeCurrentCell<T>(g: GridState<T>): void {
  g.anchorViewIndex = null;
  if (g.viewCount === 0 || g.visibleOrderedColumns.length === 0) {
    g.currentCell = null;
    return;
  }
  g.currentCell = { viewIndex: 0, columnIndex: g.visibleOrderedColumns[0].columnIndex };
}
