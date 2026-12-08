import type { RowNumberLifecycleStep } from './rowNumberColumn';

/** Cuenta los pasos de la vida de la columna «#», para mostrarlos en el ejemplo. */
export interface LifecycleCounters {
  created: number;
  destroyed: number;
  bound: number;
  unbound: number;
  /** Avisos de selección recibidos por la suscripción de la columna. */
  selection: number;
  /** Instancia en uso, o `null` mientras la columna está oculta o la grilla desmontada. */
  active: number | null;
}

export const emptyCounters = (): LifecycleCounters => ({ created: 0, destroyed: 0, bound: 0, unbound: 0, selection: 0, active: null });

export function countStep(counters: LifecycleCounters, step: RowNumberLifecycleStep): LifecycleCounters {
  switch (step.type) {
    case 'create':
      return { ...counters, created: counters.created + 1, active: step.instance };
    case 'destroy':
      return { ...counters, destroyed: counters.destroyed + 1, active: counters.active === step.instance ? null : counters.active };
    case 'bind':
      return { ...counters, bound: counters.bound + 1 };
    case 'unbind':
      return { ...counters, unbound: counters.unbound + 1 };
    case 'selection':
      return { ...counters, selection: counters.selection + 1 };
  }
}

export function describeCounters(counters: LifecycleCounters): string[] {
  return [
    `Instancia en uso: ${counters.active === null ? 'ninguna' : `#${counters.active}`}`,
    `create: ${counters.created}`,
    `destroy: ${counters.destroyed}`,
    `bindCell: ${counters.bound}`,
    `unbindCell: ${counters.unbound}`,
    `Avisos de selección: ${counters.selection}`,
  ];
}
