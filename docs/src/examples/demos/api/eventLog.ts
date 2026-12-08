import type { GridEventMap, GridEventName, GridPointerTarget, SelectionSnapshot } from 'kdatagrid-core';

/** Avisos de cambio que se registran tal cual llegan. */
export const LOGGED_EVENTS: GridEventName[] = [
  'selectionChange',
  'currentCellChange',
  'sortChange',
  'firstVisibleRowChange',
  'columnWidthChange',
  'columnResizeEnd',
  'columnOrderChange',
  'columnVisibilityChange',
  'datasetChange',
  'doubleClick',
];

export function describeTarget(target: GridPointerTarget): string {
  switch (target.kind) {
    case 'cell':
      return `celda (fila ${target.sourceIndex}, columna ${target.columnIndex})`;
    case 'row':
      return `fila ${target.sourceIndex}`;
    case 'columnHeader':
      return `encabezado de la columna ${target.columnIndex}`;
    default:
      return 'grilla';
  }
}

function describeValue(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === 'object') {
    const snapshot = value as Partial<SelectionSnapshot>;
    if (typeof snapshot.sourceIndices === 'function') return `${snapshot.count} filas`;
    const dataset = value as { rowCount?: number; getRow?: unknown };
    if (typeof dataset.getRow === 'function') return `datos (${dataset.rowCount} filas)`;
    return JSON.stringify(value);
  }
  return String(value);
}

// #region describe
/** Una línea con lo que trae cualquier evento de la grilla. */
export function describeEvent<K extends GridEventName>(name: K, event: GridEventMap[K]): string {
  const data = event as unknown as Record<string, unknown>;
  if (name === 'keyDown') {
    const key = (data.nativeEvent as KeyboardEvent).key;
    return `tecla ${key === ' ' ? 'Space' : key} · celda actual ${describeValue(data.currentCell)}`;
  }
  if (name === 'click' || name === 'doubleClick' || name === 'contextMenu') return describeTarget(data.target as GridPointerTarget);
  if (name === 'columnResizeEnd') return `columna ${String(data.columnIndex)}: ${String(data.initialWidth)} px → ${String(data.finalWidth)} px`;
  if (name === 'ready' || name === 'destroy') return '';
  // Los avisos de cambio traen el estado anterior, el nuevo y la causa.
  const column = 'columnIndex' in data ? `columna ${String(data.columnIndex)}: ` : '';
  return `${column}${describeValue(data.previous)} → ${describeValue(data.current)} · reason: ${String(data.reason)}`;
}
// #endregion describe
