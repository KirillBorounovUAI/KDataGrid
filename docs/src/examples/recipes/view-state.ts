import type { GridApi, SortModel } from 'kdatagrid-core';

// Guardar y restaurar la vista de una grilla: ancho, orden y visibilidad de las
// columnas, orden de las filas y posición de lectura. El formato lo define la
// aplicación. Funciona igual con createGrid y con <KDataGrid>: sólo usa GridApi.

export const VIEW_STATE_FORMAT = 'kdatagrid-docs/vista-guardada';

/**
 * Un nombre estable para cada columna, en el orden en que se declararon. Lo
 * define la aplicación: relaciona cada `columnIndex` con un nombre que sigue
 * valiendo si mañana se agrega una columna.
 */
export type ColumnSchema = readonly string[];

/** Código de una fila, para volver a encontrarla después de recargar los datos. */
export type RowKey<T> = (row: T) => string;

export interface SavedViewState {
  format: typeof VIEW_STATE_FORMAT;
  version: 1;
  schema: string[];
  /** Orden completo de columnas, incluidas las ocultas. */
  order: string[];
  columns: Record<string, { width: number; visible: boolean }>;
  /** Modelo de ordenamiento de filas; vacío si no había orden. */
  sort: { column: string; direction: 'asc' | 'desc' }[];
  /** Clave de la primera fila visible, o `null` si no había una (vista vacía o sin columnas visibles). */
  firstRow: string | null;
}

// #region capture
export function captureViewState<T>(api: GridApi<T>, schema: ColumnSchema, keyOf: RowKey<T>): SavedViewState {
  const columns: SavedViewState['columns'] = {};
  schema.forEach((id, columnIndex) => {
    columns[id] = { width: api.columns.getWidth(columnIndex), visible: api.columns.isVisible(columnIndex) };
  });
  const first = api.viewport.getFirstVisibleRow();
  return {
    format: VIEW_STATE_FORMAT,
    version: 1,
    schema: [...schema],
    order: api.columns.getOrder().map((columnIndex) => schema[columnIndex]),
    columns,
    sort: api.sorting.get().map((descriptor) => ({ column: schema[descriptor.columnIndex], direction: descriptor.direction })),
    firstRow: first ? keyOf(api.data.getRow(first.sourceIndex)) : null,
  };
}
// #endregion capture

export type Validation = { ok: true; state: SavedViewState } | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

// #region validate
/**
 * Comprueba todo el contenido antes de tocar la grilla. Un `api.batch()` no
 * deshace lo ya aplicado si una operación posterior lanza: validar primero es
 * lo que evita dejar la vista a medias.
 */
export function validateViewState<T>(data: unknown, api: GridApi<T>, schema: ColumnSchema): Validation {
  const fail = (reason: string): Validation => ({ ok: false, reason });
  if (!isRecord(data)) return fail('El contenido guardado no es un objeto.');
  if (data.format !== VIEW_STATE_FORMAT || data.version !== 1) return fail('El contenido no es una vista guardada de este ejemplo (formato o versión distintos).');
  const saved = data.schema;
  if (!Array.isArray(saved) || saved.length !== schema.length || saved.some((id, index) => id !== schema[index])) {
    return fail(`La vista guardada es de otras columnas (${Array.isArray(saved) ? saved.join(', ') : 'desconocido'}).`);
  }
  const order = data.order;
  if (!Array.isArray(order) || order.length !== schema.length || new Set(order).size !== schema.length || order.some((id) => !schema.includes(id as string))) {
    return fail('El orden guardado no nombra exactamente a las columnas de esta grilla.');
  }
  const columns = data.columns;
  if (!isRecord(columns)) return fail('Faltan el ancho y la visibilidad de las columnas.');
  for (const id of schema) {
    const column = columns[id];
    if (!isRecord(column) || typeof column.width !== 'number' || !Number.isFinite(column.width) || column.width <= 0 || typeof column.visible !== 'boolean') {
      return fail(`El ancho o la visibilidad de la columna «${id}» no son válidos.`);
    }
  }
  const sort = data.sort;
  if (!Array.isArray(sort)) return fail('El ordenamiento guardado no es una lista.');
  const sorted = new Set<string>();
  for (const descriptor of sort) {
    if (!isRecord(descriptor) || typeof descriptor.column !== 'string' || !schema.includes(descriptor.column)) return fail('El ordenamiento nombra una columna inexistente.');
    if (descriptor.direction !== 'asc' && descriptor.direction !== 'desc') return fail('El ordenamiento tiene una dirección inválida.');
    if (sorted.has(descriptor.column)) return fail('El ordenamiento repite una columna.');
    if (api.columns.get(schema.indexOf(descriptor.column)).kind !== 'data') return fail('El ordenamiento usa una columna que no es de datos.');
    sorted.add(descriptor.column);
  }
  if (data.firstRow !== null && typeof data.firstRow !== 'string') return fail('La posición de lectura guardada no es válida.');
  return { ok: true, state: data as unknown as SavedViewState };
}
// #endregion validate

