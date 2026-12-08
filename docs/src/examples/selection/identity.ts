import type { GridApi } from 'kdatagrid-core';
import type { CatalogProduct } from './catalog';

export interface SelectedRow {
  code: string;
  name: string;
  /** Identidad de la fila dentro del dataset asignado: no cambia al ordenar. */
  sourceIndex: number;
  /** Posición en la vista navegable actual: cambia al ordenar. `null` si la fila no está en la vista. */
  viewIndex: number | null;
}

/**
 * Las filas seleccionadas con su identidad de dominio (el código) y sus dos
 * índices. Enumera la selección: el costo crece con la cantidad de filas
 * seleccionadas, no con el tamaño del dataset.
 */
// #region describe
export function describeSelection(api: GridApi<CatalogProduct>): SelectedRow[] {
  const rows: SelectedRow[] = [];
  for (const sourceIndex of api.selection.getSnapshot().sourceIndices()) {
    const product = api.data.getRow(sourceIndex);
    rows.push({
      code: product.code,
      name: product.name,
      sourceIndex,
      viewIndex: api.view.getViewIndex(sourceIndex),
    });
  }
  return rows.sort((a, b) => (a.viewIndex ?? 0) - (b.viewIndex ?? 0));
}
// #endregion describe

/**
 * Ordena por la columna «Nombre» o quita el orden. `nameColumn` es su
 * `columnIndex`: la posición de su definición en `columns`.
 */
// #region sort
export function sortByName(api: GridApi<CatalogProduct>, nameColumn: number, sorted: boolean): void {
  if (sorted) api.sorting.set([{ columnIndex: nameColumn, direction: 'asc' }]);
  else api.sorting.clear();
}
// #endregion sort
