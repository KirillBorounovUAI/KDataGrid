import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { materialColumns } from './material-columns';
import '../themes/tema-material.css';
import './material.css';

export function mountMaterialGrid(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="material-frame"></div>
      <p class="material-status" aria-live="polite"></p>
      <h3 class="material-compare-title">Las mismas columnas sin el tema</h3>
      <div class="material-compare"></div>`;
    const frame = container.querySelector<HTMLElement>('.material-frame')!;
    const status = container.querySelector<HTMLElement>('.material-status')!;
    const compare = container.querySelector<HTMLElement>('.material-compare')!;

    // #region grid
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Product>;
    cleanups.push(() => api?.destroy());
    // La clase del tema va en `className`: queda en la raíz de la grilla.
    api = createGrid(frame, {
      dataset: products,
      columns: materialColumns(),
      className: 'tema-material',
      minRowHeight: 48,
    });
    // #endregion grid
    let plain: GridApi<Product>;
    cleanups.push(() => plain?.destroy());
    // Para comparar: los mismos datos y columnas, sin la clase.
    plain = createGrid(compare, { dataset: products, columns: materialColumns() });

    const show = (): void => {
      const count = api.selection.getCount();
      status.textContent = count === 0 ? 'Sin productos seleccionados.' : `${count} producto(s) seleccionado(s).`;
    };
    const stop = api.on('selectionChange', show);
    cleanups.push(stop);
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
