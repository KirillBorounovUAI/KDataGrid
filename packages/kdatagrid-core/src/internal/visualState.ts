// Contrato en ../../../../engineering/specs/07-selection.md

import type { GridState } from './state';
import { isRowSelected } from './selection';

// La modalidad sólo cambia el dibujo. Las clases de posición siguen disponibles para los temas.
export function refreshCurrentIndicators<T>(g: GridState<T>): void {
  const { currentCellIndicator, currentRowIndicator } = g.rootPresentation;
  const hideCell = currentCellIndicator === 'never' || (currentCellIndicator === 'keyboard' && !g.keyboardNavigation);
  const overlap = !hideCell && g.currentCell !== null && g.currentCell.columnIndex === g.visibleOrderedColumns[0]?.columnIndex;
  g.rowsHostEl.toggleAttribute('data-kdg-hide-cell', hideCell);
  g.rowsHostEl.toggleAttribute('data-kdg-hide-row-mark', currentRowIndicator === 'never' || (currentRowIndicator === 'auto' && overlap));
}

export function refreshRowVisualState<T>(g: GridState<T>): void {
  refreshCurrentIndicators(g);
  for (const node of g.activeRows) {
    if (node.boundViewIndex === null || node.boundSourceIndex === null) continue;

    const selected = isRowSelected(g.selection, node.boundSourceIndex);
    node.el.classList.toggle('kdg-row-selected', selected);

    const isCurrentRow = g.currentCell !== null && g.currentCell.viewIndex === node.boundViewIndex;
    node.el.classList.toggle('kdg-row-current', isCurrentRow);

    for (const slot of node.cellSlots) {
      const isCurrentCell = isCurrentRow && g.currentCell!.columnIndex === slot.columnIndex;
      slot.cellNode.classList.toggle('kdg-cell-current', isCurrentCell);
    }
  }
}

export function notifySelectionChanged<T>(g: GridState<T>): void {
  refreshRowVisualState(g);
  for (const listener of g.selectionListeners) listener();
}
