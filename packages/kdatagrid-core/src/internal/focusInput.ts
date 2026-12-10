// Contrato en ../../../../engineering/specs/08-navigation-and-focus.md

import type { GridState } from './state';
import type { RowNode } from './rowPool';
import { runTransaction, syncPresentation } from './transaction';
import { isControlShown, isViewportBusy, revealRowBelow } from './viewport';
import { refreshCurrentIndicators } from './visualState';

export interface FocusBehavior {
  detach(): void;
  leaveForward(): void;
}

const CONTROL_SELECTOR = 'a[href],button,input,select,textarea,summary,label,[tabindex],[contenteditable],[role="button"],[role="link"]';

// El Tab de entrada se pulsa fuera de la grilla. Compartimos un solo listener por
// documento y sólo recordamos la pulsación durante el traslado nativo del foco.
const tabEntries = new WeakMap<Document, { users: number; pending: boolean }>();

function trackTab(event: KeyboardEvent): void {
  if (event.key !== 'Tab') return;
  const entry = tabEntries.get(event.currentTarget as Document);
  if (!entry || entry.pending) return;
  entry.pending = true;
  setTimeout(() => { entry.pending = false; }, 0);
}

interface GestureTarget {
  readonly control: Element;
  readonly cell: Element;
  readonly node: RowNode;
  readonly sourceIndex: number;
  readonly datasetToken: object;
}

interface PointerGesture {
  readonly pressed: Element;
  readonly origin: Element;
  readonly view: Window;
  event: Event;
  clicked: boolean;
  bubblePath: EventTarget[];
  target: GestureTarget | null;
  timer: ReturnType<typeof setTimeout> | null;
}

function originalTarget(event: Event): Element | null {
  const first = typeof event.composedPath === 'function' ? event.composedPath()[0] : event.target;
  return first && (first as Node).nodeType === 1 ? (first as Element) : null;
}

