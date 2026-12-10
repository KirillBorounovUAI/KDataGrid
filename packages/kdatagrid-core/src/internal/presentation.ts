// Contrato en ../../../../engineering/specs/04-virtualization.md

import type { GridState } from './state';
import type { ColumnRuntime } from './columns';
import {
  columnDisplayPositions,
  destroyExtensionInstances,
  formatHeaderText,
  sortGlyph,
  visibleColumnsInColumnIndexOrder,
  wrapModeClassName,
} from './columns';
import { applyColumnReorderGeometry, bindFrozenPosition, syncEmptyColumns, updateColumnGeometry, updateResizeHandleLastClass } from './columnGeometry';
import { addCellSlot, bindCellSlot, removeCellSlot, unbindRowNode } from './rowPool';
import { applyCellStyling, applyRowAndCellStyling } from './rowStyling';
import { applyVisualStyleVars } from './styling';
import { beginNewGeometryEpoch, ensureViewportFilled, reconcileViewport } from './viewport';
import { refreshRowVisualState } from './visualState';
import { createPending } from './pending';

const MAX_FLUSH_PASSES = 8;

function findHeaderCell<T>(g: GridState<T>, columnIndex: number): HTMLElement | null {
  return g.headerContentEl.querySelector<HTMLElement>(`.kdg-header-cell[data-column-index="${columnIndex}"]`);
}

// Mostrar de nuevo una columna requiere servicios sobre el estado vigente.
function ensureExtensionInstance<T>(g: GridState<T>, column: ColumnRuntime<T>): void {
  const runtime = column.extensionRuntime;
  if (!runtime || runtime.instance || !g.extensionServices) return;
  runtime.instance = runtime.definition.create(g.extensionServices, column.columnIndex);
}

function createHeaderCell<T>(g: GridState<T>, column: ColumnRuntime<T>, displayPosition: number | undefined): HTMLDivElement {
  const cell = g.doc.createElement('div');
  cell.className = column.headerClassName ? `kdg-header-cell ${column.headerClassName}` : 'kdg-header-cell';
  if (column.sortable || column.reorderable) cell.classList.add('kdg-header-actionable');
  cell.dataset.columnIndex = String(column.columnIndex);
  bindFrozenPosition(cell, column);
  if (displayPosition !== undefined) cell.style.gridColumn = String(displayPosition);
  applyVisualStyleVars(cell, 'header-cell', column.headerStyle);

  if (column.kind !== 'extension' || column.header !== '') {
    const label = g.doc.createElement('span');
    label.className = `kdg-header-label ${wrapModeClassName(column.wrapMode)}`;
    label.textContent = formatHeaderText(column);
    cell.appendChild(label);

    const glyph = g.doc.createElement('span');
    glyph.className = 'kdg-sort-glyph';
    cell.appendChild(glyph);
  }

  if (column.resizable && column.autoSizeMode !== 'fill') {
    const edge = g.doc.createElement('div');
    edge.className = 'kdg-resize-edge';
    const handle = g.doc.createElement('div');
    handle.className = 'kdg-resize-handle';
    edge.appendChild(handle);
    cell.appendChild(edge);
  }

  const instance = column.extensionRuntime?.instance;
  if (column.kind === 'extension' && instance) {
    const extHost = g.doc.createElement('div');
    extHost.className = 'kdg-extension-header-host';
    cell.appendChild(extHost);
    instance.mountHeader?.(extHost);
  }

  return cell;
}

function insertHeaderCell<T>(g: GridState<T>, cell: HTMLElement, columnIndex: number): void {
  let before: Element | null = null;
  for (const existing of Array.from(g.headerContentEl.children)) {
    if (Number((existing as HTMLElement).dataset.columnIndex) > columnIndex) {
      before = existing;
      break;
    }
  }
  g.headerContentEl.insertBefore(cell, before);
}

export function updateHeaderSortGlyphs<T>(g: GridState<T>): void {
  const cells = g.headerContentEl.querySelectorAll<HTMLElement>('.kdg-header-cell');
  cells.forEach((cell) => {
    const columnIndex = Number(cell.dataset.columnIndex);
    const glyphEl = cell.querySelector<HTMLElement>('.kdg-sort-glyph');
    if (!glyphEl) return;
    const descriptorIndex = g.sortDescriptors.findIndex((d) => d.columnIndex === columnIndex);
    if (descriptorIndex === -1) {
      glyphEl.textContent = '';
      return;
    }
    const descriptor = g.sortDescriptors[descriptorIndex];
    glyphEl.textContent = sortGlyph(descriptor.direction, g.sortDescriptors.length > 1 ? descriptorIndex + 1 : undefined);
  });
}

export function teardownColumnPresentation<T>(g: GridState<T>): void {
  for (const node of g.activeRows) {
    if (node.el.parentNode === g.rowsHostEl) g.rowsHostEl.removeChild(node.el);
    unbindRowNode(node, g.mountedColumns);
    g.onRowDiscarded?.(node);
  }
  for (const node of g.detachedPool) g.onRowDiscarded?.(node);
  g.activeRows = [];
  g.detachedPool = [];
  destroyExtensionInstances(g.mountedColumns);
  g.headerContentEl.replaceChildren();
  g.mountedColumns = [];
}

