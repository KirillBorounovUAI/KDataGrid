// Contrato en ../../../../engineering/specs/10-styling.md

import type { GridState } from './state';
import type { RowNode, CellRuntimeSlot } from './rowPool';
import type { ColumnRuntime } from './columns';
import { resolveClassNameValue, isStyleResolver, applyVisualStyleVars, updateConsumerClassName } from './styling';

export function applyRowAndCellStyling<T>(g: GridState<T>, node: RowNode, row: T): void {
  const viewIndex = node.boundViewIndex!;

  node.el.classList.toggle('kdg-row-alternate', (viewIndex & 1) === 1);

  const nextRowClassName = resolveClassNameValue(g.rowClassName, row);
  updateConsumerClassName(node.el, node.lastRowClassName, nextRowClassName);
  node.lastRowClassName = nextRowClassName;

  const rowStyleValue = typeof g.rowStyle === 'function' ? g.rowStyle(row) : g.rowStyle;
  applyVisualStyleVars(node.el, 'row', rowStyleValue);

  for (const slot of node.cellSlots) {
    const column = g.mountedColumns.find((c) => c.columnIndex === slot.columnIndex);
    if (!column) continue;
    applyCellStyling(column, slot, row);
  }
}

export function applyCellStyling<T>(column: ColumnRuntime<T>, slot: CellRuntimeSlot, row: T): void {
  const nextCellClassName = resolveClassNameValue(column.cellClassName, row);
  updateConsumerClassName(slot.cellNode, slot.lastCellClassName, nextCellClassName);
  slot.lastCellClassName = nextCellClassName;

  if (isStyleResolver(column.cellStyle)) applyVisualStyleVars(slot.cellNode, 'cell', column.cellStyle(row));
  else applyVisualStyleVars(slot.cellNode, 'static', column.cellStyle);
}