export function attachFocusBehavior<T>(g: GridState<T>): FocusBehavior {
  const tab = tabEntries.get(g.doc) ?? { users: 0, pending: false };
  if (tab.users++ === 0) {
    tabEntries.set(g.doc, tab);
    g.doc.addEventListener('keydown', trackTab, true);
  }
  let interaction: 'pointer' | 'keyboard' | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let restoreQueued = false;
  let focusedControl: Element | null = null;
  let leaving = false;
  let leaveTimer: ReturnType<typeof setTimeout> | null = null;
  let gesture: PointerGesture | null = null;

  const mark = (kind: 'pointer' | 'keyboard'): void => {
    interaction = kind;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      interaction = null;
      timer = null;
    }, 0);
  };

  const activeElement = (): Element | null => (g.rootEl.getRootNode() as Document | ShadowRoot).activeElement;

  const focusRoot = (): void => g.rootEl.focus({ preventScroll: true });

  const setKeyboardNavigation = (active: boolean): void => {
    if (g.keyboardNavigation === active) return;
    g.keyboardNavigation = active;
    refreshCurrentIndicators(g);
  };
  const onRootFocus = (): void => setKeyboardNavigation(tab.pending);
  const onFocusOut = (): void => setKeyboardNavigation(false);

  const rowNodeOf = (control: Element): RowNode | undefined => {
    const rowEl = typeof control.closest === 'function' ? control.closest('.kdg-row') : null;
    return rowEl ? g.activeRows.find((r) => r.el === rowEl) : undefined;
  };

  // El mismo control puede seguir conectado después de reciclar la fila o cambiar de celda.
  const isCurrentTarget = ({ datasetToken, sourceIndex, node, cell, control }: GestureTarget): boolean =>
    datasetToken === g.datasetToken && sourceIndex === node.boundSourceIndex &&
    g.rowsHostEl.contains(node.el) && cell.parentElement === node.el && cell.contains(control);

  const reveal = (control: Element, node: RowNode, reason: 'keyboard' | 'api', target?: GestureTarget): void => {
    if (isViewportBusy(g) || node.boundViewIndex === null) return;
    if (node.boundViewIndex <= g.firstVisibleRowIndex) return;
    if (!g.pending.dirty && isControlShown(g, control)) return;

    runTransaction(g, reason, () => {
      syncPresentation(g);
      const viewIndex = node.boundViewIndex;
      if (viewIndex === null || !g.rowsHostEl.contains(control)) return;
      if (target && !isCurrentTarget(target)) return;
      revealRowBelow(g, viewIndex, control);
    });
  };

  const defer = (current: PointerGesture, control: Element): void => {
    if (control.contains(current.pressed)) {
      if (current.event.eventPhase !== 0) current.target = null;
      return;
    }
    const node = rowNodeOf(control);
    const cell = control.closest('.kdg-cell');
    current.target = node && cell?.parentElement === node.el && node.boundSourceIndex !== null
      ? { control, cell, node, sourceIndex: node.boundSourceIndex, datasetToken: g.datasetToken }
      : null;
  };

  const endGesture = (): void => {
    const current = gesture;
    if (!current) return;
    gesture = null;
    if (current.timer !== null) clearTimeout(current.timer);
    const view = current.view;
    view.removeEventListener('pointerup', onRelease, true);
    view.removeEventListener('mouseup', onRelease, true);
    view.removeEventListener('pointercancel', endGesture, true);
    view.removeEventListener('pointermove', onGestureMove, true);
    view.removeEventListener('click', onGestureClick, true);
    current.origin.removeEventListener('click', onOriginClick, true);
    const next = current.bubblePath[current.bubblePath.length - 1];
    next?.removeEventListener('click', onClickBubble);
    view.removeEventListener('focusin', onFocusElsewhere, true);
    view.removeEventListener('blur', onWindowBlur);
  };

  const settle = (): void => {
    const current = gesture;
    if (!current) return;
    endGesture();
    const target = current.target;
    if (!current.clicked || !target || g.destroyed) return;
    const active = activeElement();
    const doc = g.rootEl.ownerDocument;
    if (active && active !== doc.body && active !== doc.documentElement && !g.rootEl.contains(active)) return;
    if (!isCurrentTarget(target)) return;
    reveal(target.control, target.node, 'api', target);
  };

  // Esperar al final del despacho. Incluso un listener de window puede abrir un diálogo.
  const scheduleSettle = (current: PointerGesture): void => {
    if (current.timer === null) current.timer = setTimeout(settle, 0);
  };

  function onRelease(event: Event): void {
    if (!gesture) return;
    gesture.event = event;
    scheduleSettle(gesture);
  }

  function onGestureMove(event: Event): void {
    if (gesture && gesture.timer === null && (event as PointerEvent).buttons === 0) endGesture();
  }

  function onGestureClick(event: Event): void {
    const current = gesture;
    if (!current) return;
    if (current.event.type === 'click' && current.event.eventPhase !== Event.NONE) return;
    const target = originalTarget(event);
    if (!target || !current.origin.contains(target)) {
      endGesture();
      return;
    }
    current.event = event;
    scheduleSettle(current);
  }

  // Sólo el clic que alcanza el origen habilita revelar el control enfocado durante el gesto.
  function onOriginClick(event: Event): void {
    const current = gesture;
    if (current?.event !== event) return;
    current.clicked = true;
    const path = event.composedPath();
    current.bubblePath = path.slice(path.indexOf(current.origin)).reverse();
    current.origin.addEventListener('click', onClickBubble);
  }

  // Los listeners posteriores todavía pueden cambiar el destino o abrir un diálogo.
  function onClickBubble(event: Event): void {
    if (gesture?.event !== event) return;
    const path = gesture.bubblePath;
    path.pop()?.removeEventListener('click', onClickBubble);
    const next = path[path.length - 1];
    if (next) next.addEventListener('click', onClickBubble);
    else settle();
  }

  function onFocusElsewhere(event: Event): void {
    if (!gesture) return;
    const target = originalTarget(event);
    if (target && !g.rootEl.contains(target)) gesture.target = null;
  }

  function onWindowBlur(event: Event): void {
    if (gesture && event.target === gesture.view) endGesture();
  }

  const startGesture = (event: MouseEvent): void => {
    const pressed = originalTarget(event);
    const rowEl = pressed ? pressed.closest('.kdg-row') : null;
    const view = g.rootEl.ownerDocument.defaultView;
    if (!pressed || !rowEl || !view || !g.rowsHostEl.contains(rowEl)) return;
    const candidate = pressed.closest(CONTROL_SELECTOR);
    const origin = candidate && candidate !== rowEl && rowEl.contains(candidate) ? candidate : pressed;
    gesture = { pressed, origin, view, event, clicked: false, bubblePath: [], target: null, timer: null };
    view.addEventListener('pointerup', onRelease, true);
    view.addEventListener('mouseup', onRelease, true);
    view.addEventListener('pointercancel', endGesture, true);
    view.addEventListener('pointermove', onGestureMove, true);
    view.addEventListener('click', onGestureClick, true);
    origin.addEventListener('click', onOriginClick, true);
    view.addEventListener('focusin', onFocusElsewhere, true);
    view.addEventListener('blur', onWindowBlur);
  };

  const onPointerDown = (event: PointerEvent): void => {
    setKeyboardNavigation(false);
    settle();
    if (event.button === 0) startGesture(event);
  };
  const onMouseDown = (event: MouseEvent): void => {
    mark('pointer');
    if (gesture) gesture.event = event;
    else if (event.button === 0) startGesture(event);
  };
  const onKeyDown = (): void => {
    if (gesture?.clicked) settle();
    mark('keyboard');
  };

  const restoreRoot = (): void => {
    restoreQueued = false;
    const control = focusedControl;
    focusedControl = null;
    if (g.destroyed) return;
    const active = activeElement();
    if (active && active !== g.rowsHostEl && g.rowsHostEl.contains(active)) {
      focusRoot();
      return;
    }
    const doc = g.rootEl.ownerDocument;
    const current = doc.activeElement;
    if (control && (!current || current === doc.body || current === doc.documentElement)) focusRoot();
  };

  const onFocusIn = (event: FocusEvent): void => {
    if (g.destroyed) return;
    const control = event.target as Element | null;
    if (!control) return;
    if (gesture) defer(gesture, control);
    else if (interaction !== 'pointer') {
      const node = rowNodeOf(control);
      if (node) reveal(control, node, interaction === 'keyboard' ? 'keyboard' : 'api');
    }
    if (g.destroyed) return;
    focusedControl = control;
    if (restoreQueued) return;
    restoreQueued = true;
    queueMicrotask(restoreRoot);
  };

  // Ubicar el punto de partida de Tab después del cuerpo desplazable para salir en una pulsación.
  const leaveForward = (): void => {
    if (g.destroyed) return;
    leaving = true;
    try {
      g.focusExitEl.focus({ preventScroll: true });
    } finally {
      leaving = false;
    }
    if (leaveTimer !== null) return;
    leaveTimer = setTimeout(() => {
      leaveTimer = null;
      if (!g.destroyed && activeElement() === g.focusExitEl) focusRoot();
    }, 0);
  };

  const onExitFocus = (event: FocusEvent): void => {
    if (leaving || g.destroyed) return;
    const from = event.relatedTarget as Node | null;
    if (from && g.rootEl.contains(from)) return;
    g.rootEl.focus();
  };

  g.rowsHostEl.addEventListener('focusin', onFocusIn);
  g.scrollViewportEl.addEventListener('focus', focusRoot);
  g.focusExitEl.addEventListener('focus', onExitFocus);
  g.rootEl.addEventListener('focus', onRootFocus);
  g.rootEl.addEventListener('focusout', onFocusOut);
  g.rootEl.addEventListener('pointerdown', onPointerDown, true);
  g.rootEl.addEventListener('mousedown', onMouseDown, true);
  g.rootEl.addEventListener('keydown', onKeyDown, true);

  return {
    leaveForward,
    detach(): void {
      if (timer !== null) clearTimeout(timer);
      if (leaveTimer !== null) clearTimeout(leaveTimer);
      endGesture();
      g.rowsHostEl.removeEventListener('focusin', onFocusIn);
      g.scrollViewportEl.removeEventListener('focus', focusRoot);
      g.focusExitEl.removeEventListener('focus', onExitFocus);
      g.rootEl.removeEventListener('focus', onRootFocus);
      g.rootEl.removeEventListener('focusout', onFocusOut);
      if (--tab.users === 0) {
        g.doc.removeEventListener('keydown', trackTab, true);
        tabEntries.delete(g.doc);
      }
      g.rootEl.removeEventListener('pointerdown', onPointerDown, true);
      g.rootEl.removeEventListener('mousedown', onMouseDown, true);
      g.rootEl.removeEventListener('keydown', onKeyDown, true);
    },
  };
}
