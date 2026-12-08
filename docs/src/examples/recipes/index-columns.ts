import type { ColumnDefinition } from 'kdatagrid-core';

/**
 * Columna que muestra el índice de origen de cada fila: su lugar en los datos,
 * que no cambia al ordenar. No es un dato de la fila: el renderer lo recibe
 * junto con ella.
 */
export function sourceIndexColumn<T>(): ColumnDefinition<T> {
  return {
    header: 'sourceIndex',
    width: 96,
    wrapMode: 'none',
    sortable: false,
    valueAccessor: () => undefined,
    renderer: {
      render(host, _displayValue, context) {
        host.textContent = String(context.sourceIndex);
      },
    },
  };
}
