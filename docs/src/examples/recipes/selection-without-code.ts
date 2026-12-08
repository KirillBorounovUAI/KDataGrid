import type { GridApi, SelectionSnapshot } from 'kdatagrid-core';

// Conservar la selección cuando las filas no tienen un código propio.
//
// Mientras la grilla sigue con los mismos datos, alcanza con guardar una copia
// de la selección. Al recargar los datos, sin códigos, sólo se puede restaurar
// por posición, y eso es correcto sólo si la aplicación sabe que cada posición
// de antes corresponde a la misma posición de ahora.

// #region snapshot
/** Guarda una copia de la selección. No recorre las filas seleccionadas. */
export function saveSelection<T>(api: GridApi<T>): SelectionSnapshot {
  return api.selection.getSnapshot();
}

/**
 * Vuelve a la selección guardada y devuelve `true` si la selección cambió.
 * Devuelve `false`, sin cambiar nada ni avisar, si la copia se guardó antes de
 * reemplazar los datos (también si se volvió a asignar el mismo arreglo), si
 * es de otra grilla o si la selección ya era la guardada.
 */
export function restoreSelection<T>(api: GridApi<T>, snapshot: SelectionSnapshot): boolean {
  return api.selection.replace(snapshot);
}
// #endregion snapshot

// #region positions
/** Índices de origen seleccionados, como números que se pueden guardar (por ejemplo, en JSON). */
export function savePositions<T>(api: GridApi<T>): number[] {
  return Array.from(api.selection.getSnapshot().sourceIndices());
}

export interface PositionRestore {
  /** Posiciones que existen en los datos actuales y se seleccionaron. */
  applied: number[];
  /** Posiciones que los datos actuales no tienen. */
  skipped: number[];
  changed: boolean;
}

/**
 * Selecciona las mismas posiciones en los datos actuales. Son los mismos
 * registros sólo si la aplicación sabe que la posición i de antes corresponde a
 * la posición i de ahora. Usa índices de origen, nunca de vista: después de
 * ordenar, el índice de vista de un registro es otro.
 */
export function restorePositions<T>(api: GridApi<T>, positions: readonly number[]): PositionRestore {
  const rowCount = api.data.getRowCount();
  const applied: number[] = [];
  const skipped: number[] = [];
  for (const position of positions) {
    (Number.isInteger(position) && position >= 0 && position < rowCount ? applied : skipped).push(position);
  }
  const changed = api.selection.replace(applied);
  return { applied, skipped, changed };
}
// #endregion positions
