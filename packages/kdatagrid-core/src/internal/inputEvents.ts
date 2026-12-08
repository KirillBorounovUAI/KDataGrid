// Contrato en ../../../../engineering/specs/13-events-and-lifecycle.md

import type { GridPointerTarget } from '../types';
import type { GridState } from './state';
import { EXTENSION_INTERACTIVE_ATTR } from './constants';
import { emitNow, hasListeners } from './events';
import { runTransaction } from './transaction';
import { activateRow } from './pointerInput';
import type { HeaderInteractionController } from './headerInteraction';

const GRID_TARGET: GridPointerTarget = Object.freeze({ kind: 'grid' as const });

export function resolvePointerTarget<T>(g: GridState<T>, el: Element | null): GridPointerTarget {
  if (!el) return GRID_TARGET;

  if (g.rowsHostEl.contains(el)) {
    const rowEl = el.closest('.kdg-row');
    const node = rowEl ? g.activeRows.find((r) => r.el === rowEl) : undefined;
    if (!node || node.boundSourceIndex === null) return GRID_TARGET;
    const cellEl = el.closest('.kdg-cell');
    const slot = cellEl ? node.cellSlots.find((s) => s.cellNode === cellEl) : undefined;
    if (slot) return Object.freeze({ kind: 'cell' as const, sourceIndex: node.boundSourceIndex, columnIndex: slot.columnIndex });
    return Object.freeze({ kind: 'row' as const, sourceIndex: node.boundSourceIndex });
  }

  if (g.headerContentEl.contains(el)) {
    const cell = el.closest<HTMLElement>('.kdg-header-cell');
    const columnIndex = cell?.dataset.columnIndex !== undefined ? Number(cell.dataset.columnIndex) : NaN;
    if (Number.isInteger(columnIndex)) return Object.freeze({ kind: 'columnHeader' as const, columnIndex });
  }

  return GRID_TARGET;
}

export function dispatchInputEvent<T>(
  g: GridState<T>,
  name: 'click' | 'doubleClick' | 'contextMenu' | 'keyDown',
  nativeEvent: Event,
  extra: () => object,
): boolean {
  if (!g.api || !hasListeners(g.events, name)) return false;
  let prevented = false;
  let dispatching = true;
  const event = Object.freeze({
    ...extra(),
    api: g.api,
    nativeEvent,
    preventGridDefault(): void {
      if (dispatching) prevented = true;
    },
  });
  emitNow(g.events, name, event);
  dispatching = false;
  return prevented;
}

export function attachInputEventBehavior<T>(g: GridState<T>, header: HeaderInteractionController): () => void {
  const onClick = (event: MouseEvent): void => {
    if (header.consumeClickSuppression(event)) return;

    const el = event.target as Element | null;
    const target = resolvePointerTarget(g, el);
    const interactive = el?.closest(`[${EXTENSION_INTERACTIVE_ATTR}]`) ?? null;
    const generation = g.datasetToken;

    if (dispatchInputEvent(g, 'click', event, () => ({ target }))) {
      if (interactive) {
        event.stopPropagation();
        for (const listener of Array.from(g.selectionListeners)) listener();
      }
      return;
    }

    if (g.destroyed) return;
    if (interactive) return;

    if (target.kind === 'cell' || target.kind === 'row') {
      if (g.datasetToken !== generation) return;
      const columnIndex = target.kind === 'cell' ? target.columnIndex : null;
      const additive = event.ctrlKey || event.metaKey;
      runTransaction(g, 'pointer', () => activateRow(g, target.sourceIndex, columnIndex, { additive, shiftKey: event.shiftKey }));
    } else if (target.kind === 'columnHeader') {
      header.handleClick(target.columnIndex, event);
    }
  };

  const onDoubleClick = (event: MouseEvent): void => {
    const el = event.target as Element | null;
    const target = resolvePointerTarget(g, el);
    if (dispatchInputEvent(g, 'doubleClick', event, () => ({ target }))) return;
    if (g.destroyed) return;
    if (target.kind === 'columnHeader' && el?.closest('.kdg-resize-handle')) header.handleSeparatorDoubleClick(target.columnIndex);
  };

  const onContextMenu = (event: MouseEvent): void => {
    dispatchInputEvent(g, 'contextMenu', event, () => ({ target: resolvePointerTarget(g, event.target as Element | null) }));
  };

  g.rootEl.addEventListener('click', onClick, true);
  g.rootEl.addEventListener('dblclick', onDoubleClick, true);
  g.rootEl.addEventListener('contextmenu', onContextMenu, true);

  return () => {
    g.rootEl.removeEventListener('click', onClick, true);
    g.rootEl.removeEventListener('dblclick', onDoubleClick, true);
    g.rootEl.removeEventListener('contextmenu', onContextMenu, true);
  };
}
