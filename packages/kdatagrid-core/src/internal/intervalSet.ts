// Contrato en ../../../../engineering/specs/07-selection.md

export type IndexRange = readonly [number, number];

const EMPTY_RANGES: readonly IndexRange[] = Object.freeze([]) as readonly IndexRange[];

// Mantener intervalos ordenados y fusionados para que el coste dependa de la fragmentación.
export class IntervalSet {
  private ranges: readonly IndexRange[] = EMPTY_RANGES;
  private countCache: number | null = 0;

  static fromRanges(ranges: readonly IndexRange[]): IntervalSet {
    const set = new IntervalSet();
    set.replaceRanges(ranges);
    return set;
  }

  getRanges(): readonly IndexRange[] {
    return this.ranges;
  }

  isEmpty(): boolean {
    return this.ranges.length === 0;
  }

  clear(): void {
    this.replaceRanges(EMPTY_RANGES);
  }

  has(value: number): boolean {
    return rangeArrayHas(this.ranges, value);
  }

  count(): number {
    if (this.countCache === null) this.countCache = rangeArrayCount(this.ranges);
    return this.countCache;
  }

  addRange(rawStart: number, rawEnd: number): void {
    const start = Math.min(rawStart, rawEnd);
    const end = Math.max(rawStart, rawEnd);
    const merged: IndexRange[] = [];
    let inserted = false;
    let newStart = start;
    let newEnd = end;

    for (const range of this.ranges) {
      const [s, e] = range;
      if (e < newStart - 1) {
        merged.push(range);
      } else if (s > newEnd + 1) {
        if (!inserted) {
          merged.push([newStart, newEnd]);
          inserted = true;
        }
        merged.push(range);
      } else {
        newStart = Math.min(newStart, s);
        newEnd = Math.max(newEnd, e);
      }
    }
    if (!inserted) merged.push([newStart, newEnd]);
    this.replaceRanges(merged);
  }

  removeRange(rawStart: number, rawEnd: number): void {
    const start = Math.min(rawStart, rawEnd);
    const end = Math.max(rawStart, rawEnd);
    const result: IndexRange[] = [];
    for (const range of this.ranges) {
      const [s, e] = range;
      if (e < start || s > end) {
        result.push(range);
        continue;
      }
      if (s < start) result.push([s, start - 1]);
      if (e > end) result.push([end + 1, e]);
    }
    this.replaceRanges(result);
  }

  toggle(value: number): void {
    if (this.has(value)) this.removeRange(value, value);
    else this.addRange(value, value);
  }

  unionRanges(other: readonly IndexRange[]): void {
    if (other.length === 0) return;
    if (this.ranges.length === 0) {
      this.replaceRanges(other);
      return;
    }
    const a = this.ranges;
    const result: IndexRange[] = [];
    let i = 0;
    let j = 0;
    let curStart = 0;
    let curEnd = 0;
    let open = false;

    while (i < a.length || j < other.length) {
      const next = j >= other.length || (i < a.length && a[i][0] <= other[j][0]) ? a[i++] : other[j++];
      if (!open) {
        curStart = next[0];
        curEnd = next[1];
        open = true;
      } else if (next[0] <= curEnd + 1) {
        if (next[1] > curEnd) curEnd = next[1];
      } else {
        result.push([curStart, curEnd]);
        curStart = next[0];
        curEnd = next[1];
      }
    }
    if (open) result.push([curStart, curEnd]);
    this.replaceRanges(result);
  }

  subtractRanges(other: readonly IndexRange[]): void {
    if (other.length === 0 || this.ranges.length === 0) return;
    const result: IndexRange[] = [];
    let j = 0;

    for (const range of this.ranges) {
      let start = range[0];
      const end = range[1];
      while (j < other.length && other[j][1] < start) j++;
      let k = j;
      let consumed = false;
      while (k < other.length && other[k][0] <= end) {
        if (other[k][0] > start) result.push([start, other[k][0] - 1]);
        start = other[k][1] + 1;
        if (start > end) {
          consumed = true;
          break;
        }
        k++;
      }
      if (!consumed) result.push(start === range[0] ? range : [start, end]);
    }
    this.replaceRanges(result);
  }

  private replaceRanges(ranges: readonly IndexRange[]): void {
    this.ranges = ranges.length === 0 ? EMPTY_RANGES : ranges;
    this.countCache = ranges.length === 0 ? 0 : null;
  }
}

export function rangeArrayHas(ranges: readonly IndexRange[], value: number): boolean {
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const range = ranges[mid];
    if (value < range[0]) hi = mid - 1;
    else if (value > range[1]) lo = mid + 1;
    else return true;
  }
  return false;
}

export function rangeArrayCount(ranges: readonly IndexRange[]): number {
  let total = 0;
  for (const [start, end] of ranges) total += end - start + 1;
  return total;
}

export function rangeArraysEqual(a: readonly IndexRange[], b: readonly IndexRange[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) return false;
  }
  return true;
}

export function complementRanges(ranges: readonly IndexRange[], domainCount: number): IndexRange[] {
  const result: IndexRange[] = [];
  let next = 0;
  for (const [start, end] of ranges) {
    if (start >= domainCount) break;
    if (start > next) result.push([next, start - 1]);
    next = end + 1;
  }
  if (next < domainCount) result.push([next, domainCount - 1]);
  return result;
}

export function rangesFromIndices(indices: number[]): IndexRange[] {
  if (indices.length === 0) return [];
  indices.sort((a, b) => a - b);
  const result: IndexRange[] = [];
  let start = indices[0];
  let end = start;
  for (let i = 1; i < indices.length; i++) {
    const value = indices[i];
    if (value <= end + 1) {
      if (value > end) end = value;
    } else {
      result.push([start, end]);
      start = value;
      end = value;
    }
  }
  result.push([start, end]);
  return result;
}
