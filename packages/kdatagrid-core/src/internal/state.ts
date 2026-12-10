// Contrato en ../../../../engineering/specs/01-core.md

import type { ColumnExtensionServices, Dataset, GridApi, GridVisualStyle, SortDescriptor } from '../types';
import type { ColumnDefaults, ColumnRuntime } from './columns';
import type { RowNode } from './rowPool';
import type { GridDom } from './dom';
import type { SelectionModel } from './selection';
import type { WheelRuntimeOptions } from './wheelInput';
import type { TouchRuntimeOptions } from './touchInput';
import type { EventHub } from './events';
import type { PendingPresentation } from './pending';
import type { TransactionState } from './transaction';
import type { RootPresentationState } from './rootPresentation';
import type { PendingNavigation } from './deferredNavigation';

export interface GridState<T> extends GridDom {
  dataset: Dataset<T>;
  datasetToken: object;
  columns: ColumnRuntime<T>[];
  columnDefaults: ColumnDefaults;
  visibleOrderedColumns: ColumnRuntime<T>[];
  columnSpans: Map<number, { left: number; right: number; frozen: boolean }>;
  frozenWidth: number;
  mountedColumns: ColumnRuntime<T>[];

  viewCount: number;
  firstVisibleRowIndex: number;

  viewOrder: number[] | null;
  viewIndexBySource: Int32Array | null;
  sortDescriptors: readonly SortDescriptor[];

  activeRows: RowNode[];
  detachedPool: RowNode[];
  viewportDepth: number;

  completelyVisibleRowCount: number;
  atFinalLimit: boolean;
  viewFits: boolean;
  scrollbarPageCapacity: number;
  pendingEpochCapture: boolean;

  resizeObserver: ResizeObserver | null;
  destroyed: boolean;

  currentCell: { viewIndex: number; columnIndex: number } | null;
  keyboardNavigation: boolean;
  anchorViewIndex: number | null;
  selection: SelectionModel;
  multiSelect: boolean;
  selectionListeners: Set<() => void>;
  extensionServices: ColumnExtensionServices | null;

  wheelAccumulator: number;
  wheelOptions: WheelRuntimeOptions;
  touchOptions: TouchRuntimeOptions;

  minRowHeight: number;
  autoSizeSampleRows: number;

  rootPresentation: RootPresentationState;

  rowClassName: string | ((row: T) => string | undefined) | undefined;
  rowStyle: GridVisualStyle | ((row: T) => GridVisualStyle | undefined) | undefined;

  viewGeneration: number;

  deferredContentCount: number;
  presentedContentCount: number;
  correctionQueued: boolean;
  reconcileCount: number;
  pendingNavigation: PendingNavigation | null;

  events: EventHub;
  tx: TransactionState;
  pending: PendingPresentation;
  api: GridApi<T> | null;

  onAfterNavigate: (() => void) | null;

  onRowCreated: ((node: RowNode) => void) | null;
  onRowDiscarded: ((node: RowNode) => void) | null;

  onHeaderCellsSynced: (() => void) | null;
}
