// Contrato en ../../../../engineering/specs/03-columns.md

import type { GridState } from './state';

export function canMoveColumn<T>(g: GridState<T>, columnIndex: number, target: number): boolean {
  const column = g.columns[columnIndex];
  if (!column || column.displayIndex === target) return false;
  const destination = g.columns.find(c => c.displayIndex === target);
  if (!destination || destination.frozen !== column.frozen) return false;
  if (!column.frozen) return true;
  const start = Math.min(column.displayIndex, target);
  const end = Math.max(column.displayIndex, target);
  return !g.columns.some(c => !c.reorderable && c.displayIndex >= start && c.displayIndex <= end);
}

export function reorderColumn<T>(g: GridState<T>, columnIndex: number, target: number): void {
  const column = g.columns[columnIndex];
  const oldDisplayIndex = column.displayIndex;

  for (const c of g.columns) {
    if (c === column) continue;
    if (oldDisplayIndex < target) {
      if (c.displayIndex > oldDisplayIndex && c.displayIndex <= target) c.displayIndex -= 1;
    } else if (c.displayIndex >= target && c.displayIndex < oldDisplayIndex) {
      c.displayIndex += 1;
    }
  }
  column.displayIndex = target;
}
