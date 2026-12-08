// Contrato en ../../../../engineering/specs/13-events-and-lifecycle.md

type Handler = (event: never) => void;

interface Subscribers {
  handlers: Map<Handler, number>;
  deferred: number;
}

export interface EventHub {
  listeners: Map<string, Subscribers>;
  queue: Array<{ name: string; payload: unknown; unit: number }>;
  draining: boolean;
  unit: number;
  deferredIn: Subscribers[];
}

export function createEventHub(): EventHub {
  return { listeners: new Map(), queue: [], draining: false, unit: 0, deferredIn: [] };
}

export function addListener(hub: EventHub, name: string, handler: Handler, duringUnit: boolean): () => void {
  let subs = hub.listeners.get(name);
  if (!subs) {
    subs = { handlers: new Map(), deferred: 0 };
    hub.listeners.set(name, subs);
  }
  if (!subs.handlers.has(handler)) {
    if (duringUnit) {
      subs.handlers.set(handler, hub.unit + 1);
      if (subs.deferred++ === 0) hub.deferredIn.push(subs);
    } else {
      subs.handlers.set(handler, 0);
    }
  }
  return () => {
    const current = hub.listeners.get(name);
    if (!current) return;
    const from = current.handlers.get(handler);
    if (from === undefined) return;
    current.handlers.delete(handler);
    if (from > hub.unit) current.deferred--;
    if (current.handlers.size === 0) hub.listeners.delete(name);
  };
}

// Sólo quienes ya estaban suscritos al abrir la unidad reciben sus cambios netos.
// Un aviso de fin de gesto toma sus propios destinatarios al producirse.
export function beginUnit(hub: EventHub): void {
  hub.unit++;
  if (hub.deferredIn.length === 0) return;
  for (const subs of hub.deferredIn) subs.deferred = 0;
  hub.deferredIn.length = 0;
}

export function hasListeners(hub: EventHub, name: string): boolean {
  return hub.listeners.has(name);
}

export function hasUnitListeners(hub: EventHub, name: string): boolean {
  const subs = hub.listeners.get(name);
  return subs !== undefined && subs.handlers.size > subs.deferred;
}

// Aislar el fallo de un observador permite terminar la entrega y liberar recursos.
function reportListenerError(error: unknown): void {
  setTimeout(() => {
    throw error;
  }, 0);
}

function deliver(hub: EventHub, name: string, payload: unknown, unit: number): void {
  const subs = hub.listeners.get(name);
  if (!subs) return;
  const targets: Handler[] = [];
  subs.handlers.forEach((from, handler) => {
    if (from <= unit) targets.push(handler);
  });
  for (const handler of targets) {
    try {
      (handler as (event: unknown) => void)(payload);
    } catch (error) {
      reportListenerError(error);
    }
  }
}

export function emitNow(hub: EventHub, name: string, payload: unknown): void {
  deliver(hub, name, payload, Number.POSITIVE_INFINITY);
}

export function enqueueEvent(hub: EventHub, name: string, payload: unknown): void {
  hub.queue.push({ name, payload, unit: hub.unit });
}

export function enqueueNotice(hub: EventHub, name: string, payload: unknown): void {
  hub.queue.push({ name, payload, unit: Number.POSITIVE_INFINITY });
}

// Una mutación reentrante actualiza el modelo de inmediato, pero sus avisos esperan detrás de los ya encolados.
export function drainEvents(hub: EventHub): void {
  if (hub.draining) return;
  hub.draining = true;
  try {
    while (hub.queue.length > 0) {
      const next = hub.queue.shift()!;
      deliver(hub, next.name, next.payload, next.unit);
    }
  } finally {
    hub.draining = false;
  }
}

export function clearEventHub(hub: EventHub): void {
  hub.listeners.clear();
  hub.queue.length = 0;
  hub.deferredIn.length = 0;
}
