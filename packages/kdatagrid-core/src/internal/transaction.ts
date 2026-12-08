// Contrato en ../../../../engineering/specs/13-events-and-lifecycle.md

import type { CellRef, ChangeReason, Dataset, SortDescriptor, VisibleRowRef } from '../types';
import type { GridState } from './state';
import type { ColumnRuntime } from './columns';
import { columnsInDisplayOrder } from './columns';
import { beginUnit, hasUnitListeners, enqueueEvent, drainEvents } from './events';
import type { GridSelectionSnapshot } from './selectionSnapshot';
import { captureSelectionSnapshot, selectionSnapshotsEqual } from './selectionSnapshot';
import { sourceIndexAt } from './sortEngine';
import { flushPresentation } from './presentation';

interface CellIdentity {
  sourceIndex: number;
  columnIndex: number;
  token: object;
}

interface RowIdentity {
  sourceIndex: number;
  viewIndex: number;
  token: object;
}

interface PerColumnChange<V> {
  previous: V;
  reason: ChangeReason;
}

type ComparedConcept = 'selection' | 'currentCell' | 'firstVisibleRow' | 'sort';

type TrackedConcept = 'dataset' | 'columnOrder';

export interface TransactionState {
  depth: number;
  reason: ChangeReason;
  rootReason: ChangeReason;
  reasons: Partial<Record<ComparedConcept | TrackedConcept, ChangeReason>>;

  prevSelection: GridSelectionSnapshot | undefined;
  prevCurrentCell: CellIdentity | null | undefined;
  prevFirstVisibleRow: RowIdentity | null | undefined;
  prevSort: readonly SortDescriptor[] | undefined;
  seenSelection: GridSelectionSnapshot | undefined;
  seenCurrentCell: CellIdentity | null | undefined;
  seenFirstVisibleRow: RowIdentity | null | undefined;
  seenSort: readonly SortDescriptor[] | undefined;
  comparing: boolean;

  prevDataset: Dataset<unknown> | undefined;
  prevColumnOrder: number[] | undefined;
  prevWidths: Map<number, PerColumnChange<number>> | null;
  prevVisibility: Map<number, PerColumnChange<boolean>> | null;
}

export function createTransactionState(): TransactionState {
  return {
    depth: 0,
    reason: 'api',
    rootReason: 'api',
    reasons: {},
    prevSelection: undefined,
    prevCurrentCell: undefined,
    prevFirstVisibleRow: undefined,
    prevSort: undefined,
    seenSelection: undefined,
    seenCurrentCell: undefined,
    seenFirstVisibleRow: undefined,
    seenSort: undefined,
    comparing: false,
    prevDataset: undefined,
    prevColumnOrder: undefined,
    prevWidths: null,
    prevVisibility: null,
  };
}

function currentCellIdentity<T>(g: GridState<T>): CellIdentity | null {
  if (!g.currentCell) return null;
  return { sourceIndex: sourceIndexAt(g, g.currentCell.viewIndex), columnIndex: g.currentCell.columnIndex, token: g.datasetToken };
}

function firstVisibleRowIdentity<T>(g: GridState<T>): RowIdentity | null {
  if (g.viewCount === 0 || g.visibleOrderedColumns.length === 0) return null;
  const viewIndex = Math.min(g.firstVisibleRowIndex, g.viewCount - 1);
  return { sourceIndex: sourceIndexAt(g, viewIndex), viewIndex, token: g.datasetToken };
}

export function currentCellRef<T>(g: GridState<T>): CellRef | null {
  const identity = currentCellIdentity(g);
  return identity ? Object.freeze({ sourceIndex: identity.sourceIndex, columnIndex: identity.columnIndex }) : null;
}

export function firstVisibleRowRef<T>(g: GridState<T>): VisibleRowRef | null {
  const identity = firstVisibleRowIdentity(g);
  return identity ? Object.freeze({ sourceIndex: identity.sourceIndex, viewIndex: identity.viewIndex }) : null;
}

