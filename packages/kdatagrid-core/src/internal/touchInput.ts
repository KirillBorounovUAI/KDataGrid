// Contrato en ../../../../engineering/specs/09-interactions.md

import type { TouchOptions } from '../types';
import type { GridState } from './state';
import { navigateByRows } from './deferredNavigation';
import { runTransaction } from './transaction';

export interface TouchRuntimeOptions {
  pixelThreshold: number;
  rowsPerStep: number;
  activationThreshold: number;
}

export function resolveTouchOptions(options: TouchOptions | undefined): TouchRuntimeOptions {
  return {
    pixelThreshold: options?.pixelThreshold ?? 40,
    rowsPerStep: options?.rowsPerStep ?? 1,
    activationThreshold: options?.activationThreshold ?? 8,
  };
}

type Axis = 'vertical' | 'horizontal' | null;

export function attachTouchBehavior<T>(g: GridState<T>): () => void {
  let active = false;
  let activated = false;
  let axis: Axis = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let verticalAccumulator = 0;

  const onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    active = true;
    activated = false;
    axis = null;
    verticalAccumulator = 0;
    startX = lastX = touch.clientX;
    startY = lastY = touch.clientY;
  };

  const onTouchMove = (event: TouchEvent): void => {
    if (!active || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const deltaXIncremental = touch.clientX - lastX;
    const deltaYIncremental = touch.clientY - lastY;

    if (!activated) {
      const totalDeltaX = touch.clientX - startX;
      const totalDeltaY = touch.clientY - startY;
      if (Math.abs(totalDeltaX) > g.touchOptions.activationThreshold || Math.abs(totalDeltaY) > g.touchOptions.activationThreshold) {
        activated = true;
        axis = Math.abs(totalDeltaX) > Math.abs(totalDeltaY) ? 'horizontal' : 'vertical';
      }
    }

    if (activated) {
      event.preventDefault();
      if (axis === 'vertical' && g.visibleOrderedColumns.length > 0) {
        verticalAccumulator += deltaYIncremental;
        const threshold = g.touchOptions.pixelThreshold;
        if (Math.abs(verticalAccumulator) >= threshold) {
          const sign = Math.sign(verticalAccumulator);
          const steps = Math.trunc(Math.abs(verticalAccumulator) / threshold);
          verticalAccumulator -= sign * steps * threshold;
          runTransaction(g, 'touch', () => navigateByRows(g, -sign * steps * g.touchOptions.rowsPerStep));
        }
      } else if (axis === 'horizontal') {
        g.scrollViewportEl.scrollLeft -= deltaXIncremental;
      }
    }

    lastX = touch.clientX;
    lastY = touch.clientY;
  };

  const onTouchEnd = (): void => {
    active = false;
    activated = false;
    axis = null;
  };

  g.bodyViewportEl.addEventListener('touchstart', onTouchStart, { passive: true });
  g.bodyViewportEl.addEventListener('touchmove', onTouchMove, { passive: false });
  g.bodyViewportEl.addEventListener('touchend', onTouchEnd);
  g.bodyViewportEl.addEventListener('touchcancel', onTouchEnd);

  return () => {
    g.bodyViewportEl.removeEventListener('touchstart', onTouchStart);
    g.bodyViewportEl.removeEventListener('touchmove', onTouchMove);
    g.bodyViewportEl.removeEventListener('touchend', onTouchEnd);
    g.bodyViewportEl.removeEventListener('touchcancel', onTouchEnd);
  };
}
