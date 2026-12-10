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

export function isColumnInViewport<T>(g: GridState<T>, columnIndex: number): boolean {
  const span = g.columnSpans.get(columnIndex);
  if (!span || span.right <= span.left) return false;
  const { scrollLeft, clientWidth } = g.scrollViewportEl;
  return clientWidth > 0 && (span.frozen ||
    (span.right > scrollLeft + g.frozenWidth && span.left < scrollLeft + clientWidth));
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