export function completeColumnOrder<T>(g: GridState<T>): number[] {
  return columnsInDisplayOrder(g.columns).map((c) => c.columnIndex);
}

function sortModelsEqual(a: readonly SortDescriptor[], b: readonly SortDescriptor[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].columnIndex !== b[i].columnIndex || a[i].direction !== b[i].direction) return false;
  }
  return true;
}

function numberArraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function cellIdentitiesEqual(a: CellIdentity | null, b: CellIdentity | null): boolean {
  if (a === null || b === null) return a === b;
  return a.token === b.token && a.sourceIndex === b.sourceIndex && a.columnIndex === b.columnIndex;
}

function rowIdentitiesEqual(a: RowIdentity | null, b: RowIdentity | null): boolean {
  if (a === null || b === null) return a === b;
  return a.token === b.token && a.sourceIndex === b.sourceIndex && a.viewIndex === b.viewIndex;
}

// Evitar comparar capturas cuando la unidad no tocó la selección.
function selectionUntouched<T>(g: GridState<T>, seen: GridSelectionSnapshot): boolean {
  return (
    seen.token === g.datasetToken &&
    seen.allSelected === g.selection.allSelected &&
    seen.ranges === g.selection.set.getRanges() &&
    seen.domainCount === g.viewCount
  );
}

function observe<T>(g: GridState<T>, concept: ComparedConcept, reason: ChangeReason | null): void {
  const tx = g.tx;
  switch (concept) {
    case 'selection': {
      const seen = tx.seenSelection;
      if (seen === undefined || selectionUntouched(g, seen)) return;
      const current = captureSelectionSnapshot(g);
      tx.seenSelection = current;
      if (reason !== null && !selectionSnapshotsEqual(seen, current)) tx.reasons.selection = reason;
      return;
    }
    case 'currentCell': {
      const seen = tx.seenCurrentCell;
      if (seen === undefined) return;
      const current = currentCellIdentity(g);
      if (cellIdentitiesEqual(seen, current)) return;
      tx.seenCurrentCell = current;
      if (reason !== null) tx.reasons.currentCell = reason;
      return;
    }
    case 'firstVisibleRow': {
      const seen = tx.seenFirstVisibleRow;
      if (seen === undefined) return;
      const current = firstVisibleRowIdentity(g);
      if (rowIdentitiesEqual(seen, current)) return;
      tx.seenFirstVisibleRow = current;
      if (reason !== null) tx.reasons.firstVisibleRow = reason;
      return;
    }
    case 'sort': {
      const seen = tx.seenSort;
      if (seen === undefined || seen === g.sortDescriptors) return;
      tx.seenSort = g.sortDescriptors;
      if (reason !== null && !sortModelsEqual(seen, g.sortDescriptors)) tx.reasons.sort = reason;
      return;
    }
  }
}

function observeAll<T>(g: GridState<T>, reason: ChangeReason | null): void {
  if (!g.tx.comparing) return;
  observe(g, 'selection', reason);
  observe(g, 'currentCell', reason);
  observe(g, 'firstVisibleRow', reason);
  observe(g, 'sort', reason);
}

// Cada concepto conserva la causa de su último cambio efectivo, aunque el batch termine con una operación redundante.
export function attributeChanges<T>(g: GridState<T>, reason: ChangeReason = g.tx.reason): void {
  if (g.tx.depth === 0) return;
  observeAll(g, reason);
}

export function attributeChange<T>(g: GridState<T>, concept: ComparedConcept, reason: ChangeReason = g.tx.reason): void {
  if (g.tx.depth === 0 || !g.tx.comparing) return;
  observe(g, concept, reason);
}

// Una consulta física dentro del batch puede adelantar la presentación sin cerrar la unidad de avisos.
export function syncPresentation<T>(g: GridState<T>): void {
  if (!g.pending.dirty) return;
  if (g.tx.depth === 0) {
    flushPresentation(g);
    return;
  }
  observeAll(g, g.tx.reason);
  flushPresentation(g);
  observeAll(g, null);
}

