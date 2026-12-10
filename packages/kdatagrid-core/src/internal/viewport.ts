// Contrato en ../../../../engineering/specs/05-scrolling-and-geometry.md

import type { GridState } from './state';
import type { RowNode } from './rowPool';
import { createRowNode, createRowShell, bindRowNode, unbindRowNode } from './rowPool';
import { refreshRowVisualState } from './visualState';
import { applyRowAndCellStyling } from './rowStyling';
import { sourceIndexAt } from './sortEngine';
import { columnsInDisplayOrder, columnDisplayPositions } from './columns';
import type { VerticalEdges } from './verticalGeometry';
import { fitsInViewport, intersectsViewport, measureRow, measureViewport, prepareMeasure } from './verticalGeometry';

function bindToViewIndex<T>(g: GridState<T>, node: RowNode, viewIndex: number): void {
  const row = bindRowNode(node, viewIndex, sourceIndexAt(g, viewIndex), g.mountedColumns, g.dataset, g.viewGeneration);
  applyRowAndCellStyling(g, node, row);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function acquireNode<T>(g: GridState<T>): RowNode {
  const pooled = g.detachedPool.pop();
  if (pooled) return pooled;
  const node = createRowNode(g.doc, g.mountedColumns, columnDisplayPositions(columnsInDisplayOrder(g.mountedColumns)));
  g.onRowCreated?.(node);
  return node;
}

function detachNode<T>(g: GridState<T>, node: RowNode): void {
  unbindRowNode(node, g.mountedColumns);
  if (node.el.parentNode === g.rowsHostEl) {
    g.rowsHostEl.removeChild(node.el);
  }
  g.detachedPool.push(node);
}

function mountAtEnd<T>(g: GridState<T>, node: RowNode): void {
  g.rowsHostEl.appendChild(node.el);
}

const idleShells = new WeakMap<Element, HTMLDivElement[]>();

function acquireShell<T>(g: GridState<T>): HTMLDivElement {
  return idleShells.get(g.rowsHostEl)?.pop() ?? createRowShell(g.doc);
}

function releaseShell<T>(g: GridState<T>, shell: HTMLDivElement): void {
  if (shell.parentNode === g.rowsHostEl) g.rowsHostEl.removeChild(shell);
  const idle = idleShells.get(g.rowsHostEl);
  if (idle) idle.push(shell);
  else idleShells.set(g.rowsHostEl, [shell]);
}

// Durante la medición puede entrar trabajo síncrono del adaptador. Proteger la ventana a medio reconciliar.
function guarded<T, R>(g: GridState<T>, fn: () => R): R {
  const before = g.firstVisibleRowIndex;
  g.viewportDepth++;
  try {
    return fn();
  } finally {
    g.viewportDepth--;
    if (g.viewportDepth === 0 && g.pendingNavigation && g.firstVisibleRowIndex !== before) g.pendingNavigation = null;
  }
}

export function isViewportBusy<T>(g: GridState<T>): boolean {
  return g.viewportDepth > 0;
}

const BATCH_GROWTH = 4;

const BATCH_LIMIT = 32;

// Agrupar el crecimiento para alternar menos veces escrituras de DOM y lecturas de layout.
function nextBatchSize(free: number, averageHeight: number, sampleRows: number): number {
  const estimate = averageHeight > 0 ? Math.ceil(free / averageHeight) : Number.POSITIVE_INFINITY;
  return Math.max(1, Math.min(estimate, sampleRows * BATCH_GROWTH, BATCH_LIMIT));
}

function resetActiveRowsTo<T>(g: GridState<T>, targetFirstViewIndex: number): void {
  const rows = g.activeRows;
  const remaining = Math.max(0, g.viewCount - targetFirstViewIndex);
  let bound = 0;
  if (rows.length === 0) {
    for (let i = Math.min(remaining, BATCH_GROWTH); i > 0; i--) {
      const node = acquireNode(g);
      bindToViewIndex(g, node, targetFirstViewIndex + bound);
      mountAtEnd(g, node);
      rows.push(node);
      bound++;
    }
  }
  const reusable = Math.min(rows.length, remaining);

  if (reusable > bound) {
    let viewport: VerticalEdges | null = null;
    let sample = 0;
    let count = Math.min(reusable, BATCH_GROWTH);
    for (;;) {
      for (const end = bound + count; bound < end; bound++) bindToViewIndex(g, rows[bound], targetFirstViewIndex + bound);
      if (bound >= reusable) break;
      viewport ??= measureViewport(g);
      const bottom = measureRow(rows[bound - 1]).bottom;
      if (bottom >= viewport.bottom) break;
      const averageHeight = (bottom - measureRow(rows[sample]).top) / (bound - sample);
      count = Math.min(reusable - bound, nextBatchSize(viewport.bottom - bottom, averageHeight, bound - sample));
      sample = bound;
    }
  }

  while (rows.length > bound) {
    detachNode(g, rows.pop()!);
  }
}

function rotateForward<T>(g: GridState<T>, count: number): void {
  for (let i = 0; i < count && g.activeRows.length > 0; i++) {
    const leaving = g.activeRows.shift()!;
    const currentLast = g.activeRows.length > 0 ? g.activeRows[g.activeRows.length - 1].boundViewIndex! : leaving.boundViewIndex!;
    const nextViewIndex = currentLast + 1;
    detachNode(g, leaving);
    if (nextViewIndex > g.viewCount - 1) continue;
    const node = acquireNode(g);
    bindToViewIndex(g, node, nextViewIndex);
    mountAtEnd(g, node);
    g.activeRows.push(node);
  }
}

function advanceWithinWindow<T>(g: GridState<T>, delta: number): void {
  const blind = Math.min(delta, BATCH_GROWTH);
  for (const node of g.activeRows.splice(0, delta - blind)) detachNode(g, node);
  rotateForward(g, blind);
}

function maxRowsInViewport<T>(g: GridState<T>): number {
  return Math.ceil((g.rowsHostEl.clientHeight + 1) / Math.max(1, g.minRowHeight)) + 1;
}

function minRowExtent<T>(g: GridState<T>, height: number): number {
  return (Math.max(1, g.minRowHeight) * height) / (g.rowsHostEl.clientHeight + 1);
}

function mayReachEnd<T>(g: GridState<T>, lastIndex: number): boolean {
  return lastIndex + maxRowsInViewport(g) >= g.viewCount - 1;
}

export function isNearEnd<T>(g: GridState<T>): boolean {
  const rows = g.activeRows;
  return rows.length > 0 && mayReachEnd(g, rows[rows.length - 1].boundViewIndex!);
}

// Acotar el historial local de alturas. Una medida observada en una posición puede cambiar en otra.
const TRACKED_POSITIONS = 8;

interface Advance {
  changed: boolean;
  need: number;
}

function advanceTowardEnd<T>(g: GridState<T>, target: number): Advance {
  const rows = g.activeRows;
  const endIndex = g.viewCount - 1;
  const viewport = measureViewport(g);
  const height = viewport.bottom - viewport.top;
  const minHeight = minRowExtent(g, height);
  let changed = false;
  let need = Number.POSITIVE_INFINITY;

  const certain = Math.min(target, endIndex - maxRowsInViewport(g) + 1) - rows[0].boundViewIndex!;
  if (certain > 0) {
    advanceWithinWindow(g, certain);
    changed = true;
  }

  const distance = target - rows[0].boundViewIndex!;
  if (distance > BATCH_GROWTH && distance < rows.length && growToFillViewport(g, rows[distance])) changed = true;

  for (;;) {
    if (target <= rows[0].boundViewIndex!) break;
    if (growToFillViewport(g)) changed = true;

    const last = rows[rows.length - 1];
    const missing = endIndex - last.boundViewIndex!;
    const lastBottom = measureRow(last).bottom;
    const extent = lastBottom - measureRow(rows[0]).top;
    if (missing === 0 && extent <= height) break;

    need = Math.min(need, extent + missing * minHeight);
    const pending = Math.min(target - rows[0].boundViewIndex!, rows.length - 1);
    let drop = 1;
    while (drop < pending) {
      const deep = drop + TRACKED_POSITIONS;
      const bound = (Math.min(TRACKED_POSITIONS, rows.length - drop) + missing) * minHeight + (deep < rows.length ? lastBottom - measureRow(rows[deep]).top : 0);
      if (bound <= height) break;
      need = Math.min(need, bound);
      drop++;
    }

    if (drop === 1 && missing > 0 && (rows.length === 1 || lastBottom - measureRow(rows[1]).top < height)) {
      rotateForward(g, 1);
    } else {
      for (const node of rows.splice(0, drop)) detachNode(g, node);
    }
    changed = true;
  }
  return { changed, need };
}

function appendToward<T>(g: GridState<T>, to: number, height: number, minHeight: number): boolean {
  const rows = g.activeRows;
  const start = rows.length;
  let left = to - rows[start - 1].boundViewIndex!;
  if (left <= 0) return true;
  if (left * minHeight > height) return false;
  const heights: number[] = [];
  for (let i = Math.max(start > 1 ? 1 : 0, start - TRACKED_POSITIONS); i < start; i++) {
    const rect = measureRow(rows[i]);
    heights.push(rect.bottom - rect.top);
  }
  heights.sort((a, b) => a - b);
  if (left * heights[(heights.length - 1) >> 1] > height) return false;

  let count = Math.min(left, BATCH_GROWTH);
  for (;;) {
    for (let i = 0; i < count; i++) {
      const node = acquireNode(g);
      bindToViewIndex(g, node, rows[rows.length - 1].boundViewIndex! + 1);
      mountAtEnd(g, node);
      rows.push(node);
    }
    left -= count;
    if (left === 0) return true;
    const added = rows.length - start;
    const averageHeight = (measureRow(rows[rows.length - 1]).bottom - measureRow(rows[start]).top) / added;
    if (left * averageHeight > height) return false;
    count = Math.min(left, nextBatchSize(height, averageHeight, added));
  }
}

function mountBlockFrom<T>(g: GridState<T>, target: number, height: number, before: Element): RowNode[] {
  const endIndex = g.viewCount - 1;
  const block: RowNode[] = [];
  let sample = 0;
  let count = Math.min(endIndex - target + 1, BATCH_GROWTH);
  for (;;) {
    for (let i = 0; i < count; i++) {
      const node = acquireNode(g);
      bindToViewIndex(g, node, target + block.length);
      g.rowsHostEl.insertBefore(node.el, before);
      block.push(node);
    }
    const left = endIndex - block[block.length - 1].boundViewIndex!;
    if (left <= 0) break;
    const top = measureRow(block[0]).top;
    const bottom = measureRow(block[block.length - 1]).bottom;
    if (bottom - top >= height) break;
    const averageHeight = (bottom - measureRow(block[sample]).top) / (block.length - sample);
    count = Math.min(left, nextBatchSize(height - (bottom - top), averageHeight, block.length - sample));
    sample = block.length;
  }
  return block;
}

function remountAfter<T>(g: GridState<T>, previous: RowNode[], block: RowNode[]): void {
  const first = block[0].boundViewIndex!;
  const count = block.length;
  for (const node of block) detachNode(g, node);
  for (let i = 0; i < count; i++) {
    const node = acquireNode(g);
    bindToViewIndex(g, node, first + i);
    mountAtEnd(g, node);
    previous.push(node);
  }
}

function replaceWindow<T>(g: GridState<T>, block: RowNode[]): void {
  for (const node of g.activeRows) detachNode(g, node);
  g.activeRows = block;
}

interface EndZoneAdvance {
  floor: number;
  need: number;
}

function advanceInEndZone<T>(g: GridState<T>, target: number): EndZoneAdvance {
  const previous = g.activeRows;
  let lastIndex = previous[previous.length - 1].boundViewIndex!;
  let merged = false;

  if (target > lastIndex + 1) {
    const viewport = measureViewport(g);
    const height = viewport.bottom - viewport.top;
    appendToward(g, g.viewCount - 1, height, minRowExtent(g, height));
    if (previous[previous.length - 1].boundViewIndex !== lastIndex) {
      lastIndex = previous[previous.length - 1].boundViewIndex!;
      merged = true;
    }
  }

  if (target > lastIndex + 1) {
    const viewport = measureViewport(g);
    const height = viewport.bottom - viewport.top;
    const block = mountBlockFrom(g, target, height, previous[0].el);

    if (block[block.length - 1].boundViewIndex !== g.viewCount - 1) {
      replaceWindow(g, block);
      return { floor: lastIndex + 1, need: NaN };
    }

    const minHeight = minRowExtent(g, height);
    g.activeRows = block;
    const probe = probeLeadingRows(g, false, height, minHeight, lastIndex + 1, previous[0].boundViewIndex! + 1);
    if (!probe.reached) {
      for (const node of previous) detachNode(g, node);
      settleLeadingProbe(g, probe, false, height, minHeight);
      return { floor: block[0].boundViewIndex!, need: probe.need };
    }

    remountAfter(g, previous, block);
    g.activeRows = previous;
    merged = true;
  }

  const advance = advanceTowardEnd(g, target);
  return { floor: advance.changed || merged ? g.activeRows[0].boundViewIndex! : -1, need: advance.need };
}

function mountWindowStartingAt<T>(g: GridState<T>, target: number): void {
  const previous = g.activeRows;
  const oldFirst = previous[0].boundViewIndex!;
  const gap = oldFirst - target;
  const before = previous[0].el;
  const block: RowNode[] = [];

  let viewport: VerticalEdges | null = null;
  let sample = 0;
  let count = Math.min(gap, BATCH_GROWTH);
  for (;;) {
    for (let i = 0; i < count; i++) {
      const node = acquireNode(g);
      bindToViewIndex(g, node, target + block.length);
      g.rowsHostEl.insertBefore(node.el, before);
      block.push(node);
    }
    if (block.length === gap) {
      g.activeRows = block.concat(previous);
      return;
    }
    viewport ??= measureViewport(g);
    const bottom = measureRow(block[block.length - 1]).bottom;
    if (bottom >= viewport.bottom) break;
    const averageHeight = (bottom - measureRow(block[sample]).top) / (block.length - sample);
    count = Math.min(gap - block.length, nextBatchSize(viewport.bottom - bottom, averageHeight, block.length - sample));
    sample = block.length;
  }

  for (const node of previous) detachNode(g, node);
  g.activeRows = block;
}

function trimExcessRows<T>(g: GridState<T>): boolean {
  const rows = g.activeRows;
  if (rows.length <= 1) return false;
  const viewport = measureViewport(g);
  let keep = rows.length;
  while (keep > 1 && measureRow(rows[keep - 1]).top >= viewport.bottom) keep--;
  if (keep === rows.length) return false;
  for (const node of rows.splice(keep)) detachNode(g, node);
  return true;
}

function growToFillViewport<T>(g: GridState<T>, from?: RowNode, reserved = 0): boolean {
  const rows = g.activeRows;
  if (rows.length === 0) return false;
  const viewport = measureViewport(g);
  const edge = from ? measureRow(from).top + (viewport.bottom - viewport.top) - reserved : viewport.bottom;
  let sample = Math.max(0, rows.length - BATCH_GROWTH);
  let grew = false;

  for (;;) {
    const last = rows[rows.length - 1];
    const remaining = g.viewCount - 1 - last.boundViewIndex!;
    if (remaining <= 0) break;
    const bottom = measureRow(last).bottom;
    if (bottom >= edge) break;

    const sampleRows = rows.length - sample;
    let averageHeight = (bottom - measureRow(rows[sample]).top) / sampleRows;
    if (!grew && sample > 0) averageHeight = Math.max(averageHeight, (bottom - measureRow(rows[0]).top) / rows.length);
    const count = Math.min(remaining, nextBatchSize(edge - bottom, averageHeight, sampleRows));
    sample = rows.length;
    for (let i = 0; i < count; i++) {
      const node = acquireNode(g);
      bindToViewIndex(g, node, rows[rows.length - 1].boundViewIndex! + 1);
      mountAtEnd(g, node);
      rows.push(node);
    }
    grew = true;
  }
  return grew;
}

// Evaluar la ventana candidata completa. Anteponer una fila puede cambiar el alto de las demás.
function applyFinalLimit<T>(g: GridState<T>, floor: number, known: number, resting: boolean): number | undefined {
  const rows = g.activeRows;
  if (rows.length === 0) return NaN;
  if (!Number.isNaN(known)) return known;
  const firstIndex = rows[0].boundViewIndex!;
  if (firstIndex <= floor) return firstIndex === 0 ? Number.POSITIVE_INFINITY : NaN;
  if (g.viewCount - firstIndex >= maxRowsInViewport(g)) return Number.POSITIVE_INFINITY;

  const viewport = measureViewport(g);
  const height = viewport.bottom - viewport.top;
  if (height <= 0) return NaN;
  if (resting && stillDiscarded(g, height)) return undefined;

  const mounted = rows.length;
  const minHeight = minRowExtent(g, height);
  const probe = probeLeadingRows(g, true, height, minHeight, floor);
  if (settleLeadingProbe(g, probe, true, height, minHeight) === 0) {
    for (const node of rows.splice(mounted)) detachNode(g, node);
  }
  return probe.floored && floor > 0 ? NaN : probe.need;
}

interface LeadingProbe {
  added: number;
  keep: number;
  untested: number;
  need: number;
  reached: boolean;
  floored: boolean;
}

// Probar la posición anterior puede cambiar hasta la altura de las filas comunes por selectores de posición.
function probeLeadingRows<T>(g: GridState<T>, toEnd: boolean, height: number, minHeight: number, minIndex: number, lowIndex = minIndex): LeadingProbe {
  const rows = g.activeRows;
  const endIndex = g.viewCount - 1;
  const maxRows = maxRowsInViewport(g);
  const shells: HTMLDivElement[] = [];
  const probe: LeadingProbe = { added: 0, keep: 0, untested: 0, need: Number.POSITIVE_INFINITY, reached: false, floored: false };
  let batch = 0;
  let sample = 0;

  try {
    for (;;) {
      const reserved = shells.length * minHeight;
      if (toEnd) growToFillViewport(g, rows[0], reserved);
      const count = rows.length;
      const last = rows[count - 1];
      const missing = toEnd ? endIndex - last.boundViewIndex! : 0;
      const top = measureRow(rows[0]).top;
      const bottom = measureRow(last).bottom;
      const extent = bottom - top;
      const bound = reserved + extent + missing * minHeight;
      let fits = false;

      if (shells.length > 0) {
        if (bound <= height) {
          if (rows[0].boundViewIndex! <= minIndex) {
            probe.reached = true;
            break;
          }
          const shell = shells.pop()!;
          const node = acquireNode(g);
          bindToViewIndex(g, node, rows[0].boundViewIndex! - 1);
          g.rowsHostEl.replaceChild(node.el, shell);
          releaseShell(g, shell);
          rows.unshift(node);
          probe.added++;
          batch = 1;
          continue;
        }
        probe.need = Math.min(probe.need, bound);
      } else if (missing === 0 && extent <= height) {
        fits = true;
        probe.keep = probe.added;
        probe.untested = 0;
      } else if (probe.added > 0) {
        probe.need = Math.min(probe.need, bound);
        if (batch > 1) probe.untested = batch - 1;
      }
      if (batch > 0) sample = batch;
      batch = 0;

      const reference = shells.length === 0 && missing === 0 && (fits || probe.added === 0);
      const firstIndex = rows[0].boundViewIndex! - shells.length;

      if (!reference) {
        const deepStart = Math.min(count, Math.max(0, TRACKED_POSITIONS - shells.length));
        const deep = deepStart < count ? bottom - measureRow(rows[deepStart]).top : 0;
        const next = (shells.length + 1 + deepStart + missing) * minHeight + deep;
        if (next > height && (!Number.isFinite(probe.need) || next >= probe.need)) {
          probe.need = Math.min(probe.need, next);
          break;
        }
        if (shells.length + count + missing >= maxRows) break;
      }
      if (firstIndex <= lowIndex) {
        probe.floored = true;
        break;
      }

      if (reference) {
        let direct = 1;
        if (fits) {
          const sampleRows = sample > 0 ? Math.min(sample, count) : Math.min(BATCH_GROWTH, count);
          const sampleExtent = (sampleRows < count ? measureRow(rows[sampleRows]).top : bottom) - top;
          const averageHeight = Math.max(sampleExtent / sampleRows, extent / count);
          direct = Math.max(1, nextBatchSize(height - extent - minHeight, averageHeight, sampleRows) - 1);
        }
        direct = Math.min(direct, firstIndex - minIndex);
        if (direct >= 1) {
          for (let i = 1; i <= direct; i++) {
            const node = acquireNode(g);
            bindToViewIndex(g, node, firstIndex - i);
            g.rowsHostEl.insertBefore(node.el, rows[0].el);
            rows.unshift(node);
          }
          probe.added += direct;
          batch = direct;
          continue;
        }
      }
      const shell = acquireShell(g);
      g.rowsHostEl.insertBefore(shell, shells[0] ?? rows[0].el);
      shells.unshift(shell);
    }
  } finally {
    for (const shell of shells) releaseShell(g, shell);
  }
  return probe;
}

// Cerrar el sondeo sin desmontar las celdas que pertenecen también a la ventana definitiva.
function settleLeadingProbe<T>(g: GridState<T>, probe: LeadingProbe, toEnd: boolean, height: number, minHeight: number): number {
  const rows = g.activeRows;
  let pending = probe.added - probe.keep;
  if (pending === 0) return probe.keep;

  for (const node of rows.splice(0, pending - probe.untested)) detachNode(g, node);
  pending = probe.untested;

  while (pending > 0) {
    if (toEnd) growToFillViewport(g);
    const last = rows[rows.length - 1];
    const missing = toEnd ? g.viewCount - 1 - last.boundViewIndex! : 0;
    const extent = measureRow(last).bottom - measureRow(rows[0]).top;
    if (missing === 0 && extent <= height) break;
    probe.need = Math.min(probe.need, extent + missing * minHeight);
    detachNode(g, rows.shift()!);
    pending--;
  }
  return probe.keep + pending;
}

function settleOverscroll<T>(g: GridState<T>, floor: number, known: number, resting: boolean): number | undefined {
  const need = applyFinalLimit(g, floor, known, resting);
  if (g.activeRows.length > 0) {
    g.firstVisibleRowIndex = g.activeRows[0].boundViewIndex!;
  }
  return need;
}

interface SettledGeometry {
  first: RowNode | null;
  firstIndex: number;
  count: number;
  viewCount: number;
  height: number;
  firstHeight: number;
  extent: number;
  need: number;
  needExtent: number;
  needHeights: number[];
  deferred: boolean;
}
const settledGeometry = new WeakMap<Element, SettledGeometry>();

function isGeometrySettled<T>(g: GridState<T>): boolean {
  const settled = settledGeometry.get(g.rowsHostEl);
  const rows = g.activeRows;
  if (!settled || rows.length === 0 || settled.first !== rows[0]) return false;
  if (settled.firstIndex !== rows[0].boundViewIndex || settled.count !== rows.length || settled.viewCount !== g.viewCount) return false;
  const viewport = measureViewport(g);
  const first = measureRow(rows[0]);
  return (
    settled.height === viewport.bottom - viewport.top &&
    settled.firstHeight === first.bottom - first.top &&
    settled.extent === measureRow(rows[rows.length - 1]).bottom - first.top
  );
}

// Una medida tomada con hosts vacíos puede haber descartado una ventana que ahora cabe.
export function relaxLimitKnowledge<T>(g: GridState<T>): void {
  const settled = settledGeometry.get(g.rowsHostEl);
  if (!settled || !Number.isFinite(settled.need)) return;
  const bound = settled.needExtent + minRowExtent(g, settled.height);
  if (bound >= settled.need) return;
  settled.need = bound > settled.height ? bound : NaN;
}

function settledNeed<T>(g: GridState<T>): number {
  const settled = settledGeometry.get(g.rowsHostEl);
  const rows = g.activeRows;
  if (!settled || rows.length === 0 || settled.first !== rows[0]) return NaN;
  if (settled.firstIndex !== rows[0].boundViewIndex || settled.viewCount !== g.viewCount) return NaN;
  return settled.need;
}

const PAINT_ONLY = new Set(['opacity', 'visibility', 'filter', 'backdropFilter', 'boxShadow', 'textShadow', 'transform', 'translate', 'rotate', 'scale', 'clipPath', 'fill', 'stroke', 'outlineOffset', 'backgroundImage', 'backgroundPosition', 'backgroundPositionX', 'backgroundPositionY', 'backgroundSize']);

function isPaintOnly(property: string): boolean {
  return PAINT_ONLY.has(property) || property.endsWith('Color') || property === 'color';
}

function affectsGeometry(animation: Animation): boolean {
  if ('transitionProperty' in animation) {
    const property = (animation as CSSTransition).transitionProperty.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    return !isPaintOnly(property);
  }
  const effect = animation.effect as KeyframeEffect | null;
  if (!effect || typeof effect.getKeyframes !== 'function') return true;
  for (const frame of effect.getKeyframes()) {
    for (const key in frame) {
      if (key === 'offset' || key === 'computedOffset' || key === 'easing' || key === 'composite') continue;
      if (!isPaintOnly(key)) return true;
    }
  }
  return false;
}

interface AnimationRule {
  selectors: { text: string; specificity: number }[];
  names: string[] | null;
  important: boolean;
  layered: boolean;
  order: number;
}

interface AnimationRules {
  key: string;
  rules: AnimationRule[];
  important: boolean;
}
const animationRules = new WeakMap<Document, AnimationRules>();
const sheetIds = new WeakMap<CSSStyleSheet, number>();
let nextSheetId = 1;

function splitSelectorList(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === '\\') i++;
    else if (ch === '"' || ch === "'") {
      for (i++; i < list.length && list[i] !== ch; i++) if (list[i] === '\\') i++;
    } else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(list.slice(start).trim());
  return parts.filter((part) => part.length > 0);
}

