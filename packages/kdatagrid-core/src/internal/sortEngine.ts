// Contrato en ../../../../engineering/specs/02-data-and-sorting.md

import type { SortDescriptor } from '../types';
import type { GridState } from './state';
import { selectRange, addRangeToSelection, addRangesToSelection, replaceSelectionWithRanges } from './selection';
import { rangesFromIndices } from './intervalSet';

export function sourceIndexAt<T>(g: GridState<T>, viewIndex: number): number {
  return g.viewOrder ? g.viewOrder[viewIndex] : viewIndex;
}

// Construir la inversa al primer uso para no pagarla en recorridos que sólo van de vista a origen.
export function viewIndexOfSource<T>(g: GridState<T>, sourceIndex: number): number {
  if (!g.viewOrder) return sourceIndex >= 0 && sourceIndex < g.viewCount ? sourceIndex : -1;
  let inverse = g.viewIndexBySource;
  if (!inverse) {
    inverse = new Int32Array(g.dataset.rowCount).fill(-1);
    const order = g.viewOrder;
    for (let viewIndex = 0; viewIndex < order.length; viewIndex++) inverse[order[viewIndex]] = viewIndex;
    g.viewIndexBySource = inverse;
  }
  return sourceIndex >= 0 && sourceIndex < inverse.length ? inverse[sourceIndex] : -1;
}

function defaultCompareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function buildComparator<T>(g: GridState<T>, descriptors: readonly SortDescriptor[]): (sourceA: number, sourceB: number) => number {
  const resolved = descriptors
    .map((d) => ({ descriptor: d, column: g.columns[d.columnIndex] }))
    .filter((r) => r.column !== undefined);

  return (sourceA, sourceB) => {
    const rowA = g.dataset.getRow(sourceA);
    const rowB = g.dataset.getRow(sourceB);
    for (const { descriptor, column } of resolved) {
      let result: number;
      if (column.comparator) {
        result = column.comparator(rowA, rowB, descriptor.direction);
      } else {
        const dirMul = descriptor.direction === 'desc' ? -1 : 1;
        result = dirMul * defaultCompareValues(column.sortValueAccessor(rowA), column.sortValueAccessor(rowB));
      }
      if (result !== 0) return result;
    }
    return sourceA - sourceB;
  };
}

// Publicar el modelo sólo después de ordenar. Un comparador del consumidor puede lanzar.
export function applySortDescriptors<T>(g: GridState<T>, descriptors: readonly SortDescriptor[]): void {
  let order: number[] | null = null;
  if (descriptors.length > 0) {
    order = new Array<number>(g.dataset.rowCount);
    for (let i = 0; i < order.length; i++) order[i] = i;
    order.sort(buildComparator(g, descriptors));
  }
  g.sortDescriptors = descriptors;
  g.viewOrder = order;
  g.viewIndexBySource = null;
}

function sourceRangesOfViewRange(viewOrder: number[], lo: number, hi: number) {
  const indices = new Array<number>(hi - lo + 1);
  for (let v = lo; v <= hi; v++) indices[v - lo] = viewOrder[v];
  return rangesFromIndices(indices);
}

export function selectViewRangeReplace<T>(g: GridState<T>, fromView: number, toView: number): void {
  const lo = Math.min(fromView, toView);
  const hi = Math.max(fromView, toView);
  if (!g.viewOrder) {
    selectRange(g.selection, lo, hi);
    return;
  }
  replaceSelectionWithRanges(g.selection, sourceRangesOfViewRange(g.viewOrder, lo, hi));
}

export function toggleColumnSortSingle<T>(g: GridState<T>, columnIndex: number): readonly SortDescriptor[] {
  const column = g.columns[columnIndex];
  if (!column || !column.sortable) return g.sortDescriptors;

  const isSoleCriterion = g.sortDescriptors.length === 1 && g.sortDescriptors[0].columnIndex === columnIndex;
  if (isSoleCriterion) {
    const current = g.sortDescriptors[0];
    if (current.direction === 'asc') return [{ columnIndex, direction: 'desc' }];
    return [];
  }
  return [{ columnIndex, direction: 'asc' }];
}

export function toggleColumnSortMulti<T>(g: GridState<T>, columnIndex: number): readonly SortDescriptor[] {
  const column = g.columns[columnIndex];
  if (!column || !column.sortable) return g.sortDescriptors;

  const index = g.sortDescriptors.findIndex((d) => d.columnIndex === columnIndex);
  if (index === -1) {
    return [...g.sortDescriptors, { columnIndex, direction: 'asc' }];
  }
  const existing = g.sortDescriptors[index];
  if (existing.direction === 'asc') {
    const next = g.sortDescriptors.slice();
    next[index] = { columnIndex, direction: 'desc' };
    return next;
  }
  return g.sortDescriptors.filter((d) => d.columnIndex !== columnIndex);
}

export function toggleColumnSort<T>(g: GridState<T>, columnIndex: number, additive: boolean): readonly SortDescriptor[] {
  return additive ? toggleColumnSortMulti(g, columnIndex) : toggleColumnSortSingle(g, columnIndex);
}

export function selectViewRangeAdditive<T>(g: GridState<T>, fromView: number, toView: number): void {
  const lo = Math.min(fromView, toView);
  const hi = Math.max(fromView, toView);
  if (!g.viewOrder) {
    addRangeToSelection(g.selection, lo, hi);
    return;
  }
  addRangesToSelection(g.selection, sourceRangesOfViewRange(g.viewOrder, lo, hi));
}
