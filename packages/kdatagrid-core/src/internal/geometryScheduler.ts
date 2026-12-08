// Contrato en ../../../../engineering/specs/04-virtualization.md

import type { GridState } from './state';
import type { RowNode } from './rowPool';
import { ensureViewportFilled, isLimitDeferred } from './viewport';
import { runTransaction } from './transaction';

const ANIMATION_OVER = ['animationend', 'animationcancel', 'transitionend', 'transitioncancel'] as const;

export interface RowGeometryScheduler {
  observe(node: RowNode): void;
  unobserve(node: RowNode): void;
  disconnect(): void;
}

export function createRowGeometryScheduler<T>(g: GridState<T>): RowGeometryScheduler {
  let rafHandle: number | null = null;

  const flush = (): void => {
    rafHandle = null;
    if (g.destroyed) return;
    runTransaction(g, 'layout', () => {
      ensureViewportFilled(g);
      g.onAfterNavigate?.();
    });
  };

  const schedule = (): void => {
    if (rafHandle !== null) return;
    rafHandle = requestAnimationFrame(flush);
  };

  const observer = new ResizeObserver(() => schedule());

  // Al cesar el efecto puede volver a caber la fila anterior sin otro aviso de ResizeObserver.
  const onAnimationOver = (): void => {
    if (!g.destroyed && isLimitDeferred(g)) schedule();
  };
  for (const type of ANIMATION_OVER) g.rowsHostEl.addEventListener(type, onAnimationOver);

  return {
    observe(node: RowNode): void {
      observer.observe(node.el);
    },
    unobserve(node: RowNode): void {
      observer.unobserve(node.el);
    },
    disconnect(): void {
      observer.disconnect();
      for (const type of ANIMATION_OVER) g.rowsHostEl.removeEventListener(type, onAnimationOver);
      if (rafHandle !== null) {
        cancelAnimationFrame(rafHandle);
        rafHandle = null;
      }
    },
  };
}