const IDENT = /[A-Za-z0-9_-]/;
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);

function selectorSpecificity(selector: string): number {
  let a = 0;
  let b = 0;
  let c = 0;
  let nested = 0;
  let i = 0;
  const n = selector.length;
  const ident = (): string => {
    const start = i;
    while (i < n) {
      const ch = selector[i];
      if (ch === '\\') i += 2;
      else if (IDENT.test(ch) || ch.charCodeAt(0) > 127) i++;
      else break;
    }
    return selector.slice(start, i);
  };
  const group = (): string => {
    const start = i + 1;
    let depth = 0;
    for (; i < n; i++) {
      const ch = selector[i];
      if (ch === '\\') i++;
      else if (ch === '"' || ch === "'") {
        for (i++; i < n && selector[i] !== ch; i++) if (selector[i] === '\\') i++;
      } else if (ch === '(') depth++;
      else if (ch === ')' && --depth === 0) return selector.slice(start, i++);
    }
    return selector.slice(start);
  };
  const highest = (list: string): number => Math.max(0, ...splitSelectorList(list).map(selectorSpecificity));

  while (i < n) {
    const ch = selector[i];
    if (ch === '#') {
      i++;
      ident();
      a++;
    } else if (ch === '.') {
      i++;
      ident();
      b++;
    } else if (ch === '[') {
      for (i++; i < n && selector[i] !== ']'; i++) {
        const q = selector[i];
        if (q === '\\') i++;
        else if (q === '"' || q === "'") for (i++; i < n && selector[i] !== q; i++) if (selector[i] === '\\') i++;
      }
      i++;
      b++;
    } else if (ch === ':') {
      i++;
      if (selector[i] === ':') {
        i++;
        ident();
        if (selector[i] === '(') group();
        c++;
        continue;
      }
      const name = ident().toLowerCase();
      const args = selector[i] === '(' ? group() : null;
      if (name === 'where') continue;
      if (name === 'is' || name === 'not' || name === 'has' || name === 'matches' || name === '-webkit-any') {
        nested += highest(args ?? '');
      } else if ((name === 'nth-child' || name === 'nth-last-child') && args && /\sof\s/i.test(args)) {
        b++;
        nested += highest(args.slice(args.search(/\sof\s/i) + 4));
      } else if (LEGACY_PSEUDO_ELEMENTS.has(name)) {
        c++;
      } else {
        b++;
      }
    } else if (ch === '\\' || IDENT.test(ch) || ch.charCodeAt(0) > 127) {
      if (/[0-9]/.test(ch)) {
        i++;
        continue;
      }
      ident();
      c++;
    } else {
      i++;
    }
  }
  return Math.min(a, 999) * 1e6 + Math.min(b, 999) * 1e3 + Math.min(c, 999) + nested;
}

