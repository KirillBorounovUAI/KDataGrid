import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { productColumns } from './columns';
import { EXAMPLE_THEMES } from '../themes';
import '../themes/tema-basico.css';
import '../themes/tema-material.css';
import '../themes/tema-moderno.css';
import '../themes/tema-compacto.css';
import '../themes/tema-arena.css';
import '../themes/tema-contraste.css';
import './theme-gallery.css';

/** Cada tema de ejemplo en una región clara y en una oscura de la misma página. */
export function mountThemeGallery(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="theme-gallery">
        <label class="theme-gallery-choice">Tema
          <select data-control="theme">
            ${EXAMPLE_THEMES.map((theme) => `<option value="${theme.id}">${theme.label}</option>`).join('')}
          </select>
        </label>
        <p class="theme-gallery-summary" aria-live="polite"></p>
        <div class="theme-gallery-regions">
          <section class="theme-gallery-region esquema-claro">
            <h3>En una región clara</h3>
            <div class="theme-gallery-grid" data-grid="light"></div>
          </section>
          <section class="theme-gallery-region esquema-oscuro">
            <h3>En una región oscura</h3>
            <div class="theme-gallery-grid" data-grid="dark"></div>
          </section>
        </div>
      </div>`;
    const choice = container.querySelector<HTMLSelectElement>('[data-control="theme"]')!;
    const summary = container.querySelector<HTMLElement>('.theme-gallery-summary')!;
    const hosts = [...container.querySelectorAll<HTMLElement>('.theme-gallery-grid')];
    const columns = (): AnyColumnDefinition<Product>[] => [createSelectionCheckboxColumn<Product>(), ...productColumns()];
    // Las grillas que existen. Cada una entra en la lista en el mismo paso en
    // que se crea: si falla la preparación de la siguiente, las anteriores ya
    // están anotadas y este montaje las destruye.
    const grids: GridApi<Product>[] = [];
    const destroyGrids = (): void => {
      while (grids.length > 0) grids.pop()!.destroy();
    };
    cleanups.push(destroyGrids);

    // #region grids
    // `className` se lee al crear la grilla: para mostrar otro tema se crean
    // otras. Las dos reciben la misma clase; el esquema lo pone cada región.
    const show = (): void => {
      const theme = EXAMPLE_THEMES.find((item) => item.id === choice.value)!;
      destroyGrids();
      for (const host of hosts) {
        grids.push(createGrid(host, { dataset: products, columns: columns(), className: theme.className }));
      }
      for (const grid of grids) {
        // Una selección y una celda actual, para ver esos estados en cada tema.
        grid.selection.select([1, 2]);
        grid.navigation.setCurrentCell({ sourceIndex: 3, columnIndex: 2 });
      }
      summary.textContent = `${theme.summary} Clase: ${theme.className}. Hoja: ${theme.file}.`;
    };
    // #endregion grids
    choice.addEventListener('change', show);
    cleanups.push(() => choice.removeEventListener('change', show));
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
