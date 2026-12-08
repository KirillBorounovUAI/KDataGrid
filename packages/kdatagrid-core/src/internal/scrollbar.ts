// Contrato en ../../../../engineering/specs/05-scrolling-and-geometry.md

import type { GridState } from './state';
import { navigateByRows, navigateToFirstRow } from './deferredNavigation';
import { SCROLLBAR_MIN_THUMB_PX } from './constants';
import { runTransaction } from './transaction';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// Si la capacidad inicial sobreestima lo que cabe, reservar recorrido hasta donde permita el mínimo visual.
const RESERVED_TRAVEL_PX = 1;

export function updateScrollbarGeometry<T>(g: GridState<T>): void {
  const enabled = g.viewCount > 1 && g.mountedColumns.length > 0;
  g.scrollbarTrackEl.style.visibility = enabled ? 'visible' : 'hidden';
  if (!enabled) return;

  const style = g.scrollbarThumbEl.style;
  if (g.viewFits) {
    style.minHeight = '0px';
    style.height = '100%';
    style.top = '0px';
    style.bottom = '';
    return;
  }

  const fraction = Math.min(1, g.scrollbarPageCapacity / g.viewCount);
  const minimum = `min(${SCROLLBAR_MIN_THUMB_PX}px, 100%)`;
  const proportional = `min(${fraction * 100}%, 100% - ${RESERVED_TRAVEL_PX}px)`;
  style.minHeight = minimum;
  style.height = proportional;

  const ratio = scrollRatio(g);
  if (ratio <= 0) {
    style.top = '0px';
    style.bottom = '';
  } else if (ratio >= 1) {
    style.top = 'auto';
    style.bottom = '0px';
  } else {
    style.top = `calc(${ratio} * (100% - max(${minimum}, ${proportional})))`;
    style.bottom = '';
  }
}

// El último inicio alcanzable puede preceder a la última fila. La escala debe poder alcanzar ambos extremos.
function scrollRatio<T>(g: GridState<T>): number {
  const lastIndex = g.viewCount - 1;
  if (lastIndex <= 0 || g.firstVisibleRowIndex <= 0) return 0;
  if (g.atFinalLimit) return 1;
  return Math.min(1, g.firstVisibleRowIndex / lastIndex);
}

export function attachScrollbarBehavior<T>(g: GridState<T>): () => void {
  let drag: { readonly pointerId: number; readonly end: () => void } | null = null;

  const onThumbPointerDown = (event: PointerEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    if (drag) {
      if (event.pointerId !== drag.pointerId) return;
      drag.end();
    }

    const thumb = g.scrollbarThumbEl;
    const thumbRect = thumb.getBoundingClientRect();
    const trackRect = g.scrollbarTrackEl.getBoundingClientRect();
    const grabOffset = event.clientY - thumbRect.top;
    // Congelar la escala al presionar. Un recorrido nulo sigue siéndolo aunque después crezca el contenido.
    const trackTravel = g.viewFits ? 0 : Math.max(0, trackRect.height - thumbRect.height);
    const pointerId = event.pointerId;

    const onMove = (moveEvent: PointerEvent): void => {
      if (moveEvent.pointerId !== pointerId) return;
      if (g.destroyed || trackTravel <= 0) return;
      const ratio = clamp((moveEvent.clientY - trackRect.top - grabOffset) / trackTravel, 0, 1);
      const targetRow = Math.round(ratio * (g.viewCount - 1));
      runTransaction(g, 'pointer', () => navigateToFirstRow(g, targetRow));
    };

    const end = (): void => {
      if (drag?.end !== end) return;
      drag = null;
      thumb.removeEventListener('pointermove', onMove);
      thumb.removeEventListener('pointerup', onEnd);
      thumb.removeEventListener('pointercancel', onEnd);
      thumb.removeEventListener('lostpointercapture', onLostCapture);
      if (thumb.hasPointerCapture(pointerId)) thumb.releasePointerCapture(pointerId);
    };
    const onEnd = (endEvent: PointerEvent): void => {
      if (endEvent.pointerId === pointerId) end();
    };
    const onLostCapture = (lostEvent: PointerEvent): void => {
      if (lostEvent.pointerId === pointerId && !thumb.hasPointerCapture(pointerId)) end();
    };
    drag = { pointerId, end };

    thumb.addEventListener('pointermove', onMove);
    thumb.addEventListener('pointerup', onEnd);
    thumb.addEventListener('pointercancel', onEnd);
    thumb.addEventListener('lostpointercapture', onLostCapture);
    try {
      thumb.setPointerCapture(pointerId);
    } catch {
    }
  };

  const onTrackPointerDown = (event: PointerEvent): void => {
    if (event.target === g.scrollbarThumbEl) return;
    if (drag) return;
    const thumbRect = g.scrollbarThumbEl.getBoundingClientRect();
    const page = Math.max(1, g.completelyVisibleRowCount);
    if (event.clientY < thumbRect.top) {
      runTransaction(g, 'pointer', () => navigateByRows(g, -page));
    } else if (event.clientY > thumbRect.bottom) {
      runTransaction(g, 'pointer', () => navigateByRows(g, page));
    }
  };

  g.scrollbarThumbEl.addEventListener('pointerdown', onThumbPointerDown);
  g.scrollbarTrackEl.addEventListener('pointerdown', onTrackPointerDown);

  return () => {
    drag?.end();
    g.scrollbarThumbEl.removeEventListener('pointerdown', onThumbPointerDown);
    g.scrollbarTrackEl.removeEventListener('pointerdown', onTrackPointerDown);
  };
}
