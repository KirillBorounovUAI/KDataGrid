// Contrato en ../../../../engineering/specs/07-selection.md

import { IntervalSet, complementRanges, rangeArraysEqual } from './intervalSet';
import type { IndexRange } from './intervalSet';

export interface SelectionModel {
  allSelected: boolean;
  set: IntervalSet;
}

export function createSelectionModel(): SelectionModel {
  return { allSelected: false, set: new IntervalSet() };
}

export function isRowSelected(selection: SelectionModel, sourceIndex: number): boolean {
  const inSet = selection.set.has(sourceIndex);
  return selection.allSelected ? !inSet : inSet;
}

export function clearSelection(selection: SelectionModel): void {
  selection.allSelected = false;
  selection.set.clear();
}

export function selectAll(selection: SelectionModel, multiSelect: boolean): void {
  if (!multiSelect) return;
  selection.allSelected = true;
  selection.set.clear();
}

export function selectOnly(selection: SelectionModel, sourceIndex: number): void {
  selection.allSelected = false;
  selection.set.clear();
  selection.set.addRange(sourceIndex, sourceIndex);
}

export function toggleRow(selection: SelectionModel, sourceIndex: number, multiSelect: boolean): void {
  if (!multiSelect) {
    if (isRowSelected(selection, sourceIndex)) clearSelection(selection);
    else selectOnly(selection, sourceIndex);
    return;
  }
  selection.set.toggle(sourceIndex);
}

export function selectRange(selection: SelectionModel, a: number, b: number): void {
  selection.allSelected = false;
  selection.set.clear();
  selection.set.addRange(Math.min(a, b), Math.max(a, b));
}

export function addRangeToSelection(selection: SelectionModel, a: number, b: number): void {
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  if (selection.allSelected) {
    selection.set.removeRange(start, end);
  } else {
    selection.set.addRange(start, end);
  }
}

export function selectRow(selection: SelectionModel, sourceIndex: number): void {
  addRangeToSelection(selection, sourceIndex, sourceIndex);
}

export function deselectRow(selection: SelectionModel, sourceIndex: number): void {
  if (selection.allSelected) {
    selection.set.addRange(sourceIndex, sourceIndex);
  } else {
    selection.set.removeRange(sourceIndex, sourceIndex);
  }
}

export function addRangesToSelection(selection: SelectionModel, ranges: readonly IndexRange[]): void {
  if (selection.allSelected) selection.set.subtractRanges(ranges);
  else selection.set.unionRanges(ranges);
}

export function removeRangesFromSelection(selection: SelectionModel, ranges: readonly IndexRange[]): void {
  if (selection.allSelected) selection.set.unionRanges(ranges);
  else selection.set.subtractRanges(ranges);
}

export function replaceSelectionWithRanges(selection: SelectionModel, ranges: readonly IndexRange[]): void {
  selection.allSelected = false;
  selection.set = IntervalSet.fromRanges(ranges);
}

export function selectedCount(selection: SelectionModel, viewCount: number): number {
  const inSet = selection.set.count();
  return selection.allSelected ? Math.max(0, viewCount - inSet) : inSet;
}

export function explicitSelectedRanges(selection: SelectionModel, viewCount: number): readonly IndexRange[] {
  return selection.allSelected ? complementRanges(selection.set.getRanges(), viewCount) : selection.set.getRanges();
}

export function selectionMatchesRanges(selection: SelectionModel, viewCount: number, ranges: readonly IndexRange[]): boolean {
  return rangeArraysEqual(explicitSelectedRanges(selection, viewCount), ranges);
}

export function computeAggregateState(selection: SelectionModel, viewCount: number): 'none' | 'partial' | 'all' {
  if (viewCount === 0) return 'none';
  const count = selectedCount(selection, viewCount);
  if (count <= 0) return 'none';
  if (count >= viewCount) return 'all';
  return 'partial';
}
