// Contrato en ../../../engineering/specs/12-public-api.md

import type {
  AutoSizeMode,
  CellRef,
  ColumnModel,
  Dataset,
  GridApi,
  GridEventHandler,
  GridEventName,
  GridOptions,
  ScrollPageDirection,
  SelectionSnapshot,
  SetCurrentCellOptions,
  SortModel,
} from './types';
import type { GridState } from './internal/state';
import type { ColumnRuntime } from './internal/columns';
import { destroyExtensionInstances, normalizeColumns, resolveColumnDefaults } from './internal/columns';
import { createColumnExtensionServices } from './internal/columnExtensionServices';
import { toDataset } from './internal/dataset';
import { buildGridDom } from './internal/dom';
import { attachFocusBehavior } from './internal/focusInput';
import { ensureViewportFilled, beginNewGeometryEpoch } from './internal/viewport';
import { updateScrollbarGeometry, attachScrollbarBehavior } from './internal/scrollbar';
import { computeAggregateState, createSelectionModel, isRowSelected, selectedCount } from './internal/selection';
import { captureSelectionSnapshot } from './internal/selectionSnapshot';
import { initializeCurrentCell } from './internal/currentCell';
import { attachPointerBehavior } from './internal/pointerInput';
import { attachKeyboardBehavior } from './internal/keyboardInput';
import { attachWheelBehavior, resolveWheelOptions } from './internal/wheelInput';
import { attachTouchBehavior, resolveTouchOptions } from './internal/touchInput';
import { attachHeaderInteractionBehavior } from './internal/headerInteraction';
import { attachInputEventBehavior } from './internal/inputEvents';
import { refreshVisibleColumns, updateColumnGeometry } from './internal/columnGeometry';
import { resolveAutoSizeSampleRows } from './internal/columnAutosize';
import { sourceIndexAt, viewIndexOfSource } from './internal/sortEngine';
import { ADAPTER_PORT, DEFAULT_MIN_ROW_HEIGHT_PX } from './internal/constants';
import { applyRootPresentation, createRootPresentationState, type RootPresentationOptions } from './internal/rootPresentation';
import { createRowGeometryScheduler } from './internal/geometryScheduler';
import { noteDeferredContent, notePresentedContent } from './internal/deferredNavigation';
import { unbindRowNode } from './internal/rowPool';
import { addListener, clearEventHub, createEventHub, emitNow } from './internal/events';
import { createPending, requestPresentation } from './internal/pending';
import { flushPresentation } from './internal/presentation';
import {
  completeColumnOrder,
  createTransactionState,
  currentCellRef,
  firstVisibleRowRef,
  runTransaction,
  syncPresentation,
} from './internal/transaction';
import { countFullyVisibleRows, getCellRect, getHeaderRect, getRowRect, isCellVisible, isRowVisible } from './internal/geometryQueries';
import {
  applySortModel,
  assertSourceIndex,
  assertViewIndex,
  autoSizeAllColumns,
  autoSizeColumnByIndex,
  clearCurrentCell,
  clearRowSelection,
  deselectRows,
  ensureCellVisibleByRef,
  ensureRowVisibleBySource,
  moveColumn,
  normalizeSortModel,
  replaceDataset,
  replaceRowSelection,
  requireCell,
  requireColumn,
  scrollPage,
  scrollRowsBy,
  selectAllRows,
  selectRows,
  setColumnOrder,
  setColumnVisible,
  setColumnWidth,
  setCurrentCell,
  setFirstVisibleRowBySource,
  toggleRowSelection,
} from './internal/operations';

function toColumnModel<T>(column: ColumnRuntime<T>): ColumnModel<T> {
  return Object.freeze({
    columnIndex: column.columnIndex,
    displayIndex: column.displayIndex,
    kind: column.kind,
    header: column.header,
    visible: column.visible,
    width: column.width,
    minWidth: column.minWidth,
    maxWidth: column.maxWidth,
    maxAutoSizeWidth: column.maxAutoSizeWidth,
    autoSizeMode: column.autoSizeMode,
    wrapMode: column.wrapMode,
    sortable: column.sortable,
    reorderable: column.reorderable,
    frozen: column.frozen,
    resizable: column.resizable,
    definition: column.definition,
  });
}

