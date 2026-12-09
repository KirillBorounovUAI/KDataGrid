// Contrato en ../../../../engineering/specs/12-public-api.md

import type { AutoSizeMode, CellRef, Dataset, ScrollPageDirection, SelectionSnapshot, SortDescriptor } from '../types';
import type { GridState } from './state';
import type { ColumnRuntime } from './columns';
import { columnsInDisplayOrder } from './columns';
import { refreshVisibleColumns } from './columnGeometry';
import { reorderColumn } from './columnReorder';
import { autoSizeColumn, autoSizeColumns } from './columnAutosize';
import { toDataset } from './dataset';
import { IntervalSet, rangeArrayCount, rangesFromIndices } from './intervalSet';
import type { IndexRange } from './intervalSet';
import {
  addRangesToSelection,
  clearSelection,
  computeAggregateState,
  deselectRow,
  isRowSelected,
  removeRangesFromSelection,
  replaceSelectionWithRanges,
  selectAll,
  selectOnly,
  selectRow,
  selectedCount,
  selectionMatchesRanges,
  toggleRow,
} from './selection';
import { GridSelectionSnapshot, captureSelectionSnapshot, selectionSnapshotsEqual } from './selectionSnapshot';
import { applySortDescriptors, selectViewRangeReplace, sourceIndexAt, toggleColumnSort, viewIndexOfSource } from './sortEngine';
import { ensureColumnVisible, ensureRowVisible, initializeCurrentCell } from './currentCell';
import { navigateByRows, navigateToFirstRow } from './deferredNavigation';
import { isColumnInViewport, isRowShown } from './geometryQueries';
import { requestPresentation } from './pending';
import {
  attributeChange,
  attributeChanges,
  syncPresentation,
  trackColumnOrder,
  trackColumnVisibility,
  trackColumnWidth,
  trackDataset,
} from './transaction';

const EMPTY_SORT: readonly SortDescriptor[] = Object.freeze([]) as readonly SortDescriptor[];

export function assertSourceIndex<T>(g: GridState<T>, sourceIndex: number): void {
  if (!Number.isInteger(sourceIndex) || sourceIndex < 0 || sourceIndex >= g.dataset.rowCount) {
    throw new RangeError(`KDataGrid: sourceIndex out of range: ${String(sourceIndex)} (rowCount = ${g.dataset.rowCount}).`);
  }
}

export function assertViewIndex<T>(g: GridState<T>, viewIndex: number): void {
  if (!Number.isInteger(viewIndex) || viewIndex < 0 || viewIndex >= g.viewCount) {
    throw new RangeError(`KDataGrid: viewIndex out of range: ${String(viewIndex)} (view row count = ${g.viewCount}).`);
  }
}

export function requireColumn<T>(g: GridState<T>, columnIndex: number): ColumnRuntime<T> {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= g.columns.length) {
    throw new RangeError(`KDataGrid: columnIndex out of range: ${String(columnIndex)} (column count = ${g.columns.length}).`);
  }
  return g.columns[columnIndex];
}

export function requireCell<T>(g: GridState<T>, cell: CellRef): ColumnRuntime<T> {
  if (cell === null || typeof cell !== 'object') throw new TypeError('KDataGrid: expected a CellRef ({ sourceIndex, columnIndex }).');
  assertSourceIndex(g, cell.sourceIndex);
  return requireColumn(g, cell.columnIndex);
}

function selectionMutated<T>(g: GridState<T>): true {
  requestPresentation(g, { visual: true, selection: true });
  return true;
}

// Validar el conjunto antes de alterar la selección. Dos índices de vista contiguos pueden estar separados en origen.
function collectSourceRanges<T>(g: GridState<T>, sourceIndices: Iterable<number>): IndexRange[] {
  const list: number[] = [];
  for (const sourceIndex of sourceIndices) {
    assertSourceIndex(g, sourceIndex);
    list.push(sourceIndex);
  }
  return rangesFromIndices(list);
}

