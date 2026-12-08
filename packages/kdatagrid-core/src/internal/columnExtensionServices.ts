// Contrato en ../../../../engineering/specs/11-extensions.md

import type { ChangeReason, ColumnExtensionServices, SelectionSnapshot } from '../types';
import type { GridState } from './state';
import { computeAggregateState, isRowSelected, selectedCount } from './selection';
import { captureSelectionSnapshot } from './selectionSnapshot';
import {
  assertViewIndex,
  clearRowSelection,
  deselectRows,
  replaceRowSelection,
  selectAllRows,
  selectOnlyRow,
  selectRangeToViewIndex,
  selectRows,
  setCurrentCellByViewIndex,
  toggleRowSelection,
} from './operations';
import { runTransaction } from './transaction';
import { EXTENSION_BINDING_GENERATION, RUN_EXTENSION_INTERACTION } from './constants';

export function createColumnExtensionServices<T>(g: GridState<T>): ColumnExtensionServices {
  const run = <R>(fn: () => R): R => runTransaction(g, g.tx.depth > 0 ? g.tx.reason : 'extension', fn);

  const services: ColumnExtensionServices = {
    selection: {
      get multiSelect() {
        return g.multiSelect;
      },
      isSelected(sourceIndex) {
        return isRowSelected(g.selection, sourceIndex);
      },
      getCount() {
        return selectedCount(g.selection, g.viewCount);
      },
      getState() {
        return computeAggregateState(g.selection, g.viewCount);
      },
      getSnapshot() {
        return captureSelectionSnapshot(g);
      },
      select(target: number | Iterable<number>) {
        return run(() => selectRows(g, target));
      },
      deselect(target: number | Iterable<number>) {
        return run(() => deselectRows(g, target));
      },
      toggle(sourceIndex) {
        return run(() => toggleRowSelection(g, sourceIndex));
      },
      selectAll() {
        return run(() => selectAllRows(g));
      },
      clear() {
        return run(() => clearRowSelection(g));
      },
      replace(source: SelectionSnapshot | Iterable<number>) {
        return run(() => replaceRowSelection(g, source));
      },
      selectOnly(sourceIndex) {
        return run(() => selectOnlyRow(g, sourceIndex));
      },
      setAnchor(viewIndex) {
        assertViewIndex(g, viewIndex);
        g.anchorViewIndex = viewIndex;
      },
      selectRangeTo(targetViewIndex) {
        return run(() => selectRangeToViewIndex(g, targetViewIndex));
      },
      subscribe(listener) {
        g.selectionListeners.add(listener);
        return () => g.selectionListeners.delete(listener);
      },
    },
    currentCell: {
      moveTo(viewIndex, columnIndex) {
        run(() => setCurrentCellByViewIndex(g, viewIndex, columnIndex));
      },
    },
  };

  Object.defineProperty(services, RUN_EXTENSION_INTERACTION, {
    value: (reason: ChangeReason, fn: () => void): void => runTransaction(g, reason, fn),
  });
  Object.defineProperty(services, EXTENSION_BINDING_GENERATION, {
    value: (columnIndex: number): number | null => (g.columns[columnIndex]?.visible ? g.viewGeneration : null),
  });

  return services;
}
