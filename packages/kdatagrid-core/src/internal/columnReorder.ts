// Contrato en ../../../../engineering/specs/03-columns.md

import type { GridState } from './state';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function reorderColumn<T>(g: GridState<T>, columnIndex: number, targetDisplayIndex: number): boolean {
  const column = g.columns[columnIndex];
  if (!column) return false;

  const clampedTarget = clamp(targetDisplayIndex, 0, g.columns.length - 1);
  const oldDisplayIndex = column.displayIndex;
  if (clampedTarget === oldDisplayIndex) return false;

  for (const c of g.columns) {
    if (c === column) continue;
    if (oldDisplayIndex < clampedTarget) {
      if (c.displayIndex > oldDisplayIndex && c.displayIndex <= clampedTarget) c.displayIndex -= 1;
    } else if (c.displayIndex >= clampedTarget && c.displayIndex < oldDisplayIndex) {
      c.displayIndex += 1;
    }
  }
  column.displayIndex = clampedTarget;
  return true;
}