export function selectRows<T>(g: GridState<T>, target: number | Iterable<number>): boolean {
  if (typeof target === 'number') {
    assertSourceIndex(g, target);
    if (isRowSelected(g.selection, target)) return false;
    if (g.multiSelect) selectRow(g.selection, target);
    else selectOnly(g.selection, target);
    return selectionMutated(g);
  }

  const ranges = collectSourceRanges(g, target);
  if (ranges.length === 0) return false;
  if (!g.multiSelect) {
    if (rangeArrayCount(ranges) > 1) return false;
    const only = ranges[0][0];
    if (isRowSelected(g.selection, only)) return false;
    selectOnly(g.selection, only);
    return selectionMutated(g);
  }
  const before = selectedCount(g.selection, g.viewCount);
  addRangesToSelection(g.selection, ranges);
  return selectedCount(g.selection, g.viewCount) === before ? false : selectionMutated(g);
}

export function deselectRows<T>(g: GridState<T>, target: number | Iterable<number>): boolean {
  if (typeof target === 'number') {
    assertSourceIndex(g, target);
    if (!isRowSelected(g.selection, target)) return false;
    deselectRow(g.selection, target);
    return selectionMutated(g);
  }

  const ranges = collectSourceRanges(g, target);
  if (ranges.length === 0) return false;
  const before = selectedCount(g.selection, g.viewCount);
  removeRangesFromSelection(g.selection, ranges);
  return selectedCount(g.selection, g.viewCount) === before ? false : selectionMutated(g);
}

export function toggleRowSelection<T>(g: GridState<T>, sourceIndex: number): boolean {
  assertSourceIndex(g, sourceIndex);
  toggleRow(g.selection, sourceIndex, g.multiSelect);
  return selectionMutated(g);
}

export function selectOnlyRow<T>(g: GridState<T>, sourceIndex: number): boolean {
  assertSourceIndex(g, sourceIndex);
  if (isRowSelected(g.selection, sourceIndex) && selectedCount(g.selection, g.viewCount) === 1) return false;
  selectOnly(g.selection, sourceIndex);
  return selectionMutated(g);
}

export function selectAllRows<T>(g: GridState<T>): boolean {
  if (!g.multiSelect) return false;
  if (g.viewCount === 0 || computeAggregateState(g.selection, g.viewCount) === 'all') return false;
  selectAll(g.selection, g.multiSelect);
  return selectionMutated(g);
}

export function clearRowSelection<T>(g: GridState<T>): boolean {
  if (selectedCount(g.selection, g.viewCount) === 0) return false;
  clearSelection(g.selection);
  return selectionMutated(g);
}

function isIterable(value: unknown): value is Iterable<number> {
  return value !== null && value !== undefined && typeof (value as Iterable<number>)[Symbol.iterator] === 'function';
}

// Distinguir una captura de un iterable explícito incluso cuando provienen de otra copia del paquete.
export function replaceRowSelection<T>(g: GridState<T>, source: SelectionSnapshot | Iterable<number>): boolean {
  if (source instanceof GridSelectionSnapshot) {
    if (source.token !== g.datasetToken) return false;
    if (!g.multiSelect && source.count > 1) return false;
    if (selectionSnapshotsEqual(captureSelectionSnapshot(g), source)) return false;
    g.selection.allSelected = source.allSelected;
    g.selection.set = IntervalSet.fromRanges(source.ranges);
    return selectionMutated(g);
  }

  if (!isIterable(source)) {
    if (source !== null && typeof source === 'object' && typeof (source as SelectionSnapshot).sourceIndices === 'function') return false;
    throw new TypeError('KDataGrid: selection.replace() expects a SelectionSnapshot or an iterable of sourceIndex.');
  }

  const ranges = collectSourceRanges(g, source);
  if (!g.multiSelect && rangeArrayCount(ranges) > 1) return false;
  if (selectionMatchesRanges(g.selection, g.viewCount, ranges)) return false;
  replaceSelectionWithRanges(g.selection, ranges);
  return selectionMutated(g);
}

