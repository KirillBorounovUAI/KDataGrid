// Contrato en ../../../../engineering/specs/03-columns.md

import type { ColumnRuntime } from './columns';
import type { GridState } from './state';
import { refreshCurrentIndicators } from './visualState';
import { visibleColumnsInDisplayOrder, computeResolvedWidths, computeColumnTemplate, columnDisplayPositions } from './columns';

const MIN_SCROLLABLE_WIDTH = 40;

export function refreshVisibleColumns<T>(g: GridState<T>): void {
  g.visibleOrderedColumns = visibleColumnsInDisplayOrder(g.columns);
}

export function updateColumnGeometry<T>(g: GridState<T>): void {
  refreshVisibleColumns(g);
  const viewportWidth = g.scrollViewportEl.clientWidth;
  const widths = computeResolvedWidths(g.visibleOrderedColumns, viewportWidth);
  const style = g.scrollViewportEl.style;
  style.setProperty('--kdg-col-template', computeColumnTemplate(widths));
  const total = widths.reduce((a, b) => a + b, 0);
  style.setProperty('--_kdg-columns-width', total + 'px');

  // Liberar desde la derecha sin modificar el orden ni las preferencias.
  const limit = total > viewportWidth ? viewportWidth - MIN_SCROLLABLE_WIDTH : -1;
  let left = 0;
  let count = 0;
  g.frozenWidth = 0;
  g.columnSpans.clear();
  for (const [i, column] of g.visibleOrderedColumns.entries()) {
    const right = left + widths[i];
    const frozen = column.frozen && right <= limit;
    g.columnSpans.set(column.columnIndex, { left, right, frozen });
    if (column.frozen) {
      const key = '--_kdg-frozen-' + column.columnIndex;
      style.setProperty(key + '-position', frozen ? 'sticky' : '');
      style.setProperty(key + '-left', frozen ? left + 'px' : '');
      // El agarre del encabezado anterior sobresale sobre el siguiente.
      style.setProperty(key + '-layer', frozen ? String(g.visibleOrderedColumns.length - i + 2) : '');
      if (frozen) {
        count++;
        g.frozenWidth = right;
      }
    }
    left = right;
  }
  g.scrollViewportEl.toggleAttribute('data-kdg-frozen', count > 0);
  style.setProperty('--_kdg-frozen-count', String(count));
  style.setProperty('--_kdg-marker-layer', String(g.visibleOrderedColumns.length + 3));
}

// Un cambio de ancho actualiza sólo las variables compartidas por las filas.
export function bindFrozenPosition<T>(el: HTMLElement, column: ColumnRuntime<T>): void {
  if (!column.frozen) return;
  const key = '--_kdg-frozen-' + column.columnIndex;
  el.style.position = 'var(' + key + '-position, relative)';
  el.style.left = 'var(' + key + '-left, auto)';
  el.style.zIndex = 'var(' + key + '-layer, auto)';
}

export function syncEmptyColumns<T>(g: GridState<T>): void {
  const columns = g.rootPresentation.emptyArea === 'rows' ? g.visibleOrderedColumns : [];
  g.emptyAreaEl.replaceChildren(...columns.map((column, index) => {
    const divider = g.doc.createElement('span');
    divider.className = 'kdg-empty-column';
    divider.style.gridColumn = String(index + 1);
    bindFrozenPosition(divider, column);
    return divider;
  }));
}

export function resolvedWidthOf<T>(g: GridState<T>, columnIndex: number): number | undefined {
  const span = g.columnSpans.get(columnIndex);
  return span && span.right - span.left;
}

// Mover visualmente sin perder la identidad del contenido montado.
export function applyColumnReorderGeometry<T>(g: GridState<T>): void {
  updateColumnGeometry(g);
  syncEmptyColumns(g);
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