export type PositionOutcome = 'restored' | 'none' | 'absent';

// #region apply
/** Aplica una vista ya validada: columnas y orden de filas juntos, en un batch; la posición después, con las filas ya ordenadas. */
export function applyViewState<T>(api: GridApi<T>, state: SavedViewState, schema: ColumnSchema, keyOf: RowKey<T>): PositionOutcome {
  const columnIndex = (id: string): number => schema.indexOf(id);
  const sortModel: SortModel = state.sort.map((descriptor) => ({ columnIndex: columnIndex(descriptor.column), direction: descriptor.direction }));
  api.batch(() => {
    api.columns.setOrder(state.order.map(columnIndex));
    for (const id of schema) {
      api.columns.setWidth(columnIndex(id), state.columns[id].width);
      api.columns.setVisible(columnIndex(id), state.columns[id].visible);
    }
    api.sorting.set(sortModel);
  });
  if (state.firstRow === null) return 'none';
  const sourceIndex = findRow(api, keyOf, state.firstRow);
  if (sourceIndex === undefined) return 'absent';
  // El resultado queda sujeto al límite final y a la geometría vigente.
  api.viewport.setFirstVisibleRow(sourceIndex);
  return 'restored';
}

/** Recorre los datos una vez buscando el código. Una aplicación con un índice propio lo usaría acá. */
function findRow<T>(api: GridApi<T>, keyOf: RowKey<T>, key: string): number | undefined {
  for (let sourceIndex = 0; sourceIndex < api.data.getRowCount(); sourceIndex++) {
    if (keyOf(api.data.getRow(sourceIndex)) === key) return sourceIndex;
  }
  return undefined;
}
// #endregion apply

// #region storage
/** Almacenamiento de la vista. Cualquier método puede lanzar (almacenamiento bloqueado o lleno). */
export interface ViewStore {
  read(): string | null;
  write(text: string): void;
  remove(): void;
}

/** `localStorage` con una clave propia: «olvidar» borra sólo esa clave. */
export function localViewStore(key: string): ViewStore {
  return {
    read: () => window.localStorage.getItem(key),
    write: (text) => window.localStorage.setItem(key, text),
    remove: () => window.localStorage.removeItem(key),
  };
}
// #endregion storage

export type ViewResult = { ok: true; message: string } | { ok: false; message: string };

const errorText = (error: unknown): string => (error instanceof Error ? error.message : String(error));

// #region actions
export function saveView<T>(api: GridApi<T>, store: ViewStore, schema: ColumnSchema, keyOf: RowKey<T>): ViewResult {
  const state = captureViewState(api, schema, keyOf);
  try {
    store.write(JSON.stringify(state, null, 2));
  } catch (error) {
    return { ok: false, message: `No se pudo guardar: ${errorText(error)}. La grilla sigue igual.` };
  }
  return { ok: true, message: 'Vista guardada.' };
}

export function restoreView<T>(api: GridApi<T>, store: ViewStore, schema: ColumnSchema, keyOf: RowKey<T>): ViewResult {
  let text: string | null;
  try {
    text = store.read();
  } catch (error) {
    return { ok: false, message: `No se pudo leer el almacenamiento: ${errorText(error)}. Se conserva la vista actual.` };
  }
  if (text === null) return { ok: false, message: 'No hay una vista guardada.' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: 'El contenido guardado no es JSON válido. Se conserva la vista actual; podés olvidarlo.' };
  }
  const validation = validateViewState(data, api, schema);
  if (!validation.ok) return { ok: false, message: `${validation.reason} Se conserva la vista actual; podés olvidarla.` };
  const position = applyViewState(api, validation.state, schema, keyOf);
  const detail = {
    restored: 'Columnas, orden y posición restaurados.',
    none: 'Columnas y orden restaurados. No había una fila guardada.',
    absent: 'Columnas y orden restaurados. La fila guardada ya no está en los datos: la posición queda como estaba.',
  }[position];
  return { ok: true, message: detail };
}

export function forgetView(store: ViewStore): ViewResult {
  try {
    store.remove();
  } catch (error) {
    return { ok: false, message: `No se pudo borrar: ${errorText(error)}.` };
  }
  return { ok: true, message: 'Vista olvidada: recargar la página ya no la restaura.' };
}
// #endregion actions
