import { createGrid } from 'kdatagrid-core';
import type { ColumnDefinition, GridApi, Renderer } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { descriptionColumn, idColumn, nameColumn, photoColumn, priceColumn, ratingColumn, skuColumn, stockColumn } from './renderers';
import { checkbox, demoPage } from '../ui';

// #region counter
/**
 * Un botón que cuenta sus clics. Con `lifetime: 'logicalCell'` el contenido se
 * conserva mientras la celda siga mostrando la misma fila y esa fila siga en
 * la página: cambiar anchos, reordenar columnas o desplazar un poco no lo
 * reinicia. La función que devuelve `render` se llama una vez, cuando la grilla
 * retira el contenido.
 */
const counterRenderer: Renderer<ProductRecord> = {
  lifetime: 'logicalCell',
  render(host) {
    let clicks = 0;
    const control = document.createElement('button');
    control.type = 'button';
    const show = (): void => {
      control.textContent = clicks === 0 ? 'Sumar' : `Sumar (${clicks})`;
    };
    const onClick = (): void => {
      clicks += 1;
      show();
    };
    control.addEventListener('click', onClick);
    show();
    host.replaceChildren(control);
    return () => {
      control.removeEventListener('click', onClick);
      control.remove();
    };
  },
};

const counterColumn: ColumnDefinition<ProductRecord> = {
  header: 'Contador',
  width: 130,
  minWidth: 110,
  wrapMode: 'none',
  sortable: false,
  valueAccessor: (product) => product.id,
  renderer: counterRenderer,
};
// #endregion counter

const STOCK_COLUMN = 5;

export function mountRenderers(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const page = demoPage(
      container,
      'Imágenes, enlaces y controles en las celdas',
      'Foto y SKU usan los renderers incorporados de imagen y de enlace. Precio, Stock y Valoración usan renderers propios. Contador es un botón con estado: sumá clics y desplazá un poco, cambiá un ancho u ocultá Stock; el valor se conserva mientras la fila siga en la página. Al ordenar, las celdas se crean de nuevo.',
    );
    // #region grid
    const columns: ColumnDefinition<ProductRecord>[] = [
      idColumn,
      photoColumn,
      nameColumn,
      priceColumn,
      counterColumn,
      stockColumn,
      ratingColumn,
      skuColumn,
      descriptionColumn,
    ];
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<ProductRecord>;
    cleanups.push(() => api?.destroy());
    api = createGrid(page.gridArea, { dataset: generateProductDataset(100000), columns });
    // #endregion grid

    page.controls.append(checkbox('Mostrar la columna Stock', true, (visible) => api.columns.setVisible(STOCK_COLUMN, visible)).label);
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
