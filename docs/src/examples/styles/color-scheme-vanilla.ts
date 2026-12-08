import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { rowStyle, schemeColumns } from './color-scheme-columns';
import './color-scheme.css';

/** Una aplicación con selector de tema y dos grillas que lo siguen sin que nadie las llame. */
export function mountColorScheme(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="app" data-esquema="pagina">
        <div class="app-barra">
          <strong>Inventario</strong>
          <label>Tema de la aplicación
            <select data-control="scheme">
              <option value="pagina">Como la página</option>
              <option value="claro">Claro</option>
              <option value="oscuro">Oscuro</option>
            </select>
          </label>
        </div>
        <div class="app-grillas">
          <div>
            <h3>Sin clase de tema</h3>
            <div class="app-grilla" data-grid="plain"></div>
          </div>
          <div>
            <h3>Con los colores de la aplicación</h3>
            <div class="app-grilla" data-grid="tokens"></div>
          </div>
        </div>
        <p class="app-estado" aria-live="polite"></p>
      </div>`;
    const app = container.querySelector<HTMLElement>('.app')!;
    const scheme = container.querySelector<HTMLSelectElement>('[data-control="scheme"]')!;
    const status = container.querySelector<HTMLElement>('.app-estado')!;
    const plainHost = container.querySelector<HTMLElement>('[data-grid="plain"]')!;
    const tokensHost = container.querySelector<HTMLElement>('[data-grid="tokens"]')!;
    const columns = (): AnyColumnDefinition<Product>[] => [createSelectionCheckboxColumn<Product>(), ...schemeColumns()];

    // #region grids
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let plain: GridApi<Product>;
    cleanups.push(() => plain?.destroy());
    // Ninguna de las dos grillas recibe una opción de tema claro u oscuro.
    plain = createGrid(plainHost, { dataset: products, columns: columns(), rowStyle });
    let themed: GridApi<Product>;
    cleanups.push(() => themed?.destroy());
    themed = createGrid(tokensHost, { dataset: products, columns: columns(), rowStyle, className: 'grilla-app' });
    // #endregion grids

    // #region switch
    // El selector cambia un atributo de la aplicación. El CSS decide el esquema
    // de color y las grillas lo siguen: no hay ninguna llamada a su API.
    const onScheme = (): void => {
      app.dataset.esquema = scheme.value;
    };
    scheme.addEventListener('change', onScheme);
    // #endregion switch
    cleanups.push(() => scheme.removeEventListener('change', onScheme));

    const show = (): void => {
      const count = plain.selection.getCount() + themed.selection.getCount();
      status.textContent = `${count} fila(s) seleccionada(s) entre las dos grillas. Al cambiar el tema se conservan: las grillas son las mismas.`;
    };
    const stops = [plain.on('selectionChange', show), themed.on('selectionChange', show)];
    cleanups.push(...stops);
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
