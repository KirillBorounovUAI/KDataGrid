import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { catalog, catalogColumns } from './catalog';
import type { CatalogProduct } from './catalog';
import { describeSelection, sortByName } from './identity';
import type { SelectedRow } from './identity';
import './follow-rows.css';

const NAME_COLUMN = 2;

/**
 * Consigna: seleccioná dos productos con su checkbox, mirá su código y su
 * posición, ordená por nombre y volvé a mirarlos. Siguen seleccionados y al
 * menos uno cambió de lugar.
 */
export function mountFollowRows(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const toolbar = document.createElement('div');
    toolbar.className = 'follow-rows-toolbar';
    const sortButton = document.createElement('button');
    sortButton.type = 'button';
    sortButton.textContent = 'Ordenar por nombre';
    sortButton.setAttribute('aria-pressed', 'false');
    toolbar.append(sortButton, 'También podés hacer clic en el header «Nombre».');
    const gridHost = document.createElement('div');
    gridHost.className = 'follow-rows-grid';
    const panel = document.createElement('div');
    panel.className = 'follow-rows-panel';
    panel.setAttribute('aria-live', 'polite');
    container.append(toolbar, gridHost, panel);

    // #region grid
    // checkbox (columnIndex 0), código (1), nombre (2), categoría (3), precio (4)
    const columns: AnyColumnDefinition<CatalogProduct>[] = [
      createSelectionCheckboxColumn<CatalogProduct>(),
      ...catalogColumns(),
    ];
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<CatalogProduct>;
    cleanups.push(() => api?.destroy());
    api = createGrid(gridHost, { dataset: catalog, columns });
    // #endregion grid

    // Posiciones que mostró el panel antes del último cambio de orden.
    let shown = new Map<string, number | null>();
    let beforeSort = new Map<string, number | null>();
    const render = (): void => {
      const rows = describeSelection(api);
      renderPanel(panel, rows, beforeSort);
      shown = new Map(rows.map((row) => [row.code, row.viewIndex]));
      const sorted = api.sorting.get().length > 0;
      sortButton.setAttribute('aria-pressed', String(sorted));
      sortButton.textContent = sorted ? 'Quitar el orden' : 'Ordenar por nombre';
    };

    // #region events
    const stopSelection = api.on('selectionChange', render);
    const stopSort = api.on('sortChange', () => {
      beforeSort = shown;
      render();
    });
    // #endregion events
    const onSortClick = (): void => sortByName(api, NAME_COLUMN, api.sorting.get().length === 0);
    sortButton.addEventListener('click', onSortClick);
    cleanups.push(() => {
      sortButton.removeEventListener('click', onSortClick);
      stopSelection();
      stopSort();
    });
    render();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}

function renderPanel(panel: HTMLElement, rows: SelectedRow[], beforeSort: Map<string, number | null>): void {
  if (rows.length === 0) {
    panel.textContent = 'Sin selección. Tildá dos productos.';
    return;
  }
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const label of ['Código', 'Nombre', 'sourceIndex', 'viewIndex', 'Antes de ordenar']) {
    const th = document.createElement('th');
    th.textContent = label;
    head.append(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    tr.dataset.code = row.code;
    const before = beforeSort.get(row.code);
    const moved = before !== undefined && before !== row.viewIndex;
    const cells = [row.code, row.name, String(row.sourceIndex), String(row.viewIndex), before === undefined ? '—' : String(before)];
    cells.forEach((text, index) => {
      const td = tr.insertCell();
      td.textContent = text;
      if (index === 3 && moved) td.className = 'follow-rows-moved';
    });
  }
  panel.replaceChildren(table);
}