export function trackDataset<T>(g: GridState<T>): void {
  const tx = g.tx;
  if (tx.depth === 0) return;
  if (tx.prevDataset === undefined) tx.prevDataset = g.dataset as Dataset<unknown>;
  tx.reasons.dataset = tx.reason;
}

export function trackColumnWidth<T>(g: GridState<T>, column: ColumnRuntime<T>): void {
  const tx = g.tx;
  if (tx.depth === 0 || !hasUnitListeners(g.events, 'columnWidthChange')) return;
  if (!tx.prevWidths) tx.prevWidths = new Map();
  const entry = tx.prevWidths.get(column.columnIndex);
  if (entry) entry.reason = tx.reason;
  else tx.prevWidths.set(column.columnIndex, { previous: column.width, reason: tx.reason });
}

export function trackColumnVisibility<T>(g: GridState<T>, column: ColumnRuntime<T>): void {
  const tx = g.tx;
  if (tx.depth === 0 || !hasUnitListeners(g.events, 'columnVisibilityChange')) return;
  if (!tx.prevVisibility) tx.prevVisibility = new Map();
  const entry = tx.prevVisibility.get(column.columnIndex);
  if (entry) entry.reason = tx.reason;
  else tx.prevVisibility.set(column.columnIndex, { previous: column.visible, reason: tx.reason });
}

export function trackColumnOrder<T>(g: GridState<T>): void {
  const tx = g.tx;
  if (tx.depth === 0 || !hasUnitListeners(g.events, 'columnOrderChange')) return;
  if (tx.prevColumnOrder === undefined) tx.prevColumnOrder = completeColumnOrder(g);
  tx.reasons.columnOrder = tx.reason;
}

function beginOuter<T>(g: GridState<T>, reason: ChangeReason): void {
  const tx = g.tx;
  const hub = g.events;
  beginUnit(hub);
  tx.rootReason = reason;
  tx.reasons = {};
  tx.prevSelection = tx.seenSelection = hasUnitListeners(hub, 'selectionChange') ? captureSelectionSnapshot(g) : undefined;
  tx.prevCurrentCell = tx.seenCurrentCell = hasUnitListeners(hub, 'currentCellChange') ? currentCellIdentity(g) : undefined;
  tx.prevFirstVisibleRow = tx.seenFirstVisibleRow = hasUnitListeners(hub, 'firstVisibleRowChange') ? firstVisibleRowIdentity(g) : undefined;
  tx.prevSort = tx.seenSort = hasUnitListeners(hub, 'sortChange') ? g.sortDescriptors : undefined;
  tx.comparing =
    tx.seenSelection !== undefined || tx.seenCurrentCell !== undefined || tx.seenFirstVisibleRow !== undefined || tx.seenSort !== undefined;
}

function resetTracking(tx: TransactionState): void {
  tx.reasons = {};
  tx.prevSelection = tx.seenSelection = undefined;
  tx.prevCurrentCell = tx.seenCurrentCell = undefined;
  tx.prevFirstVisibleRow = tx.seenFirstVisibleRow = undefined;
  tx.prevSort = tx.seenSort = undefined;
  tx.comparing = false;
  tx.prevDataset = undefined;
  tx.prevColumnOrder = undefined;
  tx.prevWidths = null;
  tx.prevVisibility = null;
}

