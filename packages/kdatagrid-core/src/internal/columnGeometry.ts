// Contrato en ../../../../engineering/specs/03-columns.md

import type { GridState } from './state';
import { refreshCurrentIndicators } from './visualState';
import { visibleColumnsInDisplayOrder, computeResolvedWidths, computeColumnTemplate, columnDisplayPositions } from './columns';

export function refreshVisibleColumns<T>(g: GridState<T>): void {
  g.visibleOrderedColumns = visibleColumnsInDisplayOrder(g.columns);
}

export function updateColumnGeometry<T>(g: GridState<T>): void {
  refreshVisibleColumns(g);
  const viewportWidth = g.bodyViewportEl.clientWidth;
  g.resolvedColumnWidths = computeResolvedWidths(g.visibleOrderedColumns, viewportWidth);
  g.rootEl.style.setProperty('--kdg-col-template', computeColumnTemplate(g.resolvedColumnWidths));
}

export function resolvedWidthOf<T>(g: GridState<T>, columnIndex: number): number | undefined {
  const pos = g.visibleOrderedColumns.findIndex((c) => c.columnIndex === columnIndex);
  return pos >= 0 ? g.resolvedColumnWidths[pos] : undefined;
}

// Mover visualmente sin perder la identidad del contenido montado.
export function applyColumnReorderGeometry<T>(g: GridState<T>): void {
  updateColumnGeometry(g);
  refreshCurrentIndicators(g);
  const positions = columnDisplayPositions(g.visibleOrderedColumns);

  g.headerContentEl.querySelectorAll<HTMLElement>('.kdg-header-cell').forEach((cell) => {
    const pos = positions.get(Number(cell.dataset.columnIndex));
    if (pos !== undefined) cell.style.gridColumn = String(pos);
  });

  for (const node of g.activeRows.concat(g.detachedPool)) {
    for (const slot of node.cellSlots) {
      const pos = positions.get(slot.columnIndex);
      if (pos !== undefined) slot.cellNode.style.gridColumn = String(pos);
    }
  }

  updateResizeHandleLastClass(g);
}

export function updateResizeHandleLastClass<T>(g: GridState<T>): void {
  const lastVisible = g.visibleOrderedColumns[g.visibleOrderedColumns.length - 1];
  g.headerContentEl.querySelectorAll<HTMLElement>('.kdg-resize-handle').forEach((handle) => {
    const cell = handle.closest<HTMLElement>('.kdg-header-cell');
    const columnIndex = cell?.dataset.columnIndex !== undefined ? Number(cell.dataset.columnIndex) : NaN;
    handle.classList.toggle('kdg-resize-handle-last', lastVisible !== undefined && columnIndex === lastVisible.columnIndex);
  });
}
