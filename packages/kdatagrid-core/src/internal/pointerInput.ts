// Contrato en ../../../../engineering/specs/09-interactions.md

import type { GridState } from './state';
import { selectOnly, toggleRow } from './selection';
import { selectViewRangeReplace, selectViewRangeAdditive, viewIndexOfSource } from './sortEngine';
import { notifySelectionChanged } from './visualState';
import { EXTENSION_INTERACTIVE_ATTR } from './constants';

export interface ClickModifiers {
  additive: boolean;
  shiftKey: boolean;
}

export function activateRow<T>(g: GridState<T>, sourceIndex: number, columnIndex: number | null, modifiers: ClickModifiers): void {
  const viewIndex = viewIndexOfSource(g, sourceIndex);
  if (viewIndex < 0) return;
  const targetColumnIndex = columnIndex ?? g.currentCell?.columnIndex ?? g.visibleOrderedColumns[0]?.columnIndex;
  if (targetColumnIndex === undefined) return;

  if (!g.multiSelect) {
    selectOnly(g.selection, sourceIndex);
    g.anchorViewIndex = viewIndex;
  } else if (modifiers.shiftKey) {
    if (g.anchorViewIndex !== null) {
      const selectRange = modifiers.additive ? selectViewRangeAdditive : selectViewRangeReplace;
      selectRange(g, g.anchorViewIndex, viewIndex);
    } else {
      selectOnly(g.selection, sourceIndex);
      g.anchorViewIndex = viewIndex;
    }
  } else if (modifiers.additive) {
    toggleRow(g.selection, sourceIndex, g.multiSelect);
    g.anchorViewIndex = viewIndex;
  } else {
    selectOnly(g.selection, sourceIndex);
    g.anchorViewIndex = viewIndex;
  }

  g.currentCell = { viewIndex, columnIndex: targetColumnIndex };
  notifySelectionChanged(g);
}

export function attachPointerBehavior<T>(g: GridState<T>): () => void {
  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Element | null;
    if (target?.closest(`[${EXTENSION_INTERACTIVE_ATTR}]`)) return;
    const rowEl = target?.closest('.kdg-row');
    if (!rowEl || !g.rowsHostEl.contains(rowEl)) return;

    event.preventDefault();
    g.rootEl.focus({ preventScroll: true });
  };

  g.rowsHostEl.addEventListener('pointerdown', onPointerDown);
  return () => g.rowsHostEl.removeEventListener('pointerdown', onPointerDown);
}
