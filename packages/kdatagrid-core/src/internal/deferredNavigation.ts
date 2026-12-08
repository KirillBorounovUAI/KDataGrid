// Contrato en ../../../../engineering/specs/05-scrolling-and-geometry.md

import type { ChangeReason } from '../types';
import type { GridState } from './state';
import { runTransaction, syncPresentation } from './transaction';
import { withMeasurePreparation } from './verticalGeometry';
import { isNearEnd, isViewportBusy, reconcileViewport, relaxLimitKnowledge, revealRowBelow, setFirstVisibleRow } from './viewport';

export interface PendingNavigation {
  readonly kind: 'first' | 'reveal';
  readonly viewIndex: number;
  readonly datasetToken: object;
  readonly viewGeneration: number;
  readonly reason: ChangeReason;
}

export function noteDeferredContent<T>(g: GridState<T>): void {
  g.deferredContentCount++;
}

function revealRow<T>(g: GridState<T>, viewIndex: number): void {
  if (g.activeRows.length === 0) return;
  if (viewIndex < g.firstVisibleRowIndex) setFirstVisibleRow(g, viewIndex);
  else if (viewIndex > g.firstVisibleRowIndex) revealRowBelow(g, viewIndex);
}

// Guardar el destino absoluto. Repetir el paso después del montaje movería la ventana dos veces.
function track<T>(g: GridState<T>, kind: PendingNavigation['kind'], viewIndex: number, run: () => void): void {
  const unsettled = g.pendingNavigation !== null;
  g.pendingNavigation = null;
  run();
  if (g.destroyed || !(unsettled || g.deferredContentCount !== g.presentedContentCount)) return;
  g.pendingNavigation = {
    kind,
    viewIndex,
    datasetToken: g.datasetToken,
    viewGeneration: g.viewGeneration,
    reason: g.tx.depth > 0 ? g.tx.reason : 'api',
  };
}

export function navigateToFirstRow<T>(g: GridState<T>, viewIndex: number): void {
  const target = Math.min(Math.max(Math.trunc(viewIndex), 0), Math.max(0, g.viewCount - 1));
  track(g, 'first', target, () => setFirstVisibleRow(g, target));
}

export function navigateByRows<T>(g: GridState<T>, delta: number): void {
  navigateToFirstRow(g, g.firstVisibleRowIndex + delta);
}

export function navigateToRevealRow<T>(g: GridState<T>, viewIndex: number): void {
  track(g, 'reveal', viewIndex, () => revealRow(g, viewIndex));
}

export function notePresentedContent<T>(g: GridState<T>, present: () => void): void {
  g.presentedContentCount = g.deferredContentCount;
  if (!g.pendingNavigation || g.destroyed || g.correctionQueued) return;
  g.correctionQueued = true;
  queueMicrotask(() => {
    g.correctionQueued = false;
    completeDeferredNavigation(g, present);
  });
}

// Los portales que aparecen durante la corrección deben estar presentados antes de medir la ventana candidata.
function completeDeferredNavigation<T>(g: GridState<T>, present: () => void): void {
  const pending = g.pendingNavigation;
  if (!pending || g.destroyed || isViewportBusy(g)) return;
  if (g.deferredContentCount !== g.presentedContentCount) return;
  g.pendingNavigation = null;
  if (pending.datasetToken !== g.datasetToken || pending.viewGeneration !== g.viewGeneration) return;
  const nearEnd = isNearEnd(g);
  if (pending.kind === 'first' && pending.viewIndex === g.firstVisibleRowIndex && !nearEnd) return;

  let presentedAt = g.deferredContentCount;
  const prepare = (): void => {
    if (g.deferredContentCount === presentedAt) return;
    presentedAt = g.deferredContentCount;
    present();
  };

  runTransaction(g, pending.reason, () =>
    withMeasurePreparation(prepare, () => {
      syncPresentation(g);
      if (g.destroyed || pending.viewIndex >= g.viewCount) return;
      relaxLimitKnowledge(g);
      const reconciled = g.reconcileCount;
      if (pending.kind === 'first') setFirstVisibleRow(g, pending.viewIndex);
      else revealRow(g, pending.viewIndex);
      if (!g.destroyed && nearEnd && g.reconcileCount === reconciled) {
        reconcileViewport(g);
        g.onAfterNavigate?.();
      }
    }),
  );
}