export function selectRangeToViewIndex<T>(g: GridState<T>, targetViewIndex: number): boolean {
  assertViewIndex(g, targetViewIndex);
  const before = captureSelectionSnapshot(g);

  if (!g.multiSelect) {
    toggleRow(g.selection, sourceIndexAt(g, targetViewIndex), false);
  } else if (g.anchorViewIndex === null) {
    selectOnly(g.selection, sourceIndexAt(g, targetViewIndex));
    g.anchorViewIndex = targetViewIndex;
  } else {
    selectViewRangeReplace(g, g.anchorViewIndex, targetViewIndex);
  }

  return selectionSnapshotsEqual(before, captureSelectionSnapshot(g)) ? false : selectionMutated(g);
}

export function replaceDataset<T>(g: GridState<T>, input: Dataset<T> | readonly T[]): void {
  attributeChanges(g);
  trackDataset(g);
  g.dataset = toDataset(input);
  g.datasetToken = {};
  g.viewCount = g.dataset.rowCount;
  g.firstVisibleRowIndex = 0;
  g.viewOrder = null;
  g.viewIndexBySource = null;
  g.sortDescriptors = EMPTY_SORT;
  g.viewGeneration++;
  clearSelection(g.selection);
  initializeCurrentCell(g);

  attributeChanges(g, 'dataset');

  requestPresentation(g, { rebind: true, epoch: true, sortGlyphs: true, selection: true, reconcile: 2 });
}

function sortModelsEqual(a: readonly SortDescriptor[], b: readonly SortDescriptor[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].columnIndex !== b[i].columnIndex || a[i].direction !== b[i].direction) return false;
  }
  return true;
}

export function normalizeSortModel<T>(g: GridState<T>, model: readonly SortDescriptor[]): readonly SortDescriptor[] {
  if (!Array.isArray(model)) throw new TypeError('KDataGrid: expected a SortModel (array of { columnIndex, direction }).');
  const seen = new Set<number>();
  const result = model.map((descriptor) => {
    if (descriptor === null || typeof descriptor !== 'object') throw new TypeError('KDataGrid: invalid SortDescriptor.');
    const column = requireColumn(g, descriptor.columnIndex);
    if (column.kind !== 'data') throw new RangeError(`KDataGrid: column ${column.columnIndex} does not support sorting.`);
    if (descriptor.direction !== 'asc' && descriptor.direction !== 'desc') {
      throw new TypeError(`KDataGrid: invalid sort direction: ${String(descriptor.direction)} (expected "asc" or "desc").`);
    }
    if (seen.has(column.columnIndex)) throw new RangeError(`KDataGrid: column ${column.columnIndex} appears more than once in the SortModel.`);
    seen.add(column.columnIndex);
    return Object.freeze({ columnIndex: column.columnIndex, direction: descriptor.direction });
  });
  return result.length === 0 ? EMPTY_SORT : Object.freeze(result);
}

export function cycleColumnSort<T>(g: GridState<T>, columnIndex: number, additive: boolean): boolean {
  const next = toggleColumnSort(g, columnIndex, additive);
  return next !== g.sortDescriptors && applySortModel(g, normalizeSortModel(g, next));
}

export function applySortModel<T>(g: GridState<T>, model: readonly SortDescriptor[]): boolean {
  if (sortModelsEqual(g.sortDescriptors, model)) return false;
  attributeChanges(g);

  const currentSourceIndex = g.currentCell ? sourceIndexAt(g, g.currentCell.viewIndex) : null;
  const anchorSourceIndex = g.anchorViewIndex !== null ? sourceIndexAt(g, g.anchorViewIndex) : null;

  applySortDescriptors(g, model);
  g.viewGeneration++;

  if (g.currentCell && currentSourceIndex !== null) {
    const newViewIndex = viewIndexOfSource(g, currentSourceIndex);
    g.currentCell = { viewIndex: newViewIndex >= 0 ? newViewIndex : 0, columnIndex: g.currentCell.columnIndex };
  }
  if (anchorSourceIndex !== null) {
    const newAnchorViewIndex = viewIndexOfSource(g, anchorSourceIndex);
    g.anchorViewIndex = newAnchorViewIndex >= 0 ? newAnchorViewIndex : null;
  }

  attributeChange(g, 'sort');
  attributeChanges(g, 'sort');
  requestPresentation(g, { rebind: true, sortGlyphs: true, reconcile: 2 });
  return true;
}

