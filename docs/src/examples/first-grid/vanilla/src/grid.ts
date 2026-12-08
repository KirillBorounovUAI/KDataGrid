import { createGrid } from 'kdatagrid-core';
import type { ColumnDefinition, GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

// #region columns
const columns: ColumnDefinition<Product>[] = [
  { header: 'Código', width: 90, wrapMode: 'none', valueAccessor: (product) => product.code },
  { header: 'Nombre', width: 240, valueAccessor: (product) => product.name },
  { header: 'Categoría', width: 130, valueAccessor: (product) => product.category },
  {
    header: 'Precio',
    width: 110,
    valueAccessor: (product) => product.price,
    displayFormatter: (value) => price.format(value as number),
  },
  { header: 'Stock', width: 80, valueAccessor: (product) => product.stock },
];
// #endregion columns

/**
 * Monta la grilla dentro de `root` (el marcado de index.html) y devuelve la
 * función que la desmonta.
 */
export function mountFirstGrid(root: HTMLElement): () => void {
  const container = root.querySelector<HTMLElement>('.first-grid')!;
  const status = root.querySelector<HTMLElement>('.first-grid-status')!;
  const unmountButton = root.querySelector<HTMLButtonElement>('.first-grid-unmount')!;

  // #region unmount
  // Lo que el montaje va creando anota acá cómo liberarse. `unmount` lo libera
  // en orden inverso y una sola vez: llamarla de nuevo no hace nada.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
  };
  // #endregion unmount

  try {
    // #region mount
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Product>;
    cleanups.push(() => api?.destroy());
    api = createGrid(container, { dataset: products, columns });

    const stopListening = api.on('selectionChange', () => {
      const count = api.selection.getCount();
      const names = Array.from(api.selection.getSnapshot().sourceIndices(), (sourceIndex) => api.data.getRow(sourceIndex).name);
      status.textContent = count === 0 ? 'Sin selección.' : `${count} seleccionado(s): ${names.join(', ')}`;
    });
    cleanups.push(stopListening);
    // #endregion mount

    unmountButton.addEventListener('click', unmount);
    cleanups.push(() => {
      unmountButton.removeEventListener('click', unmount);
      unmountButton.disabled = true;
      status.textContent = 'La grilla se desmontó.';
    });
  } catch (error) {
    // Si un paso del montaje falla, se libera lo que ya se había creado.
    unmount();
    throw error;
  }
  return unmount;
}