function collectChanges<T>(g: GridState<T>): void {
  const api = g.api;
  if (g.destroyed || !api) return;
  const tx = g.tx;
  const hub = g.events;
  const reasonOf = (concept: ComparedConcept | TrackedConcept): ChangeReason => tx.reasons[concept] ?? tx.rootReason;

  observeAll(g, null);

  if (tx.prevDataset !== undefined && hasUnitListeners(hub, 'datasetChange')) {
    enqueueEvent(hub, 'datasetChange', Object.freeze({ api, previous: tx.prevDataset, current: g.dataset, reason: reasonOf('dataset') }));
  }

  if (tx.prevVisibility) {
    for (const [columnIndex, entry] of tx.prevVisibility) {
      const column = g.columns[columnIndex];
      if (!column || column.visible === entry.previous) continue;
      enqueueEvent(
        hub,
        'columnVisibilityChange',
        Object.freeze({ api, columnIndex, previous: entry.previous, current: column.visible, reason: entry.reason }),
      );
    }
  }

  if (tx.prevColumnOrder !== undefined) {
    const current = completeColumnOrder(g);
    if (!numberArraysEqual(tx.prevColumnOrder, current)) {
      enqueueEvent(
        hub,
        'columnOrderChange',
        Object.freeze({ api, previous: Object.freeze(tx.prevColumnOrder), current: Object.freeze(current), reason: reasonOf('columnOrder') }),
      );
    }
  }

  if (tx.prevWidths) {
    for (const [columnIndex, entry] of tx.prevWidths) {
      const column = g.columns[columnIndex];
      if (!column || column.width === entry.previous) continue;
      enqueueEvent(
        hub,
        'columnWidthChange',
        Object.freeze({ api, columnIndex, previous: entry.previous, current: column.width, reason: entry.reason }),
      );
    }
  }

  if (tx.prevSort !== undefined && tx.seenSort !== undefined && !sortModelsEqual(tx.prevSort, tx.seenSort)) {
    enqueueEvent(hub, 'sortChange', Object.freeze({ api, previous: tx.prevSort, current: tx.seenSort, reason: reasonOf('sort') }));
  }

  if (tx.prevSelection !== undefined && tx.seenSelection !== undefined && !selectionSnapshotsEqual(tx.prevSelection, tx.seenSelection)) {
    enqueueEvent(
      hub,
      'selectionChange',
      Object.freeze({ api, previous: tx.prevSelection, current: tx.seenSelection, reason: reasonOf('selection') }),
    );
  }

  if (tx.prevCurrentCell !== undefined && tx.seenCurrentCell !== undefined && !cellIdentitiesEqual(tx.prevCurrentCell, tx.seenCurrentCell)) {
    const toRef = (c: CellIdentity | null): CellRef | null =>
      c ? Object.freeze({ sourceIndex: c.sourceIndex, columnIndex: c.columnIndex }) : null;
    enqueueEvent(
      hub,
      'currentCellChange',
      Object.freeze({ api, previous: toRef(tx.prevCurrentCell), current: toRef(tx.seenCurrentCell), reason: reasonOf('currentCell') }),
    );
  }

  if (
    tx.prevFirstVisibleRow !== undefined &&
    tx.seenFirstVisibleRow !== undefined &&
    !rowIdentitiesEqual(tx.prevFirstVisibleRow, tx.seenFirstVisibleRow)
  ) {
    const toRef = (r: RowIdentity | null): VisibleRowRef | null =>
      r ? Object.freeze({ sourceIndex: r.sourceIndex, viewIndex: r.viewIndex }) : null;
    enqueueEvent(
      hub,
      'firstVisibleRowChange',
      Object.freeze({
        api,
        previous: toRef(tx.prevFirstVisibleRow),
        current: toRef(tx.seenFirstVisibleRow),
        reason: reasonOf('firstVisibleRow'),
      }),
    );
  }
}

export function runTransaction<T, R>(g: GridState<T>, reason: ChangeReason, fn: () => R): R {
  const tx = g.tx;
  const outer = tx.depth === 0;
  if (outer) beginOuter(g, reason);
  else observeAll(g, tx.reason);
  const previousReason = tx.reason;
  tx.reason = reason;
  tx.depth++;
  try {
    return fn();
  } finally {
    observeAll(g, reason);
    if (!outer) {
      tx.reason = previousReason;
      tx.depth--;
    } else {
      try {
        flushPresentation(g);
      } finally {
        tx.reason = previousReason;
        tx.depth = 0;
        try {
          collectChanges(g);
        } finally {
          resetTracking(tx);
        }
      }
      drainEvents(g.events);
    }
  }
}
