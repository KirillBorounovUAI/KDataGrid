// Contrato en ../../../../engineering/specs/07-selection.md

import type { GridState } from './state';
import { isRowSelected } from './selection';

export function refreshRowVisualState<T>(g: GridState<T>): void {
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