/** Monta la grilla en un contenedor con altura disponible. Llamá a destroy al retirarla. */
export function createGrid<T>(container: HTMLElement, options: GridOptions<T>): GridApi<T> {
  const autoSizeSampleRows = resolveAutoSizeSampleRows(options.autoSizeSampleRows);
  const dom = buildGridDom(container);

  const g: GridState<T> = {
    ...dom,
    dataset: toDataset(options.dataset),
    datasetToken: {},
    columns: [],
    columnDefaults: resolveColumnDefaults(options.defaultColumn),
    visibleOrderedColumns: [],
    columnSpans: new Map(),
    frozenWidth: 0,
    mountedColumns: [],
    viewCount: 0,
    firstVisibleRowIndex: 0,
    viewOrder: null,
    viewIndexBySource: null,
    sortDescriptors: Object.freeze([]),
    activeRows: [],
    viewportDepth: 0,
    detachedPool: [],
    completelyVisibleRowCount: 0,
    atFinalLimit: false,
    viewFits: false,
    scrollbarPageCapacity: 1,
    pendingEpochCapture: true,
    resizeObserver: null,
    destroyed: false,
    currentCell: null,
    keyboardNavigation: false,
    anchorViewIndex: null,
    selection: createSelectionModel(),
    multiSelect: options.multiSelect ?? true,
    selectionListeners: new Set(),
    extensionServices: null,
    wheelAccumulator: 0,
    wheelOptions: resolveWheelOptions(options.wheelRows, options.wheelAcceleration),
    touchOptions: resolveTouchOptions(options.touch),
    minRowHeight: options.minRowHeight ?? DEFAULT_MIN_ROW_HEIGHT_PX,
    autoSizeSampleRows,
    rootPresentation: createRootPresentationState(),
    rowClassName: options.rowClassName,
    rowStyle: options.rowStyle,
    viewGeneration: 0,
    deferredContentCount: 0,
    presentedContentCount: 0,
    correctionQueued: false,
    reconcileCount: 0,
    pendingNavigation: null,
    events: createEventHub(),
    tx: createTransactionState(),
    pending: createPending(),
    api: null,
    onAfterNavigate: null,
    onRowCreated: null,
    onRowDiscarded: null,
    onHeaderCellsSynced: null,
  };

  g.rootEl.style.setProperty('--kdg-min-row-height', `${g.minRowHeight}px`);
  applyRootPresentation(g, options);

  g.onAfterNavigate = () => updateScrollbarGeometry(g);

  const rowGeometryScheduler = createRowGeometryScheduler(g);
  g.onRowCreated = (node) => rowGeometryScheduler.observe(node);
  g.onRowDiscarded = (node) => rowGeometryScheduler.unobserve(node);

  g.extensionServices = createColumnExtensionServices(g);
  g.columns = normalizeColumns(options.columns, g.columnDefaults);
  refreshVisibleColumns(g);
  g.viewCount = g.dataset.rowCount;
  initializeCurrentCell(g);

  const mutate = <R>(fallback: R, fn: () => R): R => (g.destroyed ? fallback : runTransaction(g, 'api', fn));

  const measure = <R>(fallback: R, fn: () => R): R => {
    if (g.destroyed) return fallback;
    syncPresentation(g);
    return fn();
  };

  let destroying = false;

  const api: GridApi<T> = {
    data: {
      getDataset(): Dataset<T> {
        return g.dataset;
      },
      setDataset(dataset: Dataset<T> | readonly T[]): void {
        mutate(undefined, () => replaceDataset(g, dataset));
      },
      getRowCount(): number {
        return g.dataset.rowCount;
      },
      getRow(sourceIndex: number): T {
        assertSourceIndex(g, sourceIndex);
        return g.dataset.getRow(sourceIndex);
      },
      getValue(cell: CellRef): unknown {
        const column = requireCell(g, cell);
        if (column.kind !== 'data') return undefined;
        return column.valueAccessor(g.dataset.getRow(cell.sourceIndex));
      },
      getDisplayValue(cell: CellRef): unknown {
        const column = requireCell(g, cell);
        if (column.kind !== 'data') return undefined;
        const row = g.dataset.getRow(cell.sourceIndex);
        return column.displayFormatter(column.valueAccessor(row), row);
      },
    },

    view: {
      getRowCount(): number {
        return g.viewCount;
      },
      contains(sourceIndex: number): boolean {
        assertSourceIndex(g, sourceIndex);
        return viewIndexOfSource(g, sourceIndex) >= 0;
      },
      getSourceIndex(viewIndex: number): number {
        assertViewIndex(g, viewIndex);
        return sourceIndexAt(g, viewIndex);
      },
      getViewIndex(sourceIndex: number): number | null {
        assertSourceIndex(g, sourceIndex);
        const viewIndex = viewIndexOfSource(g, sourceIndex);
        return viewIndex >= 0 ? viewIndex : null;
      },
    },

    selection: {
      isSelected(sourceIndex: number): boolean {
        assertSourceIndex(g, sourceIndex);
        return isRowSelected(g.selection, sourceIndex);
      },
      getCount(): number {
        return selectedCount(g.selection, g.viewCount);
      },
      getState() {
        return computeAggregateState(g.selection, g.viewCount);
      },
      getSnapshot(): SelectionSnapshot {
        return captureSelectionSnapshot(g);
      },
      select(target: number | Iterable<number>): boolean {
        return mutate(false, () => selectRows(g, target));
      },
      deselect(target: number | Iterable<number>): boolean {
        return mutate(false, () => deselectRows(g, target));
      },
      toggle(sourceIndex: number): boolean {
        return mutate(false, () => toggleRowSelection(g, sourceIndex));
      },
      selectAll(): boolean {
        return mutate(false, () => selectAllRows(g));
      },
      clear(): boolean {
        return mutate(false, () => clearRowSelection(g));
      },
      replace(source: SelectionSnapshot | Iterable<number>): boolean {
        return mutate(false, () => replaceRowSelection(g, source));
      },
    },

    sorting: {
      get(): SortModel {
        return g.sortDescriptors;
      },
      set(sortModel: SortModel): boolean {
        return mutate(false, () => applySortModel(g, normalizeSortModel(g, sortModel)));
      },
      clear(): boolean {
        return mutate(false, () => applySortModel(g, normalizeSortModel(g, [])));
      },
    },

    navigation: {
      getCurrentCell(): CellRef | null {
        return currentCellRef(g);
      },
      setCurrentCell(cell: CellRef, cellOptions?: SetCurrentCellOptions): boolean {
        return mutate(false, () => setCurrentCell(g, cell, cellOptions?.ensureVisible ?? true));
      },
      clearCurrentCell(): boolean {
        return mutate(false, () => clearCurrentCell(g));
      },
    },

    viewport: {
      getFirstVisibleRow() {
        return firstVisibleRowRef(g);
      },
      setFirstVisibleRow(sourceIndex: number): boolean {
        return mutate(false, () => setFirstVisibleRowBySource(g, sourceIndex));
      },
      ensureRowVisible(sourceIndex: number): boolean {
        return mutate(false, () => ensureRowVisibleBySource(g, sourceIndex));
      },
      ensureCellVisible(cell: CellRef): boolean {
        return mutate(false, () => ensureCellVisibleByRef(g, cell));
      },
      scrollRows(offset: number): boolean {
        return mutate(false, () => scrollRowsBy(g, offset));
      },
      scrollPage(direction: ScrollPageDirection): boolean {
        return mutate(false, () => scrollPage(g, direction));
      },
      getFullyVisibleRowCount(): number {
        return measure(0, () => countFullyVisibleRows(g));
      },
      isRowVisible(sourceIndex: number): boolean {
        assertSourceIndex(g, sourceIndex);
        return measure(false, () => isRowVisible(g, sourceIndex));
      },
      isCellVisible(cell: CellRef): boolean {
        const column = requireCell(g, cell);
        return measure(false, () => isCellVisible(g, cell.sourceIndex, column.columnIndex));
      },
      getRowRect(sourceIndex: number): DOMRect | null {
        assertSourceIndex(g, sourceIndex);
        return measure(null, () => getRowRect(g, sourceIndex));
      },
      getCellRect(cell: CellRef): DOMRect | null {
        const column = requireCell(g, cell);
        return measure(null, () => getCellRect(g, cell.sourceIndex, column.columnIndex));
      },
    },

    columns: {
      get(columnIndex: number): ColumnModel<T> {
        return toColumnModel(requireColumn(g, columnIndex));
      },
      getWidth(columnIndex: number): number {
        return requireColumn(g, columnIndex).width;
      },
      setWidth(columnIndex: number, width: number): boolean {
        return mutate(false, () => setColumnWidth(g, columnIndex, width));
      },
      getOrder(): number[] {
        return completeColumnOrder(g);
      },
      setOrder(columnIndices: readonly number[]): boolean {
        return mutate(false, () => setColumnOrder(g, columnIndices));
      },
      move(columnIndex: number, displayIndex: number): boolean {
        return mutate(false, () => moveColumn(g, columnIndex, displayIndex));
      },
      isVisible(columnIndex: number): boolean {
        return requireColumn(g, columnIndex).visible;
      },
      setVisible(columnIndex: number, visible: boolean): boolean {
        return mutate(false, () => setColumnVisible(g, columnIndex, visible));
      },
      getVisibleOrder(): number[] {
        return g.visibleOrderedColumns.map((c) => c.columnIndex);
      },
      autoSize(columnIndex: number, mode?: AutoSizeMode): boolean {
        return mutate(false, () => autoSizeColumnByIndex(g, columnIndex, mode));
      },
      autoSizeAll(mode?: AutoSizeMode, columnIndices?: readonly number[]): boolean {
        return mutate(false, () => autoSizeAllColumns(g, mode, columnIndices));
      },
      getHeaderRect(columnIndex: number): DOMRect | null {
        requireColumn(g, columnIndex);
        return measure(null, () => getHeaderRect(g, columnIndex));
      },
    },

    styles: {
      refresh(): void {
        mutate(undefined, () => requestPresentation(g, { styles: true, reconcile: 1 }));
      },
    },

    on<K extends GridEventName>(eventName: K, handler: GridEventHandler<T, K>): () => void {
      if (g.destroyed) return () => {};
      return addListener(g.events, eventName, handler as (event: never) => void, g.tx.depth > 0);
    },

    batch<R>(callback: () => R): R {
      return g.destroyed ? callback() : runTransaction(g, 'api', callback);
    },

    focus(): void {
      if (!g.destroyed) g.rootEl.focus();
    },

    destroy(): void {
      if (g.destroyed || destroying) return;
      destroying = true;
      emitNow(g.events, 'destroy', Object.freeze({ api }));
      g.destroyed = true;
      g.pendingNavigation = null;
      g.resizeObserver?.disconnect();
      rowGeometryScheduler.disconnect();
      detachScrollbarBehavior();
      detachPointerBehavior();
      detachKeyboardBehavior();
      detachWheelBehavior();
      detachTouchBehavior();
      focusBehavior.detach();
      detachInputEvents();
      headerInteraction.detach();
      for (const node of g.activeRows) unbindRowNode(node, g.mountedColumns);
      destroyExtensionInstances(g.mountedColumns);
      g.rootEl.remove();
      g.activeRows = [];
      g.detachedPool = [];
      g.mountedColumns = [];
      g.selectionListeners.clear();
      clearEventHub(g.events);
      g.pending = createPending();
    },
  };
  g.api = api;

  Object.defineProperty(api, ADAPTER_PORT, {
    value: {
      setAutoSizeSampleRows(count?: number): void {
        if (!g.destroyed) g.autoSizeSampleRows = resolveAutoSizeSampleRows(count);
      },
      setRootPresentation(options: RootPresentationOptions): void {
        if (!g.destroyed) applyRootPresentation(g, options);
      },
      contentDeferred(): void {
        if (!g.destroyed) noteDeferredContent(g);
      },
      contentPresented(present: () => void): void {
        notePresentedContent(g, present);
      },
    },
  });

  if (options.on) {
    for (const name of Object.keys(options.on) as GridEventName[]) {
      const handler = options.on[name];
      if (typeof handler === 'function') addListener(g.events, name, handler as (event: never) => void, false);
    }
  }

  const detachScrollbarBehavior = attachScrollbarBehavior(g);
  const detachPointerBehavior = attachPointerBehavior(g);
  const focusBehavior = attachFocusBehavior(g);
  const detachKeyboardBehavior = attachKeyboardBehavior(g, focusBehavior);
  const detachWheelBehavior = attachWheelBehavior(g);
  const detachTouchBehavior = attachTouchBehavior(g);
  const headerInteraction = attachHeaderInteractionBehavior(g);
  const detachInputEvents = attachInputEventBehavior(g, headerInteraction);

  requestPresentation(g, { columns: true, epoch: true, reconcile: 2 });
  flushPresentation(g);

  let viewportWidth: number | undefined;
  let bodyHeight: number | undefined;
  const resizeObserver = new ResizeObserver(entries => {
    if (g.destroyed) return;
    let changed = false;
    for (const entry of entries) {
      if (entry.target === g.headerViewportEl) {
        g.rootEl.style.setProperty('--_kdg-header-height', entry.borderBoxSize[0].blockSize + 'px');
      } else if (entry.target === g.scrollViewportEl && viewportWidth !== entry.contentRect.width) {
        viewportWidth = entry.contentRect.width;
        changed = true;
      } else if (entry.target === g.bodyViewportEl && bodyHeight !== entry.contentRect.height) {
        bodyHeight = entry.contentRect.height;
        changed = true;
      }
    }
    if (!changed) return;
    runTransaction(g, 'layout', () => {
      beginNewGeometryEpoch(g);
      updateColumnGeometry(g);
      ensureViewportFilled(g);
      updateScrollbarGeometry(g);
    });
  });
  resizeObserver.observe(g.headerViewportEl, { box: 'border-box' });
  resizeObserver.observe(g.scrollViewportEl);
  resizeObserver.observe(g.bodyViewportEl);
  g.resizeObserver = resizeObserver;

  emitNow(g.events, 'ready', Object.freeze({ api }));

  return api;
}
