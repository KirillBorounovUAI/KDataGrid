import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { createRowNumberColumn } from '../../extensions/rowNumberColumn';
import { switchView } from './switchView';
import { checkbox, demoPage, element, select } from '../ui';
import './selection.css';

export function mountSelection(container: HTMLElement): () => void {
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
      'Selección y columna de checkbox',
      'Desplazate a la derecha y usá las casillas fijas. Probá con dos filas o ninguna para ver el relleno. Seleccioná con clic, Ctrl+clic (Command+clic en Mac) y Shift+clic, o con las casillas. Con la celda actual en la columna de casillas, Space marca la fila y Shift+Space extiende hasta ella. La casilla del encabezado selecciona todo o limpia. La columna «#» numera las filas por su posición.',
    );
    const products = generateProductDataset(60);
    let rows = products;
    let multiSelect = true;
    let useSwitches = false;
    let api: GridApi<ProductRecord>;
    let stopSelection = (): void => {};
    cleanups.push(() => {
      stopSelection();
      api?.destroy();
    });
    const summary = element('span', { className: 'selection-summary' });

    const show = (): void => {
      summary.textContent = `${api.selection.getCount()} de ${rows.length} filas seleccionadas.`;
    };

    // #region create
    // La selección simple o múltiple y las columnas se leen al crear la grilla:
    // cambiar cualquiera de las dos crea una grilla nueva.
    const create = (): void => {
      const columns: AnyColumnDefinition<ProductRecord>[] = [
        createSelectionCheckboxColumn<ProductRecord>({
          frozen: true,
          ...(useSwitches ? { width: 56, checkboxView: switchView } : {}),
        }),
        createRowNumberColumn<ProductRecord>(),
        { header: 'ID', width: 60, wrapMode: 'none', valueAccessor: (product) => product.id },
        { header: 'Nombre', width: 220, valueAccessor: (product) => product.name },
        { header: 'Categoría', width: 170, wrapMode: 'none', valueAccessor: (product) => product.category },
        { header: 'Stock', width: 90, wrapMode: 'none', valueAccessor: (product) => product.stock },
        { header: 'Descripción', width: 420, valueAccessor: (product) => product.description },
        { header: 'SKU', width: 180, valueAccessor: (product) => product.sku },
      ];
      api = createGrid(page.gridArea, { dataset: rows, columns, multiSelect, emptyArea: 'rows' });
      stopSelection = api.on('selectionChange', show);
      show();
    };
    // #endregion create

    const recreate = (): void => {
      stopSelection();
      api.destroy();
      create();
    };

    page.controls.append(
      select('Filas ', ['60', '2', '0'].map(value => ({ value, label: value })), '60', value => {
        rows = products.slice(0, Number(value));
        api.data.setDataset(rows);
        show();
      }).label,
      checkbox('Selección múltiple (crea la grilla de nuevo)', multiSelect, (checked) => {
        multiSelect = checked;
        recreate();
      }).label,
      checkbox('Interruptores en lugar de casillas (crea la grilla de nuevo)', useSwitches, (checked) => {
        useSwitches = checked;
        recreate();
      }).label,
      summary,
    );
    create();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
