// Contrato en ../../../../engineering/specs/07-selection.md

import type { SelectionSnapshot } from '../types';
import type { GridState } from './state';
import type { IndexRange } from './intervalSet';
import { complementRanges, rangeArrayHas, rangeArraysEqual } from './intervalSet';
import { selectedCount } from './selection';

export class GridSelectionSnapshot implements SelectionSnapshot {
  constructor(
    readonly allSelected: boolean,
    readonly ranges: readonly IndexRange[],
    readonly domainCount: number,
    readonly count: number,
    readonly token: object,
  ) {
    Object.freeze(this);
  }

  isSelected(sourceIndex: number): boolean {
    if (!Number.isInteger(sourceIndex) || sourceIndex < 0) return false;
    const inRanges = rangeArrayHas(this.ranges, sourceIndex);
    if (!this.allSelected) return inRanges;
    return sourceIndex < this.domainCount && !inRanges;
  }

  *sourceIndices(): IterableIterator<number> {
    const ranges = this.explicitRanges();
    for (const [start, end] of ranges) {
      for (let i = start; i <= end; i++) yield i;
    }
  }

  explicitRanges(): readonly IndexRange[] {
    return this.allSelected ? complementRanges(this.ranges, this.domainCount) : this.ranges;
  }
}

export function captureSelectionSnapshot<T>(g: GridState<T>): GridSelectionSnapshot {
  return new GridSelectionSnapshot(
    g.selection.allSelected,
    g.selection.set.getRanges(),
    g.viewCount,
    selectedCount(g.selection, g.viewCount),
    g.datasetToken,
  );
}

// Un conjunto y su complemento con la marca invertida pueden representar la misma selección.
export function selectionSnapshotsEqual(a: GridSelectionSnapshot, b: GridSelectionSnapshot): boolean {
  if (a.count !== b.count) return false;
  if (a.count === 0) return true;
  if (a.token !== b.token) return false;
  if (a.allSelected === b.allSelected) {
    return a.domainCount === b.domainCount || !a.allSelected ? rangeArraysEqual(a.ranges, b.ranges) : false;
  }
  return rangeArraysEqual(a.explicitRanges(), b.explicitRanges());
}
