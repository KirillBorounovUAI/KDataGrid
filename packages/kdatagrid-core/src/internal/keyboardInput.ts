// Contrato en ../../../../engineering/specs/08-navigation-and-focus.md

import type { GridState } from './state';
import { getDisplayValue } from './columns';
import { selectOnly, selectAll } from './selection';
import { sourceIndexAt, selectViewRangeReplace } from './sortEngine';
import { refreshRowVisualState, notifySelectionChanged } from './visualState';
import { ensureCurrentCellVisible } from './currentCell';
import { dispatchInputEvent } from './inputEvents';
import { cycleColumnSort } from './operations';
import { currentCellRef, runTransaction } from './transaction';
import type { FocusBehavior } from './focusInput';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function setCurrentCellSilently<T>(g: GridState<T>, viewIndex: number, columnIndex: number): void {
  g.keyboardNavigation = true;
  g.currentCell = { viewIndex: clamp(viewIndex, 0, Math.max(0, g.viewCount - 1)), columnIndex };
  refreshRowVisualState(g);
  ensureCurrentCellVisible(g);
}

function moveCurrentColumn<T>(g: GridState<T>, columnIndex: number): void {
  setCurrentCellSilently(g, g.currentCell!.viewIndex, columnIndex);
}

export function moveCurrentRowAndColumn<T>(g: GridState<T>, targetViewIndex: number, columnIndex: number, extendSelection: boolean): void {
  g.keyboardNavigation = true;
  const clamped = clamp(targetViewIndex, 0, Math.max(0, g.viewCount - 1));

  const extend = extendSelection && g.multiSelect;
  if (extend && g.anchorViewIndex === null && g.currentCell) g.anchorViewIndex = g.currentCell.viewIndex;

  g.currentCell = { viewIndex: clamped, columnIndex };

  if (extend && g.anchorViewIndex !== null) {
    selectViewRangeReplace(g, g.anchorViewIndex, clamped);
  } else {
    selectOnly(g.selection, sourceIndexAt(g, clamped));
    g.anchorViewIndex = clamped;
  }

  notifySelectionChanged(g);
  ensureCurrentCellVisible(g);
}

function moveCurrentRow<T>(g: GridState<T>, targetViewIndex: number, extendSelection: boolean): void {
  moveCurrentRowAndColumn(g, targetViewIndex, g.currentCell!.columnIndex, extendSelection);
}

const NAVIGATION_KEYS = new Set(['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageDown', 'PageUp']);

