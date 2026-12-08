import { createGrid } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { catalog, catalogColumns } from '../selection/catalog';
import type { CatalogProduct } from '../selection/catalog';
import { sortByName } from '../selection/identity';
import { createRowNumberColumn } from './rowNumberColumn';
import { countStep, describeCounters, emptyCounters } from './lifecycleCounters';
import './row-number.css';

// «#» (columnIndex 0), código (1), nombre (2), categoría (3), precio (4)
const NAME_COLUMN = 2;

/** La columna «#» junto a las columnas de datos, con Vanilla. */
export function mountRowNumbers(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const toolbar = document.createElement('div');
    toolbar.className = 'row-number-toolbar';
    const gridHost = document.createElement('div');
    gridHost.className = 'row-number-grid';
    const list = document.createElement('ul');
    list.className = 'row-number-counters';
    list.setAttribute('aria-live', 'polite');
    container.append(toolbar, gridHost, list);

    let counters = emptyCounters();
    const show = (): void => list.replaceChildren(...describeCounters(counters).map((text) => Object.assign(document.createElement('li'), { textContent: text })));

    // #region insert
    // La columna «#» es un elemento más del arreglo de columnas.
    const columns: AnyColumnDefinition<CatalogProduct>[] = [
      createRowNumberColumn<CatalogProduct>({
        onLifecycle: (step) => {
          counters = countStep(counters, step);
          show();
        },
      }),
      ...catalogColumns(),
    ];
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<CatalogProduct> | null = null;
    cleanups.push(() => api?.destroy());
    api = createGrid(gridHost, { dataset: catalog, columns });
    // #endregion insert

    const withGrid = (action: (grid: GridApi<CatalogProduct>) => void) => (): void => {
      if (api) action(api);
    };
    const actions: [string, () => void][] = [
      ['Ordenar por nombre / quitar el orden', withGrid((grid) => sortByName(grid, NAME_COLUMN, grid.sorting.get().length === 0))],
      ['Desplazar 5 filas', withGrid((grid) => grid.viewport.scrollRows(5))],
      ['Volver arriba', withGrid((grid) => grid.viewport.scrollRows(-catalog.length))],
      ['Ocultar o mostrar «#»', withGrid((grid) => grid.columns.setVisible(0, !grid.columns.isVisible(0)))],
      [
        'Desmontar o montar la grilla',
        () => {
          if (api) {
            api.destroy();
            api = null;
          } else {
            api = createGrid(gridHost, { dataset: catalog, columns });
          }
        },
      ],
    ];
    for (const [label, run] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', run);
      toolbar.append(button);
    }
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
