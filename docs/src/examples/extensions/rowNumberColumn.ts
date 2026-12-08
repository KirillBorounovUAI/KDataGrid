import type { ColumnExtensionInstance, ColumnExtensionServices, ExtensionColumnDefinition, RowContext } from 'kdatagrid-core';

/** Un paso de la vida de la columna, para mostrarlo en un ejemplo. */
export type RowNumberLifecycleStep =
  | { type: 'create'; instance: number; columnIndex: number }
  | { type: 'bind'; instance: number; sourceIndex: number; viewIndex: number }
  | { type: 'unbind'; instance: number }
  | { type: 'selection'; instance: number }
  | { type: 'destroy'; instance: number };

export interface RowNumberColumnOptions {
  /** Texto del encabezado. Si no se indica, `'#'`. */
  header?: string;
  /** Recibe cada paso de la vida de la columna. La columna funciona igual sin esto. */
  onLifecycle?: (step: RowNumberLifecycleStep) => void;
}

let createdInstances = 0;

/**
 * Columna «#»: muestra la posición de cada fila en la vista (1, 2, 3...) y la
 * resalta cuando la fila está seleccionada. No lee datos de la fila: el número
 * sale de `rowContext.viewIndex`, así que al ordenar sigue la posición en
 * pantalla, no el registro.
 *
 * La misma definición sirve con `createGrid` y con `<KDataGrid>`.
 */
// #region definition
export function createRowNumberColumn<T>(options: RowNumberColumnOptions = {}): ExtensionColumnDefinition<T> {
  const notify = options.onLifecycle ?? (() => {});
  return {
    // El encabezado es un texto fijo. Una columna que necesita un control en el
    // encabezado, como una casilla, lo crea en mountHeader.
    header: options.header ?? '#',
    width: 50,
    minWidth: 40,
    reorderable: false,
    extension: {
      // #region create
      // La grilla llama a create cuando la columna empieza a mostrarse: al crear
      // la grilla y cada vez que la columna vuelve después de estar oculta. Lo
      // que devuelve es la instancia que atiende a esa columna.
      create(services: ColumnExtensionServices, columnIndex: number): ColumnExtensionInstance<T> {
        const instance = ++createdInstances;
        notify({ type: 'create', instance, columnIndex });
        // Celdas que esta instancia tiene en pantalla, con la fila que muestra cada una.
        const cells = new Map<HTMLElement, number>();
        // #endregion create

        // #region services
        // `services.selection` es la selección de la grilla. Una sola suscripción
        // por instancia actualiza las celdas que están en pantalla.
        const paint = (cell: HTMLElement, sourceIndex: number): void => {
          cell.classList.toggle('row-number-selected', services.selection.isSelected(sourceIndex));
        };
        const stopSelection = services.selection.subscribe(() => {
          for (const [cell, sourceIndex] of cells) paint(cell, sourceIndex);
          notify({ type: 'selection', instance });
        });
        // #endregion services

        return {
          // #region number
          // La celda empieza a mostrar una fila: `cell` es el elemento donde escribir.
          bindCell(cell: HTMLElement, rowContext: RowContext<T>): void {
            cell.textContent = String(rowContext.viewIndex + 1);
            cells.set(cell, rowContext.sourceIndex);
            paint(cell, rowContext.sourceIndex);
            notify({ type: 'bind', instance, sourceIndex: rowContext.sourceIndex, viewIndex: rowContext.viewIndex });
          },
          // #endregion number
          // #region cleanup
          // La celda va a mostrar otra fila, o se retira: se quita el contenido anterior.
          unbindCell(cell: HTMLElement): void {
            cell.textContent = '';
            cell.classList.remove('row-number-selected');
            cells.delete(cell);
            notify({ type: 'unbind', instance });
          },
          // La columna se oculta o la grilla se libera. Ya no quedan celdas:
          // se da de baja la suscripción.
          destroy(): void {
            stopSelection();
            notify({ type: 'destroy', instance });
          },
          // #endregion cleanup
        };
      },
    },
  };
}
// #endregion definition