export function attachKeyboardBehavior<T>(g: GridState<T>, focus: FocusBehavior): () => void {
  const handleKeyDown = (event: KeyboardEvent): void => {
    const cols = g.visibleOrderedColumns;
    if (cols.length === 0 || g.viewCount === 0) return;

    if (!g.currentCell) {
      if (!NAVIGATION_KEYS.has(event.key)) return;
      event.preventDefault();
      moveCurrentRowAndColumn(g, g.firstVisibleRowIndex, cols[0].columnIndex, false);
      return;
    }

    const pos = Math.max(0, cols.findIndex((c) => c.columnIndex === g.currentCell!.columnIndex));

    switch (event.key) {
      case 'F3':
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        if (cycleColumnSort(g, g.currentCell.columnIndex, false)) event.preventDefault();
        break;

      case 'ArrowDown':
        event.preventDefault();
        moveCurrentRow(g, event.ctrlKey ? g.viewCount - 1 : g.currentCell.viewIndex + 1, event.shiftKey);
        break;

      case 'ArrowUp':
        event.preventDefault();
        moveCurrentRow(g, event.ctrlKey ? 0 : g.currentCell.viewIndex - 1, event.shiftKey);
        break;

      case 'ArrowRight':
        event.preventDefault();
        moveCurrentColumn(g, event.ctrlKey ? cols[cols.length - 1].columnIndex : cols[Math.min(pos + 1, cols.length - 1)].columnIndex);
        break;

      case 'ArrowLeft':
        event.preventDefault();
        moveCurrentColumn(g, event.ctrlKey ? cols[0].columnIndex : cols[Math.max(pos - 1, 0)].columnIndex);
        break;

      case 'Home':
        event.preventDefault();
        if (event.ctrlKey) moveCurrentRowAndColumn(g, 0, cols[0].columnIndex, event.shiftKey);
        else moveCurrentColumn(g, cols[0].columnIndex);
        break;

      case 'End':
        event.preventDefault();
        if (event.ctrlKey) moveCurrentRowAndColumn(g, g.viewCount - 1, cols[cols.length - 1].columnIndex, event.shiftKey);
        else moveCurrentColumn(g, cols[cols.length - 1].columnIndex);
        break;

      case 'PageDown': {
        event.preventDefault();
        const delta = Math.max(1, g.completelyVisibleRowCount);
        moveCurrentRow(g, g.currentCell.viewIndex + delta, event.shiftKey);
        break;
      }

      case 'PageUp': {
        event.preventDefault();
        const delta = Math.max(1, g.completelyVisibleRowCount);
        moveCurrentRow(g, g.currentCell.viewIndex - delta, event.shiftKey);
        break;
      }

      case 'Enter': {
        event.preventDefault();
        const column = g.columns[g.currentCell.columnIndex];
        if (column?.kind === 'data' && column.renderer.activate) {
          const sourceIndex = sourceIndexAt(g, g.currentCell.viewIndex);
          const row = g.dataset.getRow(sourceIndex);
          column.renderer.activate(getDisplayValue(column, row), { row, sourceIndex, columnIndex: column.columnIndex, wrapMode: column.wrapMode });
          break;
        }
        if (g.currentCell.viewIndex < g.viewCount - 1) moveCurrentRow(g, g.currentCell.viewIndex + 1, false);
        break;
      }

      case 'a':
      case 'A':
        if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
          const target = event.target as HTMLElement | null;
          if (target?.isContentEditable || target?.closest?.('textarea, select, input:not([type=checkbox]):not([type=radio])')) return;
          event.preventDefault();
          selectAll(g.selection, g.multiSelect);
          notifySelectionChanged(g);
        }
        break;

      case ' ': {
        const instance = g.columns[g.currentCell.columnIndex]?.extensionRuntime?.instance;
        if (instance?.activateViaKeyboard) {
          event.preventDefault();
          const sourceIndex = sourceIndexAt(g, g.currentCell.viewIndex);
          const row = g.dataset.getRow(sourceIndex);
          instance.activateViaKeyboard({ row, sourceIndex, viewIndex: g.currentCell.viewIndex }, { shiftKey: event.shiftKey });
        }
        break;
      }

      case 'Tab': {
        const atLastCell = pos === cols.length - 1 && g.currentCell.viewIndex === g.viewCount - 1;
        const atFirstCell = pos === 0 && g.currentCell.viewIndex === 0;
        if (event.shiftKey) {
          if (atFirstCell) return;
          event.preventDefault();
          if (pos > 0) moveCurrentColumn(g, cols[pos - 1].columnIndex);
          else setCurrentCellSilently(g, g.currentCell.viewIndex - 1, cols[cols.length - 1].columnIndex);
        } else {
          if (atLastCell) return;
          event.preventDefault();
          if (pos < cols.length - 1) moveCurrentColumn(g, cols[pos + 1].columnIndex);
          else setCurrentCellSilently(g, g.currentCell.viewIndex + 1, cols[0].columnIndex);
        }
        break;
      }

      default:
        return;
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const cancelled = dispatchInputEvent(g, 'keyDown', event, () => ({ currentCell: currentCellRef(g) }));
    if (g.destroyed) return;
    if (!cancelled) runTransaction(g, 'keyboard', () => handleKeyDown(event));
    if (g.destroyed) return;
    if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.defaultPrevented) {
      focus.leaveForward();
    }
  };

  g.rootEl.addEventListener('keydown', onKeyDown);
  return () => g.rootEl.removeEventListener('keydown', onKeyDown);
}