function declaredNames(value: string): string[] | null {
  const text = value.trim();
  if (text === '' || /var\(|env\(|attr\(/.test(text)) return null;
  if (text === 'inherit' || text === 'unset' || text === 'revert' || text === 'revert-layer') return null;
  if (text === 'initial') return [];
  return text
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name.length > 0 && name !== 'none');
}

function animationDeclaration(style: CSSStyleDeclaration): { names: string[] | null; important: boolean } | undefined {
  const longhand = style.getPropertyValue('animation-name');
  const shorthand = style.getPropertyValue('animation');
  if (!longhand && !shorthand) return undefined;
  const important = style.getPropertyPriority('animation-name') === 'important' || style.getPropertyPriority('animation') === 'important';
  return { names: longhand ? declaredNames(longhand) : null, important };
}

function readAnimationRules(doc: Document): AnimationRules {
  const view = doc.defaultView as (Window & { CSSLayerBlockRule?: typeof CSSLayerBlockRule }) | null;
  const sheets = [...Array.from(doc.styleSheets), ...(doc.adoptedStyleSheets ?? [])].filter((sheet) => {
    const media = sheet.media.mediaText;
    return !sheet.disabled && (!media || !view || view.matchMedia(media).matches);
  });
  let key = '';
  for (const sheet of sheets) {
    let id = sheetIds.get(sheet);
    if (id === undefined) sheetIds.set(sheet, (id = nextSheetId++));
    let length = -1;
    try {
      length = sheet.cssRules.length;
    } catch {
    }
    key += `${id}:${length};`;
  }
  const cached = animationRules.get(doc);
  if (cached && cached.key === key) return cached;

  const rules: AnimationRule[] = [];
  const walk = (list: CSSRuleList, parent: string | null, layered: boolean): void => {
    for (const rule of Array.from(list)) {
      if ('selectorText' in rule && 'style' in rule) {
        const styleRule = rule as CSSStyleRule;
        let selector = styleRule.selectorText;
        if (parent !== null) selector = selector.includes('&') ? selector.split('&').join(`:is(${parent})`) : `:is(${parent}) ${selector}`;
        const declaration = animationDeclaration(styleRule.style);
        if (declaration) {
          const selectors = splitSelectorList(selector).map((text) => ({ text, specificity: selectorSpecificity(text) }));
          rules.push({ selectors, names: declaration.names, important: declaration.important, layered, order: rules.length });
        }
        if (styleRule.cssRules && styleRule.cssRules.length > 0) walk(styleRule.cssRules, selector, layered);
      } else if ('media' in rule && 'cssRules' in rule) {
        const media = rule as CSSMediaRule;
        if (!view || view.matchMedia(media.media.mediaText).matches) walk(media.cssRules, parent, layered);
      } else if ('styleSheet' in rule) {
        try {
          const imported = rule as CSSImportRule;
          if (imported.styleSheet) walk(imported.styleSheet.cssRules, parent, layered || imported.layerName !== null);
        } catch {
        }
      } else if ('cssRules' in rule) {
        const isLayer = !!view?.CSSLayerBlockRule && rule instanceof view.CSSLayerBlockRule;
        walk((rule as CSSGroupingRule).cssRules, parent, layered || isLayer);
      }
    }
  };
  for (const sheet of sheets) {
    try {
      walk(sheet.cssRules, null, false);
    } catch {
    }
  }
  const result = { key, rules, important: rules.some((rule) => rule.important) };
  animationRules.set(doc, result);
  return result;
}

function matchesSelector(element: Element, selector: string): boolean {
  try {
    return element.matches(selector);
  } catch {
    return false;
  }
}

type AnimationSource = AnimationRule | { inline: true; names: string[] | null } | undefined;

// Aproximación local de la cascada. Límites con capas, ámbitos y hojas opacas en ../../../../engineering/BACKLOG.md.
function winningAnimation(element: Element, rules: AnimationRule[]): AnimationSource {
  let best: AnimationSource;
  let bestTier = -1;
  let bestSpecificity = -1;
  let bestOrder = -1;
  for (const rule of rules) {
    const tier = rule.important ? (rule.layered ? 4 : 3) : rule.layered ? 0 : 1;
    if (tier < bestTier) continue;
    for (const selector of rule.selectors) {
      if (tier === bestTier && (selector.specificity < bestSpecificity || (selector.specificity === bestSpecificity && rule.order < bestOrder))) continue;
      if (!matchesSelector(element, selector.text)) continue;
      best = rule;
      bestTier = tier;
      bestSpecificity = selector.specificity;
      bestOrder = rule.order;
    }
  }
  const style = (element as HTMLElement).style as CSSStyleDeclaration | undefined;
  const inline = style ? animationDeclaration(style) : undefined;
  if (inline && (inline.important ? 5 : 2) > bestTier) return { inline: true, names: inline.names };
  return best;
}

const inertDocuments = new WeakMap<Document, Document>();

// Evaluar selectores en una réplica evita reiniciar la animación o desconectar componentes vivos durante el sondeo.
function shiftedReplica<T>(g: GridState<T>, row: RowNode, target: Element): Element | null {
  let inert = inertDocuments.get(g.doc);
  if (!inert) {
    inert = g.doc.implementation.createHTMLDocument('');
    inertDocuments.set(g.doc, inert);
  }

  const ancestors: Element[] = [];
  for (let el: Element | null = g.rowsHostEl; el; el = el.parentElement) ancestors.unshift(el);
  let parent: Node = inert;
  while (inert.firstChild) inert.removeChild(inert.firstChild);
  for (const ancestor of ancestors) {
    parent = parent.appendChild(inert.importNode(ancestor, false));
  }

  const filler = inert.createElement('div');
  filler.className = 'kdg-row';
  parent.appendChild(filler);
  let rowCopy: Element | null = null;
  for (const child of Array.from(g.rowsHostEl.children)) {
    const copy = parent.appendChild(inert.importNode(child, child === row.el)) as Element;
    if (child === row.el) rowCopy = copy;
  }
  if (!rowCopy) return null;

  const path: number[] = [];
  for (let el: Element = target; el !== row.el; el = el.parentElement!) {
    const container = el.parentElement;
    if (!container) return null;
    path.unshift(Array.prototype.indexOf.call(container.children, el));
  }
  let replica: Element | undefined = rowCopy;
  for (const index of path) replica = replica?.children[index];
  return replica ?? null;
}

function survivesShift<T>(g: GridState<T>, row: RowNode, animation: CSSAnimation): boolean {
  const effect = animation.effect as KeyframeEffect | null;
  const target = effect?.target;
  if (!target || effect.pseudoElement || !row.el.contains(target)) return false;
  const name = animation.animationName;
  const { rules, important } = readAnimationRules(g.doc);

  const today = winningAnimation(target, rules);
  if (!today || (today.names !== null && !today.names.includes(name))) return false;
  if ('inline' in today && !important) return true;

  const replica = shiftedReplica(g, row, target);
  if (!replica) return false;
  const shifted = winningAnimation(replica, rules);
  if (!shifted) return false;
  if (shifted === today || ('inline' in shifted && 'inline' in today)) return true;
  return shifted.names !== null && shifted.names.includes(name);
}

// Un achique que desaparece al mover la fila no justifica adelantar la ventana.
function holdsShrink<T>(g: GridState<T>, row: RowNode): boolean {
  if (typeof row.el.getAnimations !== 'function') return false;
  for (const animation of row.el.getAnimations({ subtree: true })) {
    if (animation.playState !== 'running' && animation.playState !== 'paused') continue;
    if (!affectsGeometry(animation)) continue;
    if ('transitionProperty' in animation) return true;
    if ('animationName' in animation && !survivesShift(g, row, animation as CSSAnimation)) return true;
  }
  return false;
}

function stillDiscarded<T>(g: GridState<T>, height: number): boolean {
  const need = settledNeed(g);
  if (!Number.isFinite(need)) return false;
  const settled = settledGeometry.get(g.rowsHostEl)!;
  const rows = g.activeRows;
  const then = settled.needHeights;
  if (then.length < 1 || rows.length < then.length) return false;
  settled.deferred = false;
  const extent = settled.needExtent;
  if (extent <= 0) return need > height;
  let shrunk = 0;
  let everyRow = true;
  for (let i = 0; i < then.length; i++) {
    const rect = measureRow(rows[i]);
    const delta = then[i] - (rect.bottom - rect.top);
    shrunk += delta;
    if (delta <= 0) everyRow = false;
  }
  const discards = (delta: number): boolean => (everyRow ? Math.min(need - delta, need * (1 - delta / extent)) : need - delta) > height;
  if (shrunk <= 0) return need > height;
  if (discards(shrunk)) return true;

  let steady = 0;
  let held = false;
  for (let i = 0; i < then.length; i++) {
    const rect = measureRow(rows[i]);
    const delta = then[i] - (rect.bottom - rect.top);
    if (delta === 0) continue;
    if (holdsShrink(g, rows[i])) held = true;
    else steady += delta;
  }
  if (!held) return false;
  if (!discards(Math.max(0, steady))) return false;
  settled.deferred = true;
  return true;
}

export function isLimitDeferred<T>(g: GridState<T>): boolean {
  return settledGeometry.get(g.rowsHostEl)?.deferred === true;
}

function updateDerivedState<T>(g: GridState<T>, need: number | undefined): void {
  const viewport = measureViewport(g);
  const rows = g.activeRows;
  let settled = settledGeometry.get(g.rowsHostEl);
  if (!settled) {
    settled = { first: null, firstIndex: -1, count: 0, viewCount: 0, height: 0, firstHeight: 0, extent: 0, need: NaN, needExtent: 0, needHeights: [], deferred: false };
    settledGeometry.set(g.rowsHostEl, settled);
  }
  const capture = need !== undefined;
  if (capture) {
    settled.needHeights.length = 0;
    settled.deferred = false;
  }

  let completelyVisible = 0;
  let first: VerticalEdges | null = null;
  let last: VerticalEdges | null = null;
  for (const row of rows) {
    last = measureRow(row);
    first ??= last;
    if (fitsInViewport(last, viewport)) completelyVisible++;
    if (capture) settled.needHeights.push(last.bottom - last.top);
  }
  // Usar la misma medición fraccionaria que la ventana, incluso con escala.
  // El relleno queda fuera del host de filas y de las búsquedas de posición.
  const height = viewport.bottom - viewport.top;
  const top = last && height > 0 ? Math.min(1, (last.bottom - viewport.top) / height) : 1;
  const offset = top * 100 + '%';
  if (g.emptyAreaEl.style.top !== offset) g.emptyAreaEl.style.top = offset;
  g.emptyAreaEl.toggleAttribute('data-kdg-odd', (g.viewCount & 1) === 1);
  g.completelyVisibleRowCount = completelyVisible;
  g.atFinalLimit = last !== null && rows[rows.length - 1].boundViewIndex === g.viewCount - 1 && fitsInViewport(last, viewport);

  settled.first = rows.length > 0 ? rows[0] : null;
  settled.firstIndex = rows.length > 0 ? rows[0].boundViewIndex! : -1;
  settled.count = rows.length;
  settled.viewCount = g.viewCount;
  settled.height = viewport.bottom - viewport.top;
  settled.firstHeight = first ? first.bottom - first.top : 0;
  settled.extent = first && last ? last.bottom - first.top : 0;
  if (need !== undefined) {
    settled.need = need;
    settled.needExtent = settled.extent;
  }

  const fits = g.atFinalLimit && rows[0].boundViewIndex === 0;
  if (g.pendingEpochCapture) {
    g.scrollbarPageCapacity = Math.max(1, completelyVisible);
    g.pendingEpochCapture = false;
  } else if (g.viewFits && !fits) {
    g.scrollbarPageCapacity = Math.max(1, completelyVisible);
  }
  g.viewFits = fits;
}

export function reconcileViewport<T>(g: GridState<T>, overscrollFloor = 0, trim = true, known = NaN): void {
  g.reconcileCount++;
  guarded(g, () => {
    if (g.viewCount === 0 || g.mountedColumns.length === 0) {
      while (g.activeRows.length > 0) {
        detachNode(g, g.activeRows.pop()!);
      }
      g.emptyAreaEl.style.top = '0px';
      g.emptyAreaEl.removeAttribute('data-kdg-odd');
      g.completelyVisibleRowCount = 0;
      g.atFinalLimit = false;
      g.viewFits = false;
      return;
    }

    if (g.activeRows.length === 0) {
      resetActiveRowsTo(g, g.firstVisibleRowIndex);
    } else if (g.activeRows[0].boundViewIndex !== g.firstVisibleRowIndex) {
      resetActiveRowsTo(g, g.firstVisibleRowIndex);
    }

    growToFillViewport(g);
    const need = settleOverscroll(g, overscrollFloor, known, false);
    if (trim) trimExcessRows(g);
    updateDerivedState(g, need);
    refreshRowVisualState(g);
  });
}

export function ensureViewportFilled<T>(g: GridState<T>): void {
  if (g.viewCount === 0 || g.activeRows.length === 0) {
    reconcileViewport(g);
    return;
  }

  guarded(g, () => {
    growToFillViewport(g);
    updateDerivedState(g, settleOverscroll(g, 0, NaN, true));
    refreshRowVisualState(g);
  });
}

export function beginNewGeometryEpoch<T>(g: GridState<T>): void {
  g.pendingEpochCapture = true;
}

export function setFirstVisibleRow<T>(g: GridState<T>, target: number): void {
  navigateTo(g, target, true);
}

function navigateTo<T>(g: GridState<T>, target: number, trim: boolean): void {
  if (g.viewCount === 0) {
    g.firstVisibleRowIndex = 0;
    reconcileViewport(g);
    g.onAfterNavigate?.();
    return;
  }

  const clamped = clamp(Math.trunc(target), 0, g.viewCount - 1);
  if (clamped === g.firstVisibleRowIndex) return;

  if (g.mountedColumns.length === 0) {
    g.firstVisibleRowIndex = clamped;
    return;
  }

  guarded(g, () => {
    const rows = g.activeRows;
    const first = g.firstVisibleRowIndex;
    let floor = 0;
    let known = NaN;

    if (rows.length === 0 || rows[0].boundViewIndex !== first) {
      resetActiveRowsTo(g, clamped);
    } else if (clamped < first) {
      const prior = settledNeed(g);
      if (Number.isFinite(prior) && isGeometrySettled(g)) known = prior;
      if (first - clamped >= maxRowsInViewport(g)) resetActiveRowsTo(g, clamped);
      else mountWindowStartingAt(g, clamped);
    } else {
      const lastIndex = rows[rows.length - 1].boundViewIndex!;
      if (mayReachEnd(g, lastIndex)) {
        const stale = !isGeometrySettled(g);
        let prior = NaN;
        if (stale) {
          growToFillViewport(g);
          prior = applyFinalLimit(g, 0, NaN, true) ?? settledNeed(g);
        } else {
          prior = settledNeed(g);
        }
        if (rows[0].boundViewIndex! < first) {
          floor = rows[0].boundViewIndex!;
          known = prior;
        } else {
          const advance = advanceInEndZone(g, clamped);
          if (advance.floor < 0) {
            if (!stale) return;
            floor = g.activeRows[0].boundViewIndex!;
            known = prior;
          } else {
            floor = advance.floor;
            known = Math.min(prior, advance.need);
          }
        }
      } else if (clamped > lastIndex) {
        resetActiveRowsTo(g, clamped);
      } else {
        advanceWithinWindow(g, clamped - first);
      }
    }

    g.firstVisibleRowIndex = g.activeRows[0].boundViewIndex!;
    reconcileViewport(g, floor, trim, known);
    g.onAfterNavigate?.();
  });
}

export function scrollRows<T>(g: GridState<T>, delta: number): void {
  setFirstVisibleRow(g, g.firstVisibleRowIndex + delta);
}

function isShown(subject: VerticalEdges, viewport: VerticalEdges): boolean {
  return subject.bottom - subject.top <= viewport.bottom - viewport.top ? fitsInViewport(subject, viewport) : intersectsViewport(subject, viewport);
}

export function isControlShown<T>(g: GridState<T>, control: Element): boolean {
  return isShown(control.getBoundingClientRect(), measureViewport(g));
}

function leadingRowsToDrop<T>(g: GridState<T>, position: number, subject: VerticalEdges, viewport: VerticalEdges): number {
  const rows = g.activeRows;
  const height = viewport.bottom - viewport.top;

  if (fitsInViewport(subject, viewport)) return 0;
  const oversize = subject.bottom - subject.top > height;
  if (oversize && intersectsViewport(subject, viewport)) return 0;

  for (let i = 1; i < position; i++) {
    const top = measureRow(rows[i]).top;
    if (oversize ? subject.top - top < height : subject.bottom - top <= height) return i;
  }
  return position;
}

function dropLeadingRows<T>(g: GridState<T>, target: number, measure: () => VerticalEdges, viewport: VerticalEdges): number {
  const rows = g.activeRows;
  const height = viewport.bottom - viewport.top;
  const minHeight = minRowExtent(g, height);
  let need = Number.POSITIVE_INFINITY;

  for (;;) {
    const position = target - rows[0].boundViewIndex!;
    if (position <= 0) break;
    const subject = measure();
    if (fitsInViewport(subject, viewport)) break;
    const oversize = subject.bottom - subject.top > height;
    if (oversize && intersectsViewport(subject, viewport)) break;

    const edge = oversize ? subject.top : subject.bottom;
    need = oversize ? NaN : Math.min(need, edge - measureRow(rows[0]).top);
    let drop = 1;
    while (drop < position) {
      const deep = drop + TRACKED_POSITIONS;
      const bound = Math.min(position - drop, TRACKED_POSITIONS) * minHeight + (deep < position ? edge - measureRow(rows[deep]).top : 0);
      if (oversize ? bound < height : bound <= height) break;
      need = Math.min(need, bound);
      drop++;
    }
    for (const node of rows.splice(0, drop)) detachNode(g, node);
  }
  return need;
}

function mountWindowEndingAt<T>(g: GridState<T>, target: number, viewport: VerticalEdges): boolean {
  const previous = g.activeRows;
  const lastIndex = previous[previous.length - 1].boundViewIndex!;
  const height = viewport.bottom - viewport.top;
  const minHeight = minRowExtent(g, height);

  const anchor = acquireNode(g);
  bindToViewIndex(g, anchor, target);
  g.rowsHostEl.insertBefore(anchor.el, previous[0].el);
  const block = [anchor];
  g.activeRows = block;
  const probe = probeLeadingRows(g, false, height, minHeight, lastIndex + 1, previous[0].boundViewIndex! + 1);

  if (probe.reached) {
    remountAfter(g, previous, block);
    g.activeRows = previous;
    return false;
  }

  for (const node of previous) detachNode(g, node);
  settleLeadingProbe(g, probe, false, height, minHeight);
  g.firstVisibleRowIndex = block[0].boundViewIndex!;
  reconcileViewport(g, block[0].boundViewIndex!, false, probe.need);
  g.onAfterNavigate?.();
  return true;
}

// Cada fila retirada puede cambiar el alto de las restantes. Decidir con la geometría efectiva.
export function revealRowBelow<T>(g: GridState<T>, target: number, control?: Element): void {
  guarded(g, () => {
    let appended = false;
    const origin = g.firstVisibleRowIndex;

    for (;;) {
      const rows = g.activeRows;
      if (rows.length === 0) return;
      const first = rows[0].boundViewIndex!;
      if (target <= first) break;

      const viewport = measureViewport(g);
      const last = rows[rows.length - 1];

      if (target > last.boundViewIndex!) {
        const lastBottom = measureRow(last).bottom;
        const leading = measureRow(rows[0]);
        if (target === last.boundViewIndex! + 1 && lastBottom >= viewport.bottom && lastBottom - (leading.bottom - leading.top) < viewport.bottom) {
          navigateTo(g, first + 1, false);
          if (g.firstVisibleRowIndex <= first) break;
          continue;
        }
        const height = viewport.bottom - viewport.top;
        if (!appendToward(g, target, height, minRowExtent(g, height)) && mountWindowEndingAt(g, target, viewport)) continue;
        appended = true;
      }

      const measure = (): VerticalEdges => {
        prepareMeasure();
        return (control ?? g.activeRows[target - g.activeRows[0].boundViewIndex!].el).getBoundingClientRect();
      };
      const drop = leadingRowsToDrop(g, target - first, measure(), viewport);
      if (drop === 0) break;

      if (drop === 1 && !appended) {
        navigateTo(g, first + 1, false);
      } else {
        const rowsNow = g.activeRows;
        const need = dropLeadingRows(g, target, measure, viewport);
        g.firstVisibleRowIndex = rowsNow[0].boundViewIndex!;
        reconcileViewport(g, rowsNow[0].boundViewIndex!, false, need);
        g.onAfterNavigate?.();
        appended = false;
      }
      if (g.firstVisibleRowIndex <= first) break;
    }

    if (appended) {
      ensureViewportFilled(g);
      g.onAfterNavigate?.();
    }

    if (g.firstVisibleRowIndex !== origin && trimExcessRows(g)) {
      reconcileViewport(g, g.activeRows[0].boundViewIndex!, true, settledNeed(g));
      g.onAfterNavigate?.();
    }
  });
}
