// Contrato en ../../../../engineering/specs/09-interactions.md

import type { WheelAccelerationOptions } from '../types';
import type { GridState } from './state';
import { navigateByRows } from './deferredNavigation';
import { runTransaction } from './transaction';

export interface WheelRuntimeOptions {
  rowsPerStep: number;
  pixelThreshold: number;
  fastMultiplier: number;
  fastThreshold: number;
  maxRowsPerEvent: number;
}

export function resolveWheelOptions(wheelRows: number | undefined, acceleration: WheelAccelerationOptions | undefined): WheelRuntimeOptions {
  return {
    rowsPerStep: wheelRows ?? 1,
    pixelThreshold: acceleration?.pixelThreshold ?? 100,
    fastMultiplier: acceleration?.fastMultiplier ?? 1,
    fastThreshold: acceleration?.fastThreshold ?? 300,
    maxRowsPerEvent: acceleration?.maxRowsPerEvent ?? 50,
  };
}

function clampAbs(value: number, maxAbs: number): number {
  if (value > maxAbs) return maxAbs;
  if (value < -maxAbs) return -maxAbs;
  return value;
}

export function attachWheelBehavior<T>(g: GridState<T>): () => void {
  const onWheel = (event: WheelEvent): void => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      g.scrollViewportEl.scrollLeft += event.deltaX;
      return;
    }

    event.preventDefault();
    if (g.visibleOrderedColumns.length === 0) return;
    const opts = g.wheelOptions;
    let steps: number;

    if (event.deltaMode !== 0) {
      steps = Math.sign(event.deltaY) * Math.max(1, Math.round(Math.abs(event.deltaY)));
    } else {
      g.wheelAccumulator += event.deltaY;
      if (Math.abs(g.wheelAccumulator) < opts.pixelThreshold) return;
      const rawSteps = Math.trunc(Math.abs(g.wheelAccumulator) / opts.pixelThreshold);
      g.wheelAccumulator -= Math.sign(g.wheelAccumulator) * rawSteps * opts.pixelThreshold;
      steps = Math.sign(event.deltaY) * rawSteps;
    }

    let rowDelta = steps * opts.rowsPerStep;
    if (Math.abs(event.deltaY) >= opts.fastThreshold) rowDelta *= opts.fastMultiplier;
    rowDelta = clampAbs(Math.round(rowDelta), opts.maxRowsPerEvent);
    if (rowDelta !== 0) runTransaction(g, 'wheel', () => navigateByRows(g, rowDelta));
  };

  g.rootEl.addEventListener('wheel', onWheel, { passive: false });
  return () => g.rootEl.removeEventListener('wheel', onWheel);
}
