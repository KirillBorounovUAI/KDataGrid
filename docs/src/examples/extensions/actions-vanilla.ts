import { createGrid } from 'kdatagrid-core';
import { catalog } from '../selection/catalog';
import { actionColumns, describe } from './catalogActions';
import './actions.css';

export function mountActions(container: HTMLElement): () => void {
  const detail = document.createElement('p');
  detail.setAttribute('aria-live', 'polite');
  detail.textContent = 'Elegí «Ver detalle» para consultar una ficha.';
  const host = document.createElement('div');
  host.className = 'catalog-actions';
  container.append(detail, host);
  const columns = actionColumns(product => { detail.textContent = describe(product); });
  try {
    const grid = createGrid(host, { dataset: catalog, columns });
    return () => {
      grid.destroy();
      container.replaceChildren();
    };
  } catch (error) {
    container.replaceChildren();
    throw error;
  }
}
