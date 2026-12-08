import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { createRowNumberColumn } from '../../extensions/rowNumberColumn';
import { switchView } from './switchView';
import { checkbox, demoPage, element } from '../ui';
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
      'Seleccioná con clic, Ctrl+clic (Command+clic en Mac) y Shift+clic, o con las casillas. Con la celda actual en la columna de casillas, Space marca la fila y Shift+Space extiende hasta ella. La casilla del encabezado selecciona todo o limpia. La columna «#» numera las filas por su posición.',
    );
    const products = generateProductDataset(60);
    let multiSelect = true;
    let useSwitches = false;
    let api: GridApi<ProductRecord>;
    let stopSelection = (): void => {};
    cleanups.push(() => {
      stopSelection();
      api?.destroy();
    });
    const summary = element('span', { className: 'selection-summary' });

    // #region create
    // La selección simple o múltiple y las columnas se leen al crear la grilla:
    // cambiar cualquiera de las dos crea una grilla nueva.
    const create = (): void => {
      const columns: AnyColumnDefinition<ProductRecord>[] = [
        createSelectionCheckboxColumn<ProductRecord>(useSwitches ? { width: 56, checkboxView: switchView } : {}),
        createRowNumberColumn<ProductRecord>(),
        { header: 'ID', width: 60, wrapMode: 'none', valueAccessor: (product) => product.id },
        { header: 'Nombre', width: 220, valueAccessor: (product) => product.name },
        { header: 'Categoría', width: 170, wrapMode: 'none', valueAccessor: (product) => product.category },
        { header: 'Stock', width: 90, wrapMode: 'none', valueAccessor: (product) => product.stock },
      ];
      api = createGrid(page.gridArea, { dataset: products, columns, multiSelect });
      const show = (): void => {
        summary.textContent = `${api.selection.getCount()} de ${products.length} filas seleccionadas.`;
      };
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
