// Contrato en ../../../../engineering/specs/08-navigation-and-focus.md

import type { GridState } from './state';
import { navigateToRevealRow } from './deferredNavigation';

export function ensureRowVisible<T>(g: GridState<T>, targetViewIndex: number): void {
  navigateToRevealRow(g, targetViewIndex);
}

export function ensureColumnVisible<T>(g: GridState<T>, columnIndex: number): void {
  const columns = g.visibleOrderedColumns;
  const pos = columns.findIndex((c) => c.columnIndex === columnIndex);
  if (pos < 0) return;

  let left = 0;
  for (let i = 0; i < pos; i++) left += g.resolvedColumnWidths[i] ?? 0;
  const right = left + (g.resolvedColumnWidths[pos] ?? 0);
  const viewportWidth = g.bodyViewportEl.clientWidth;
  const scrollLeft = g.bodyViewportEl.scrollLeft;

  if (left < scrollLeft) {
    g.bodyViewportEl.scrollLeft = left;
  } else if (right > scrollLeft + viewportWidth) {
    g.bodyViewportEl.scrollLeft = right - viewportWidth;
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
