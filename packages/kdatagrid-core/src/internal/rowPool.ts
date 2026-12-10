// Contrato en ../../../../engineering/specs/04-virtualization.md

import { bindFrozenPosition } from './columnGeometry';
import type { Dataset } from '../types';
import type { ColumnRuntime } from './columns';
import { getDisplayValue, wrapModeClassName } from './columns';

export interface CellRuntimeSlot {
  cellNode: HTMLDivElement;
  contentHost: HTMLDivElement;
  columnIndex: number;
  boundRenderer: unknown;
  renderedGeneration: number | null;
  renderedSourceIndex: number | null;
  cleanup: (() => void) | null;
  lastCellClassName: string;
}

export interface RowNode {
  el: HTMLDivElement;
  cellSlots: CellRuntimeSlot[];
  boundViewIndex: number | null;
  boundSourceIndex: number | null;
  lastRowClassName: string;
}

function createCellSlot<T>(doc: Document, column: ColumnRuntime<T>, displayPosition: number | undefined): CellRuntimeSlot {
  const cellNode = doc.createElement('div');
  cellNode.className = 'kdg-cell';
  bindFrozenPosition(cellNode, column);
  if (displayPosition !== undefined) cellNode.style.gridColumn = String(displayPosition);

  const contentHost = doc.createElement('div');
  contentHost.className = `kdg-cell-content-host ${wrapModeClassName(column.wrapMode)}`;
  cellNode.appendChild(contentHost);

  return {
    cellNode,
    contentHost,
    columnIndex: column.columnIndex,
    boundRenderer: null,
    renderedGeneration: null,
    renderedSourceIndex: null,
    cleanup: null,
    lastCellClassName: '',
  };
}

export function createRowNode<T>(
  doc: Document,
  columnsInColumnIndexOrder: ColumnRuntime<T>[],
  displayPositions: Map<number, number>,
): RowNode {
  const el = doc.createElement('div');
  el.className = 'kdg-row';
  const cellSlots: CellRuntimeSlot[] = new Array(columnsInColumnIndexOrder.length);

  for (let i = 0; i < columnsInColumnIndexOrder.length; i++) {
    const column = columnsInColumnIndexOrder[i];
    const slot = createCellSlot(doc, column, displayPositions.get(column.columnIndex));
    el.appendChild(slot.cellNode);
    cellSlots[i] = slot;
  }

  return { el, cellSlots, boundViewIndex: null, boundSourceIndex: null, lastRowClassName: '' };
}

export function createRowShell(doc: Document): HTMLDivElement {
  const el = doc.createElement('div');
  el.className = 'kdg-row';
  return el;
}

function runCellCleanup(slot: CellRuntimeSlot): void {
  slot.cleanup?.();
  slot.cleanup = null;
}

function releaseCellSlot<T>(slot: CellRuntimeSlot, column: ColumnRuntime<T> | undefined): void {
  if (column?.kind === 'extension') {
    if (slot.renderedSourceIndex !== null) column.extensionRuntime?.instance?.unbindCell(slot.contentHost);
  } else {
    runCellCleanup(slot);
  }
  slot.boundRenderer = null;
  slot.renderedGeneration = null;
  slot.renderedSourceIndex = null;
}

export function removeCellSlot<T>(node: RowNode, column: ColumnRuntime<T>): void {
  const index = node.cellSlots.findIndex((s) => s.columnIndex === column.columnIndex);
  if (index < 0) return;
  const slot = node.cellSlots[index];
  releaseCellSlot(slot, column);
  slot.cellNode.remove();
  node.cellSlots.splice(index, 1);
}

export function addCellSlot<T>(doc: Document, node: RowNode, column: ColumnRuntime<T>): CellRuntimeSlot {
  const slot = createCellSlot(doc, column, undefined);
  let index = node.cellSlots.findIndex((s) => s.columnIndex > column.columnIndex);
  if (index < 0) index = node.cellSlots.length;
  node.el.insertBefore(slot.cellNode, node.cellSlots[index]?.cellNode ?? null);
  node.cellSlots.splice(index, 0, slot);
  return slot;
}

function bindExtensionCellSlot<T>(slot: CellRuntimeSlot, column: ColumnRuntime<T>, row: T, sourceIndex: number, viewIndex: number, viewGeneration: number): void {
  const instance = column.extensionRuntime?.instance;
  if (!instance) return;

  const sameIdentity = slot.renderedGeneration === viewGeneration && slot.renderedSourceIndex === sourceIndex;
  if (sameIdentity) return;

  if (slot.renderedSourceIndex !== null) instance.unbindCell(slot.contentHost);
  instance.bindCell(slot.contentHost, { row, sourceIndex, viewIndex });
  slot.renderedGeneration = viewGeneration;
  slot.renderedSourceIndex = sourceIndex;
}

// En logicalCell, el slot ya identifica la columna. La generación distingue dos usos del mismo índice.
export function bindCellSlot<T>(slot: CellRuntimeSlot, column: ColumnRuntime<T>, row: T, sourceIndex: number, viewIndex: number, viewGeneration: number): void {
  if (column.kind === 'extension') {
    bindExtensionCellSlot(slot, column, row, sourceIndex, viewIndex, viewGeneration);
    return;
  }

  const renderer = column.renderer;
  const lifetime = renderer.lifetime ?? 'slot';

  if (lifetime === 'logicalCell') {
    const sameIdentity =
      slot.boundRenderer === renderer && slot.renderedGeneration === viewGeneration && slot.renderedSourceIndex === sourceIndex;
    if (sameIdentity) return;
  }

  runCellCleanup(slot);
  const displayValue = getDisplayValue(column, row);
  const cleanup = renderer.render(slot.contentHost, displayValue, {
    row,
    sourceIndex,
    columnIndex: column.columnIndex,
    wrapMode: column.wrapMode,
  });
  slot.cleanup = typeof cleanup === 'function' ? cleanup : null;
  slot.boundRenderer = renderer;
  slot.renderedGeneration = viewGeneration;
  slot.renderedSourceIndex = sourceIndex;
}

export function bindRowNode<T>(
  node: RowNode,
  viewIndex: number,
  sourceIndex: number,
  columns: ColumnRuntime<T>[],
  dataset: Dataset<T>,
  viewGeneration: number,
): T {
  const row = dataset.getRow(sourceIndex);
  node.boundViewIndex = viewIndex;
  node.boundSourceIndex = sourceIndex;

  for (const slot of node.cellSlots) {
    const column = columns.find((c) => c.columnIndex === slot.columnIndex);
    if (!column) continue;
    bindCellSlot(slot, column, row, sourceIndex, viewIndex, viewGeneration);
  }

  return row;
}

export function unbindRowNode<T>(node: RowNode, columns: ColumnRuntime<T>[]): void {
  for (const slot of node.cellSlots) {
    releaseCellSlot(
      slot,
      columns.find((c) => c.columnIndex === slot.columnIndex),
    );
  }
  node.boundViewIndex = null;
  node.boundSourceIndex = null;
}
