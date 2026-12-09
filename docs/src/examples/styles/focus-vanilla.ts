import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { productColumns } from './columns';
import './focus.css';

/** La segunda grilla indica el foco de teclado en la celda actual. */
export function mountFocusRecipe(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="focus-recipe">
        <div>
          <h3>Contorno predeterminado</h3>
          <div class="focus-recipe-grid" data-grid="default"></div>
        </div>
        <div>
          <h3>Contorno de celda al usar el teclado</h3>
          <div class="focus-recipe-grid" data-grid="custom"></div>
        </div>
      </div>
      <p class="focus-recipe-status" aria-live="polite"></p>`;
    const defaultHost = container.querySelector<HTMLElement>('[data-grid="default"]')!;
    const customHost = container.querySelector<HTMLElement>('[data-grid="custom"]')!;
    const status = container.querySelector<HTMLElement>('.focus-recipe-status')!;

    // #region grids
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let standard: GridApi<Product>;
    cleanups.push(() => standard?.destroy());
    standard = createGrid(defaultHost, { dataset: products, columns: productColumns() });
    let custom: GridApi<Product>;
    cleanups.push(() => custom?.destroy());
    custom = createGrid(customHost, {
      dataset: products, columns: productColumns(), className: 'foco-personalizado',
      currentCellIndicator: 'keyboard', currentRowIndicator: 'auto',
    });
    // #endregion grids

    // El texto muestra qué grilla tiene el foco del teclado y cuál es su celda actual.
    const describe = (): void => {
      const focused = defaultHost.contains(document.activeElement) ? standard : customHost.contains(document.activeElement) ? custom : null;
      const cell = focused?.navigation.getCurrentCell();
      const name = focused === standard ? 'la grilla de la izquierda' : 'la grilla de la derecha';
      status.textContent = focused
        ? `El foco está en ${name}. Celda actual: ${cell ? `${products[cell.sourceIndex].name}, columna ${cell.columnIndex}` : 'ninguna'}.`
        : 'El foco no está en ninguna de las dos grillas.';
    };
    const stops = [standard.on('currentCellChange', describe), custom.on('currentCellChange', describe)];
    container.addEventListener('focusin', describe);
    container.addEventListener('focusout', describe);
    cleanups.push(() => {
      container.removeEventListener('focusin', describe);
      container.removeEventListener('focusout', describe);
      for (const stop of stops) stop();
    });
    describe();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