export function setCurrentCell<T>(g: GridState<T>, cell: CellRef, ensureVisible: boolean): boolean {
  const column = requireCell(g, cell);
  if (!column.visible) return false;
  const viewIndex = viewIndexOfSource(g, cell.sourceIndex);
  if (viewIndex < 0) return false;

  const changed = !g.currentCell || g.currentCell.viewIndex !== viewIndex || g.currentCell.columnIndex !== column.columnIndex;
  if (changed) {
    g.currentCell = { viewIndex, columnIndex: column.columnIndex };
    requestPresentation(g, { visual: true });
  }
  if (ensureVisible) {
    syncPresentation(g);
    ensureRowVisible(g, viewIndex);
    ensureColumnVisible(g, column.columnIndex);
  }
  return changed;
}

export function setCurrentCellByViewIndex<T>(g: GridState<T>, viewIndex: number, columnIndex: number): boolean {
  assertViewIndex(g, viewIndex);
  const column = requireColumn(g, columnIndex);
  if (!column.visible) return false;
  if (g.currentCell && g.currentCell.viewIndex === viewIndex && g.currentCell.columnIndex === columnIndex) return false;
  g.currentCell = { viewIndex, columnIndex };
  requestPresentation(g, { visual: true });
  return true;
}

export function clearCurrentCell<T>(g: GridState<T>): boolean {
  if (!g.currentCell) return false;
  g.currentCell = null;
  requestPresentation(g, { visual: true });
  return true;
}

export function setColumnWidth<T>(g: GridState<T>, columnIndex: number, width: number): boolean {
  const column = requireColumn(g, columnIndex);
  if (typeof width !== 'number' || !Number.isFinite(width)) throw new RangeError(`KDataGrid: invalid column width: ${String(width)}.`);
  const next = Math.min(Math.max(width, column.minWidth), column.maxWidth);
  if (next === column.width) return false;
  trackColumnWidth(g, column);
  column.width = next;
  if (column.visible) requestPresentation(g, { geometry: true });
  return true;
}

function columnOrderChanged<T>(g: GridState<T>): void {
  refreshVisibleColumns(g);
  requestPresentation(g, { reorder: true });
}

export function moveColumn<T>(g: GridState<T>, columnIndex: number, displayIndex: number): boolean {
  const column = requireColumn(g, columnIndex);
  if (!Number.isInteger(displayIndex) || displayIndex < 0 || displayIndex >= g.columns.length) {
    throw new RangeError(`KDataGrid: displayIndex out of range: ${String(displayIndex)} (column count = ${g.columns.length}).`);
  }
  if (column.displayIndex === displayIndex) return false;
  trackColumnOrder(g);
  reorderColumn(g, columnIndex, displayIndex);
  columnOrderChanged(g);
  return true;
}

export function setColumnOrder<T>(g: GridState<T>, order: readonly number[]): boolean {
  if (!Array.isArray(order) || order.length !== g.columns.length) {
    throw new RangeError(`KDataGrid: column order must list every column exactly once (expected ${g.columns.length} entries).`);
  }
  const seen = new Set<number>();
  for (const columnIndex of order) {
    requireColumn(g, columnIndex);
    if (seen.has(columnIndex)) throw new RangeError(`KDataGrid: column ${columnIndex} appears more than once in the column order.`);
    seen.add(columnIndex);
  }

  let changed = false;
  for (let displayIndex = 0; displayIndex < order.length; displayIndex++) {
    if (g.columns[order[displayIndex]].displayIndex !== displayIndex) {
      changed = true;
      break;
    }
  }
  if (!changed) return false;

  trackColumnOrder(g);
  for (let displayIndex = 0; displayIndex < order.length; displayIndex++) g.columns[order[displayIndex]].displayIndex = displayIndex;
  columnOrderChanged(g);
  return true;
}

