// Contrato en ../../../../engineering/specs/09-interactions.md

import type { GridState } from './state';
import { refreshVisibleColumns, resolvedWidthOf } from './columnGeometry';
import { autoSizeColumn } from './columnAutosize';
import { reorderColumn } from './columnReorder';
import { EXTENSION_INTERACTIVE_ATTR } from './constants';
import { cycleColumnSort } from './operations';
import { requestPresentation } from './pending';
import { drainEvents, enqueueNotice, hasListeners } from './events';
import { runTransaction, trackColumnOrder, trackColumnWidth } from './transaction';

const DRAG_THRESHOLD_PX = 4;

const RESIZE_ACTIVE_CLASS = 'kdg-resize-handle-active';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function findColumnIndexFromHeaderCell(el: Element | null): number | null {
  const cell = el?.closest<HTMLElement>('.kdg-header-cell');
  if (!cell?.dataset.columnIndex) return null;
  const columnIndex = Number(cell.dataset.columnIndex);
  return Number.isNaN(columnIndex) ? null : columnIndex;
}

type DragMode = 'resize' | 'pending' | 'reorder';

interface DragState {
  mode: DragMode;
  columnIndex: number;
  startClientX: number;
  startWidth: number;
  initialWidth: number;
  gestureWidth: number;
  pendingWidth: number | null;
  pointerId: number;
  capturedEl: HTMLElement;
  captured: boolean;
}

// Una pérdida de captura tardía no debe cerrar el gesto siguiente.
function holdsPointer(gesture: DragState): boolean {
  if (!gesture.capturedEl.isConnected) return false;
  return !gesture.captured || gesture.capturedEl.hasPointerCapture(gesture.pointerId);
}

export interface HeaderInteractionController {
  detach(): void;
  consumeClickSuppression(event: MouseEvent): boolean;
  handleClick(columnIndex: number, event: MouseEvent): void;
  handleSeparatorDoubleClick(columnIndex: number): void;
}

