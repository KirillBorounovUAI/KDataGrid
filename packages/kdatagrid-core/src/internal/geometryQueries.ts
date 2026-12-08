// Contrato en ../../../../engineering/specs/05-scrolling-and-geometry.md

import type { GridState } from './state';
import type { RowNode } from './rowPool';
import type { VerticalEdges } from './verticalGeometry';
import { fitsInViewport, intersectsViewport, measureRow, measureViewport } from './verticalGeometry';

export function findRowNodeBySource<T>(g: GridState<T>, sourceIndex: number): RowNode | null {
  for (const node of g.activeRows) {
    if (node.boundSourceIndex === sourceIndex) return node;
  }
  return null;
}

export function isRowNodeVisible<T>(g: GridState<T>, node: RowNode, viewport: VerticalEdges = measureViewport(g)): boolean {
  return intersectsViewport(measureRow(node), viewport);
}

function columnSpan<T>(g: GridState<T>, columnIndex: number): { left: number; right: number } | null {
  const pos = g.visibleOrderedColumns.findIndex((c) => c.columnIndex === columnIndex);
  if (pos < 0) return null;
  let left = 0;
  for (let i = 0; i < pos; i++) left += g.resolvedColumnWidths[i] ?? 0;
  return { left, right: left + (g.resolvedColumnWidths[pos] ?? 0) };
}

export function isColumnInViewport<T>(g: GridState<T>, columnIndex: number): boolean {
  const span = columnSpan(g, columnIndex);
  if (!span || span.right <= span.left) return false;
  const scrollLeft = g.bodyViewportEl.scrollLeft;
  return span.right > scrollLeft && span.left < scrollLeft + g.bodyViewportEl.clientWidth;
}

export function isRowVisible<T>(g: GridState<T>, sourceIndex: number): boolean {
  const node = findRowNodeBySource(g, sourceIndex);
  return node !== null && isRowNodeVisible(g, node);
}

export function isCellVisible<T>(g: GridState<T>, sourceIndex: number, columnIndex: number): boolean {
  return isRowVisible(g, sourceIndex) && isColumnInViewport(g, columnIndex);
}

export function isRowShown<T>(g: GridState<T>, sourceIndex: number): boolean {
  const node = findRowNodeBySource(g, sourceIndex);
  if (!node) return false;
  const viewport = measureViewport(g);
  const row = measureRow(node);
  return row.bottom - row.top <= viewport.bottom - viewport.top ? fitsInViewport(row, viewport) : intersectsViewport(row, viewport);
}

export function countFullyVisibleRows<T>(g: GridState<T>): number {
  const viewport = measureViewport(g);
  let count = 0;
  for (const node of g.activeRows) {
    if (fitsInViewport(measureRow(node), viewport)) count++;
  }
  return count;
}

export function getRowRect<T>(g: GridState<T>, sourceIndex: number): DOMRect | null {
  const node = findRowNodeBySource(g, sourceIndex);
  if (!node || !isRowNodeVisible(g, node)) return null;
  return node.el.getBoundingClientRect();
}

export function getCellRect<T>(g: GridState<T>, sourceIndex: number, columnIndex: number): DOMRect | null {
  const node = findRowNodeBySource(g, sourceIndex);
  if (!node || !isRowNodeVisible(g, node) || !isColumnInViewport(g, columnIndex)) return null;
  const slot = node.cellSlots.find((s) => s.columnIndex === columnIndex);
  return slot ? slot.cellNode.getBoundingClientRect() : null;
}

export function getHeaderRect<T>(g: GridState<T>, columnIndex: number): DOMRect | null {
  if (!isColumnInViewport(g, columnIndex)) return null;
  const cell = g.headerContentEl.querySelector<HTMLElement>(`.kdg-header-cell[data-column-index="${columnIndex}"]`);
  return cell ? cell.getBoundingClientRect() : null;
}
