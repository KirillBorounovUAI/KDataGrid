import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { productColumns } from './columns';
import '../themes/tema-arena.css';
import './theme-scope.css';

/** Dos grillas con los mismos datos: sólo la primera recibe la clase del tema. */
export function mountThemeScope(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="theme-scope">
        <div>
          <h3>Con la clase tema-arena</h3>
          <div class="theme-scope-grid" data-grid="themed"></div>
        </div>
        <div>
          <h3>Sin clase de tema</h3>
          <div class="theme-scope-grid" data-grid="plain"></div>
        </div>
      </div>`;
    const themedHost = container.querySelector<HTMLElement>('[data-grid="themed"]')!;
    const plainHost = container.querySelector<HTMLElement>('[data-grid="plain"]')!;

    // #region grids
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let themed: GridApi<Product>;
    cleanups.push(() => themed?.destroy());
    themed = createGrid(themedHost, { dataset: products, columns: productColumns(), className: 'tema-arena' });
    let plain: GridApi<Product>;
    cleanups.push(() => plain?.destroy());
    plain = createGrid(plainHost, { dataset: products, columns: productColumns() });
    // #endregion grids
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
