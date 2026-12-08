// Contrato en ../../../../engineering/specs/13-events-and-lifecycle.md

import type { GridState } from './state';

export interface PendingPresentation {
  dirty: boolean;
  columns: boolean;
  reorder: boolean;
  geometry: boolean;
  rebind: boolean;
  epoch: boolean;
  reconcile: 0 | 1 | 2;
  sortGlyphs: boolean;
  styles: boolean;
  visual: boolean;
  selection: boolean;
}

export type PresentationRequest = Partial<Omit<PendingPresentation, 'dirty'>>;

export function createPending(): PendingPresentation {
  return {
    dirty: false,
    columns: false,
    reorder: false,
    geometry: false,
    rebind: false,
    epoch: false,
    reconcile: 0,
    sortGlyphs: false,
    styles: false,
    visual: false,
    selection: false,
  };
}

export function requestPresentation<T>(g: GridState<T>, request: PresentationRequest): void {
  const p = g.pending;
  p.dirty = true;
  if (request.columns) p.columns = true;
  if (request.reorder) p.reorder = true;
  if (request.geometry) p.geometry = true;
  if (request.rebind) p.rebind = true;
  if (request.epoch) p.epoch = true;
  if (request.reconcile !== undefined && request.reconcile > p.reconcile) p.reconcile = request.reconcile;
  if (request.sortGlyphs) p.sortGlyphs = true;
  if (request.styles) p.styles = true;
  if (request.visual) p.visual = true;
  if (request.selection) p.selection = true;
}
