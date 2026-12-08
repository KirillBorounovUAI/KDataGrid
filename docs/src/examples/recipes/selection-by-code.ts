import type { Dataset, GridApi } from 'kdatagrid-core';

// Conservar la selección al reemplazar los datos, usando un código estable y
// único de cada registro (por ejemplo, el código de producto). La grilla nombra
// las filas por su lugar en los datos actuales: qué registro nuevo corresponde a
// cada registro viejo lo resuelve la aplicación.

/** Devuelve el código de un registro, o `undefined` si no lo tiene. */
export type KeyOf<T> = (row: T) => string | undefined;

// #region capture
/**
 * Lee los códigos de las filas seleccionadas. Hay que llamarla antes de
 * reemplazar los datos: después, la selección ya está vacía. Recorre sólo las
 * filas seleccionadas.
 */
export function captureSelectedKeys<T>(api: GridApi<T>, keyOf: KeyOf<T>): string[] {
  const keys: string[] = [];
  for (const sourceIndex of api.selection.getSnapshot().sourceIndices()) {
    const key = keyOf(api.data.getRow(sourceIndex));
    if (key !== undefined && key !== '') keys.push(key);
  }
  return keys;
}
// #endregion capture

// #region index
export interface KeyIndex {
  /** Código → índice de origen, sólo para los códigos que aparecen una vez. */
  unique: Map<string, number>;
  /** Códigos que aparecen más de una vez: no se sabe a qué registro se refieren. */
  duplicated: Set<string>;
}

/** Recorre una vez los datos nuevos y anota dónde está cada código. */
export function indexByKey<T>(dataset: Dataset<T> | readonly T[], keyOf: KeyOf<T>): KeyIndex {
  const rowCount = 'rowCount' in dataset ? dataset.rowCount : dataset.length;
  const getRow = 'getRow' in dataset ? (i: number) => dataset.getRow(i) : (i: number) => dataset[i];
  const unique = new Map<string, number>();
  const duplicated = new Set<string>();
  for (let sourceIndex = 0; sourceIndex < rowCount; sourceIndex++) {
    const key = keyOf(getRow(sourceIndex));
    if (key === undefined || key === '') continue;
    if (duplicated.has(key)) continue;
    if (unique.has(key)) {
      unique.delete(key);
      duplicated.add(key);
    } else {
      unique.set(key, sourceIndex);
    }
  }
  return { unique, duplicated };
}
// #endregion index

// #region restore
export interface KeyRestore {
  /** Índices de origen seleccionados en los datos nuevos. */
  selected: number[];
  /** Códigos guardados que los datos nuevos no tienen. Se omiten. */
  missing: string[];
  /** Códigos guardados que aparecen más de una vez en los datos nuevos. No se seleccionan. */
  ambiguous: string[];
  changed: boolean;
}

/**
 * Selecciona en los datos actuales los registros con los códigos guardados, en
 * una sola operación. Si un código está repetido no se selecciona ninguno de
 * los registros que lo comparten, y se informa.
 */
export function restoreSelectedKeys<T>(api: GridApi<T>, keys: readonly string[], index: KeyIndex): KeyRestore {
  const selected: number[] = [];
  const missing: string[] = [];
  const ambiguous: string[] = [];
  for (const key of keys) {
    if (index.duplicated.has(key)) ambiguous.push(key);
    else if (index.unique.has(key)) selected.push(index.unique.get(key)!);
    else missing.push(key);
  }
  const changed = api.selection.replace(selected);
  return { selected, missing, ambiguous, changed };
}
// #endregion restore

// #region replace
/**
 * Reemplaza los datos conservando la selección por código. Guardar, reemplazar
 * y restaurar dentro de `batch` produce un solo `selectionChange`, con
 * `reason: 'api'`.
 */
export function replaceKeepingSelection<T>(api: GridApi<T>, next: Dataset<T> | readonly T[], keyOf: KeyOf<T>): KeyRestore {
  const keys = captureSelectedKeys(api, keyOf);
  const index = indexByKey(next, keyOf);
  return api.batch(() => {
    api.data.setDataset(next);
    return restoreSelectedKeys(api, keys, index);
  });
}
// #endregion replace

// #region on-dataset-change
/**
 * Variante que restaura al recibir `datasetChange`, para cuando otro código
 * reemplaza los datos (por ejemplo, el prop `dataset` de React). Los códigos
 * se guardan antes del reemplazo, con `captureNow`. Llegan dos avisos de
 * selección: primero el vaciado (`reason: 'dataset'`) y después la
 * restauración (`reason: 'api'`).
 */
export function restoreOnDatasetChange<T>(api: GridApi<T>, keyOf: KeyOf<T>, onRestored: (result: KeyRestore) => void): { captureNow(): void; dispose(): void } {
  let pending: string[] | null = null;
  const stop = api.on('datasetChange', (event) => {
    if (pending === null) return;
    const keys = pending;
    pending = null;
    onRestored(restoreSelectedKeys(event.api, keys, indexByKey(event.current, keyOf)));
  });
  return {
    captureNow() {
      pending = captureSelectedKeys(api, keyOf);
    },
    dispose: stop,
  };
}
// #endregion on-dataset-change
