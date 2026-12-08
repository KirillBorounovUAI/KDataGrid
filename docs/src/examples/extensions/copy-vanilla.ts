import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import { catalog, catalogColumns } from '../selection/catalog';
import { enableCopy } from './copySelection';

export function mountCopy(container: HTMLElement): () => void {
  const host = document.createElement('div');
  host.style.height = '245px';
  container.append(host);
  const api = createGrid(host, {
    dataset: catalog,
    columns: [...catalogColumns(), createSelectionCheckboxColumn()],
  });
  // Para operar con el precio en la planilla, copiar el número sin el símbolo de moneda.
  const detach = enableCopy(host, api, (row, column, display) =>
    column === 3 ? String(row.price) : String(display ?? ''));
  return () => {
    detach();
    api.destroy();
    host.remove();
  };
}