// El separador tiene prioridad. En el cuerpo esperar el umbral antes de distinguir clic de reordenamiento.
export function attachHeaderInteractionBehavior<T>(g: GridState<T>): HeaderInteractionController {
  let drag: DragState | null = null;
  let rafHandle: number | null = null;
  let suppressClick = false;
  let suppressTimer: ReturnType<typeof setTimeout> | null = null;
  let closingFromPresentation = false;

  const ignoredPresses = new Map<number, boolean>();
  let watchingIgnored = false;
  let foreignRelease = false;
  let foreignTimer: ReturnType<typeof setTimeout> | null = null;
  const excludedClicks = new WeakSet<Event>();
  let lastClickExcluded = false;
  let previousClickExcluded = false;

  const armClickSuppression = (): void => {
    suppressClick = true;
    if (suppressTimer !== null) clearTimeout(suppressTimer);
    suppressTimer = setTimeout(() => {
      suppressClick = false;
      suppressTimer = null;
    }, 0);
  };

  const applyPendingResize = (): void => {
    if (!drag || drag.mode !== 'resize' || drag.pendingWidth === null) return;
    const gesture = drag;
    const columnIndex = gesture.columnIndex;
    const width = gesture.pendingWidth!;
    gesture.pendingWidth = null;
    runTransaction(g, 'pointer', () => {
      const column = g.columns[columnIndex];
      if (!column || column.width === width) return;
      trackColumnWidth(g, column);
      column.width = width;
      gesture.gestureWidth = width;
      requestPresentation(g, { geometry: true, reconcile: 2 });
    });
  };

  const scheduleResize = (): void => {
    if (rafHandle !== null) return;
    rafHandle = requestAnimationFrame(() => {
      rafHandle = null;
      if (g.destroyed) return;
      if (currentGesture()) applyPendingResize();
    });
  };

  const notifyResizeEnd = (columnIndex: number, initialWidth: number, finalWidth: number): void => {
    if (!g.api || g.destroyed || finalWidth === initialWidth) return;
    if (!hasListeners(g.events, 'columnResizeEnd')) return;
    enqueueNotice(g.events, 'columnResizeEnd', Object.freeze({ api: g.api, columnIndex, initialWidth, finalWidth }));
    if (!closingFromPresentation) drainEvents(g.events);
  };

  const clearDropTargetHighlight = (): void => {
    g.headerContentEl.querySelectorAll('.kdg-header-cell-drop-target').forEach((el) => el.classList.remove('kdg-header-cell-drop-target'));
  };

  // Al cancelar se descarta la muestra aún pendiente. El aviso conserva el último ancho
  // aplicado por el gesto, que un observador ya pudo haber vuelto a cambiar.
  const finishResize = (gesture: DragState, applyPending: boolean): void => {
    if (rafHandle !== null) {
      cancelAnimationFrame(rafHandle);
      rafHandle = null;
    }
    if (applyPending) {
      applyPendingResize();
      if (drag !== gesture) return;
    }
    drag = null;
    gesture.capturedEl.classList.remove(RESIZE_ACTIVE_CLASS);
    notifyResizeEnd(gesture.columnIndex, gesture.initialWidth, gesture.gestureWidth);
  };

  const abandonGesture = (gesture: DragState): void => {
    if (gesture.mode === 'resize') {
      finishResize(gesture, false);
      return;
    }
    drag = null;
    if (gesture.mode === 'reorder') {
      gesture.capturedEl.classList.remove('kdg-header-cell-dragging');
      clearDropTargetHighlight();
    }
  };

  const currentGesture = (): DragState | null => {
    if (drag && !holdsPointer(drag)) abandonGesture(drag);
    return drag;
  };

  const onLostPointerCapture = (): void => {
    currentGesture();
  };

  g.onHeaderCellsSynced = (): void => {
    if (!drag) return;
    closingFromPresentation = true;
    try {
      currentGesture();
    } finally {
      closingFromPresentation = false;
    }
    if (g.tx.depth === 0) drainEvents(g.events);
  };

  const onIgnoredPointerEnd = (event: PointerEvent): void => {
    if (!ignoredPresses.has(event.pointerId)) return;
    if (event.type !== 'pointerup') {
      forgetPress(event.pointerId);
      return;
    }
    ignoredPresses.set(event.pointerId, true);
    foreignRelease = true;
    if (foreignTimer !== null) clearTimeout(foreignTimer);
    foreignTimer = setTimeout(() => {
      foreignRelease = false;
      foreignTimer = null;
    }, 0);
  };

  const watchIgnoredPresses = (watch: boolean): void => {
    if (watchingIgnored === watch) return;
    watchingIgnored = watch;
    for (const type of ['pointerup', 'pointercancel'] as const) {
      if (watch) g.doc.addEventListener(type, onIgnoredPointerEnd, true);
      else g.doc.removeEventListener(type, onIgnoredPointerEnd, true);
    }
  };

  const ignorePress = (pointerId: number): void => {
    ignoredPresses.set(pointerId, false);
    watchIgnoredPresses(true);
  };

  const forgetPress = (pointerId: number): boolean => {
    const known = ignoredPresses.delete(pointerId);
    if (ignoredPresses.size === 0) watchIgnoredPresses(false);
    return known;
  };

  const forgetReleasedPresses = (pressing: number): void => {
    ignoredPresses.forEach((released, pointerId) => {
      if (released || pointerId === pressing) ignoredPresses.delete(pointerId);
    });
    if (ignoredPresses.size === 0) watchIgnoredPresses(false);
  };

  const isForeignClick = (event: MouseEvent): boolean => {
    const active = currentGesture();
    if (active && active.mode !== 'pending') return true;
    if (foreignRelease) return true;
    const pointerId = (event as PointerEvent).pointerId;
    return typeof pointerId === 'number' && forgetPress(pointerId);
  };

  const onPointerDown = (event: PointerEvent): void => {
    forgetReleasedPresses(event.pointerId);
    const active = currentGesture();
    if (active) {
      if (event.pointerId !== active.pointerId) {
        ignorePress(event.pointerId);
        return;
      }
      abandonGesture(active);
    }
    suppressClick = false;
    const target = event.target as Element | null;
    if (target?.closest(`[${EXTENSION_INTERACTIVE_ATTR}]`)) return;
    const handle = target?.closest<HTMLElement>('.kdg-resize-handle');
    const columnIndex = findColumnIndexFromHeaderCell(target);
    if (columnIndex === null) return;
    const column = g.columns[columnIndex];
    if (!column) return;

    if (handle && column.resizable) {
      event.preventDefault();
      event.stopPropagation();
      handle.setPointerCapture(event.pointerId);
      handle.classList.add(RESIZE_ACTIVE_CLASS);
      drag = {
        mode: 'resize',
        columnIndex,
        startClientX: event.clientX,
        startWidth: resolvedWidthOf(g, columnIndex) ?? column.width,
        initialWidth: column.width,
        gestureWidth: column.width,
        pendingWidth: null,
        pointerId: event.pointerId,
        capturedEl: handle,
        captured: handle.hasPointerCapture(event.pointerId),
      };
      return;
    }

    const headerCell = target?.closest<HTMLElement>('.kdg-header-cell');
    if (!headerCell) return;
    event.preventDefault();
    headerCell.setPointerCapture(event.pointerId);
    drag = {
      mode: 'pending',
      columnIndex,
      startClientX: event.clientX,
      startWidth: 0,
      initialWidth: column.width,
      gestureWidth: column.width,
      pendingWidth: null,
      pointerId: event.pointerId,
      capturedEl: headerCell,
      captured: headerCell.hasPointerCapture(event.pointerId),
    };
  };

  const onPointerMove = (event: PointerEvent): void => {
    const gesture = currentGesture();
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const deltaX = event.clientX - gesture.startClientX;

    if (gesture.mode === 'resize') {
      const column = g.columns[gesture.columnIndex];
      if (!column) return;
      gesture.pendingWidth = clamp(gesture.startWidth + deltaX, column.minWidth, column.maxWidth);
      scheduleResize();
      return;
    }

    if (gesture.mode === 'pending') {
      if (Math.abs(deltaX) < DRAG_THRESHOLD_PX) return;
      const column = g.columns[gesture.columnIndex];
      if (!column?.reorderable) return;
      gesture.mode = 'reorder';
      gesture.capturedEl.classList.add('kdg-header-cell-dragging');
    }

    if (gesture.mode === 'reorder') {
      clearDropTargetHighlight();
      const overEl = g.doc.elementFromPoint(event.clientX, event.clientY);
      const overCell = overEl?.closest<HTMLElement>('.kdg-header-cell');
      if (overCell && overCell !== gesture.capturedEl) overCell.classList.add('kdg-header-cell-drop-target');
    }
  };

  const onPointerUp = (event: PointerEvent): void => {
    const finished = currentGesture();
    if (!finished || event.pointerId !== finished.pointerId) return;

    if (finished.mode === 'resize') {
      if (event.type === 'pointercancel') {
        finishResize(finished, false);
        return;
      }
      armClickSuppression();
      finishResize(finished, true);
      return;
    }

    drag = null;

    if (finished.mode !== 'reorder') return;

    armClickSuppression();
    finished.capturedEl.classList.remove('kdg-header-cell-dragging');
    clearDropTargetHighlight();
    const overEl = g.doc.elementFromPoint(event.clientX, event.clientY);
    const targetColumnIndex = findColumnIndexFromHeaderCell(overEl);
    if (targetColumnIndex === null) return;
    const targetColumn = g.columns[targetColumnIndex];
    if (!targetColumn) return;
    runTransaction(g, 'pointer', () => {
      const dragged = g.columns[finished.columnIndex];
      if (!dragged || dragged.displayIndex === targetColumn.displayIndex) return;
      trackColumnOrder(g);
      reorderColumn(g, finished.columnIndex, targetColumn.displayIndex);
      refreshVisibleColumns(g);
      requestPresentation(g, { reorder: true });
    });
  };

  g.headerContentEl.addEventListener('pointerdown', onPointerDown);
  g.headerContentEl.addEventListener('pointermove', onPointerMove);
  g.headerContentEl.addEventListener('pointerup', onPointerUp);
  g.headerContentEl.addEventListener('pointercancel', onPointerUp);
  g.doc.addEventListener('lostpointercapture', onLostPointerCapture, true);

  return {
    detach(): void {
      if (rafHandle !== null) cancelAnimationFrame(rafHandle);
      if (suppressTimer !== null) clearTimeout(suppressTimer);
      if (foreignTimer !== null) clearTimeout(foreignTimer);
      ignoredPresses.clear();
      watchIgnoredPresses(false);
      g.onHeaderCellsSynced = null;
      if (drag?.mode === 'resize') drag.capturedEl.classList.remove(RESIZE_ACTIVE_CLASS);
      g.headerContentEl.removeEventListener('pointerdown', onPointerDown);
      g.headerContentEl.removeEventListener('pointermove', onPointerMove);
      g.headerContentEl.removeEventListener('pointerup', onPointerUp);
      g.headerContentEl.removeEventListener('pointercancel', onPointerUp);
      g.doc.removeEventListener('lostpointercapture', onLostPointerCapture, true);
    },

    consumeClickSuppression(event: MouseEvent): boolean {
      const target = event.target as Element | null;
      if (target && g.headerContentEl.contains(target)) {
        const excluded = isForeignClick(event);
        if (excluded) excludedClicks.add(event);
        previousClickExcluded = lastClickExcluded;
        lastClickExcluded = excluded;
      }
      if (suppressClick) {
        suppressClick = false;
        return true;
      }
      return target?.closest('.kdg-resize-handle') != null;
    },

    handleClick(columnIndex: number, event: MouseEvent): void {
      if (excludedClicks.has(event)) return;
      runTransaction(g, 'pointer', () => cycleColumnSort(g, columnIndex, event.ctrlKey || event.metaKey));
    },

    handleSeparatorDoubleClick(columnIndex: number): void {
      const active = currentGesture();
      if ((active && active.mode !== 'pending') || lastClickExcluded || previousClickExcluded) return;
      const column = g.columns[columnIndex];
      if (!column || !column.resizable) return;
      const initialWidth = column.width;
      let gestureWidth = initialWidth;
      runTransaction(g, 'pointer', () => {
        autoSizeColumn(g, columnIndex);
        gestureWidth = column.width;
      });
      notifyResizeEnd(columnIndex, initialWidth, gestureWidth);
    },
  };
}