export function syncColumnPresentation<T>(g: GridState<T>, bindAdded: boolean): void {
  const desired = visibleColumnsInColumnIndexOrder(g.columns);

  if (desired.length === 0 || g.mountedColumns.length === 0) {
    teardownColumnPresentation(g);
    updateColumnGeometry(g);
    syncEmptyColumns(g);
    const positions = columnDisplayPositions(g.visibleOrderedColumns);
    for (const column of desired) {
      ensureExtensionInstance(g, column);
      g.headerContentEl.appendChild(createHeaderCell(g, column, positions.get(column.columnIndex)));
    }
    g.mountedColumns = desired;
    updateHeaderSortGlyphs(g);
    updateResizeHandleLastClass(g);
    return;
  }

  const desiredSet = new Set(desired);
  const mountedSet = new Set(g.mountedColumns);
  const removed = g.mountedColumns.filter((c) => !desiredSet.has(c));
  const added = desired.filter((c) => !mountedSet.has(c));
  const nodes = g.activeRows.concat(g.detachedPool);

  for (const column of removed) {
    for (const node of nodes) removeCellSlot(node, column);
    destroyExtensionInstances([column]);
    findHeaderCell(g, column.columnIndex)?.remove();
  }

  for (const column of added) {
    ensureExtensionInstance(g, column);
    insertHeaderCell(g, createHeaderCell(g, column, undefined), column.columnIndex);
    for (const node of nodes) addCellSlot(g.doc, node, column);
  }

  g.mountedColumns = desired;
  applyColumnReorderGeometry(g);

  if (bindAdded && added.length > 0) {
    for (const node of g.activeRows) {
      if (node.boundSourceIndex === null || node.boundViewIndex === null) continue;
      const row = g.dataset.getRow(node.boundSourceIndex);
      for (const column of added) {
        const slot = node.cellSlots.find((s) => s.columnIndex === column.columnIndex);
        if (!slot) continue;
        bindCellSlot(slot, column, row, node.boundSourceIndex, node.boundViewIndex, g.viewGeneration);
        applyCellStyling(column, slot, row);
      }
    }
  }

  if (added.length > 0) updateHeaderSortGlyphs(g);
}

function detachAllActiveRows<T>(g: GridState<T>): void {
  for (const node of g.activeRows) {
    if (node.el.parentNode === g.rowsHostEl) g.rowsHostEl.removeChild(node.el);
    unbindRowNode(node, g.mountedColumns);
    g.detachedPool.push(node);
  }
  g.activeRows = [];
}

function refreshMountedStyles<T>(g: GridState<T>): void {
  for (const node of g.activeRows) {
    if (node.boundSourceIndex === null) continue;
    applyRowAndCellStyling(g, node, g.dataset.getRow(node.boundSourceIndex));
  }
}

function flushOnce<T>(g: GridState<T>): void {
  const p = g.pending;
  g.pending = createPending();
  let reconcile = p.reconcile;

  if (p.rebind) {
    detachAllActiveRows(g);
    reconcile = 2;
  }

  if (p.columns) {
    syncColumnPresentation(g, !p.rebind);
    g.onHeaderCellsSynced?.();
    if (reconcile < 1) reconcile = 1;
  } else {
    if (p.reorder) applyColumnReorderGeometry(g);
    if (p.geometry) {
      updateColumnGeometry(g);
      if (reconcile < 1) reconcile = 1;
    }
  }

  if (p.epoch || p.geometry || p.columns) beginNewGeometryEpoch(g);
  if (p.sortGlyphs) updateHeaderSortGlyphs(g);
  // Alinear la pista externa antes de devolver el control. ResizeObserver
  // cubre después cambios de altura de fuentes, temas o extensiones.
  if (p.columns || p.geometry || p.reorder || p.sortGlyphs) {
    const height = g.doc.defaultView?.getComputedStyle(g.headerViewportEl).height;
    if (height && height !== 'auto') g.rootEl.style.setProperty('--_kdg-header-height', height);
  }

  if (reconcile === 2) reconcileViewport(g);
  else if (reconcile === 1) ensureViewportFilled(g);

  if (p.styles) refreshMountedStyles(g);
  if (reconcile === 0 && p.visual) refreshRowVisualState(g);
  if (p.selection) for (const listener of Array.from(g.selectionListeners)) listener();

  g.onAfterNavigate?.();
}

// Montar contenido puede invalidar la geometría durante la propia pasada.
export function flushPresentation<T>(g: GridState<T>): void {
  if (g.destroyed) {
    g.pending = createPending();
    return;
  }
  let passes = 0;
  while (g.pending.dirty && passes++ < MAX_FLUSH_PASSES) flushOnce(g);
}