function fallbackColumnFor<T>(g: GridState<T>, hidden: ColumnRuntime<T>): ColumnRuntime<T> | null {
  const ordered = columnsInDisplayOrder(g.columns);
  const position = ordered.indexOf(hidden);
  for (let i = position + 1; i < ordered.length; i++) if (ordered[i].visible) return ordered[i];
  for (let i = position - 1; i >= 0; i--) if (ordered[i].visible) return ordered[i];
  return null;
}

export function setColumnVisible<T>(g: GridState<T>, columnIndex: number, visible: boolean): boolean {
  const column = requireColumn(g, columnIndex);
  const next = Boolean(visible);
  if (column.visible === next) return false;

  attributeChanges(g);
  trackColumnVisibility(g, column);
  column.visible = next;
  refreshVisibleColumns(g);

  if (!next && g.currentCell && g.currentCell.columnIndex === columnIndex) {
    const fallback = fallbackColumnFor(g, column);
    g.currentCell = fallback ? { viewIndex: g.currentCell.viewIndex, columnIndex: fallback.columnIndex } : null;
  }

  attributeChanges(g, 'columns');

  requestPresentation(g, { columns: true });
  return true;
}

export function autoSizeColumnByIndex<T>(g: GridState<T>, columnIndex: number, mode: AutoSizeMode | undefined): boolean {
  if (!requireColumn(g, columnIndex).visible) return false;
  return autoSizeColumn(g, columnIndex, mode);
}

export function autoSizeAllColumns<T>(g: GridState<T>, mode?: AutoSizeMode, indices?: readonly number[]): boolean {
  if (indices === undefined) return autoSizeColumns(g, g.columns, mode);
  if (!Array.isArray(indices)) throw new TypeError('KDataGrid: expected an array of column indices.');
  const columns = Array.from(new Set(indices), i => requireColumn(g, i));
  return columns.length > 0 && autoSizeColumns(g, columns, mode);
}

export function setFirstVisibleRowBySource<T>(g: GridState<T>, sourceIndex: number): boolean {
  assertSourceIndex(g, sourceIndex);
  const viewIndex = viewIndexOfSource(g, sourceIndex);
  if (viewIndex < 0) return false;
  syncPresentation(g);
  const before = g.firstVisibleRowIndex;
  navigateToFirstRow(g, viewIndex);
  return g.firstVisibleRowIndex !== before;
}

export function scrollRowsBy<T>(g: GridState<T>, offset: number): boolean {
  if (typeof offset !== 'number' || !Number.isFinite(offset)) throw new RangeError(`KDataGrid: invalid row offset: ${String(offset)}.`);
  syncPresentation(g);
  const before = g.firstVisibleRowIndex;
  navigateByRows(g, Math.trunc(offset));
  return g.firstVisibleRowIndex !== before;
}

export function scrollPage<T>(g: GridState<T>, direction: ScrollPageDirection): boolean {
  if (direction !== 'up' && direction !== 'down') throw new TypeError(`KDataGrid: invalid page direction: ${String(direction)} (expected "up" or "down").`);
  syncPresentation(g);
  const before = g.firstVisibleRowIndex;
  const page = Math.max(1, g.completelyVisibleRowCount);
  navigateByRows(g, direction === 'down' ? page : -page);
  return g.firstVisibleRowIndex !== before;
}

export function ensureRowVisibleBySource<T>(g: GridState<T>, sourceIndex: number): boolean {
  assertSourceIndex(g, sourceIndex);
  const viewIndex = viewIndexOfSource(g, sourceIndex);
  if (viewIndex < 0 || g.visibleOrderedColumns.length === 0) return false;
  syncPresentation(g);
  ensureRowVisible(g, viewIndex);
  return isRowShown(g, sourceIndex);
}

export function ensureCellVisibleByRef<T>(g: GridState<T>, cell: CellRef): boolean {
  const column = requireCell(g, cell);
  if (!column.visible) return false;
  const viewIndex = viewIndexOfSource(g, cell.sourceIndex);
  if (viewIndex < 0) return false;
  syncPresentation(g);
  ensureRowVisible(g, viewIndex);
  ensureColumnVisible(g, column.columnIndex);
  return isRowShown(g, cell.sourceIndex) && isColumnInViewport(g, column.columnIndex);
}
