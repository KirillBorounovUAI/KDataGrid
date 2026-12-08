import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { SCHEMAS, SIZES, columnsFor, rowsFor, sizeLabel } from './datasets';
import type { SchemaId } from './datasets';
import { checkbox, demoPage, element, group, select } from '../ui';
import type { Checkbox } from '../ui';

/**
 * Un catálogo de 100.000 productos. Los controles muestran tres cambios
 * distintos: otra cantidad de filas (los mismos datos, reemplazados), otra
 * visibilidad de columnas (la misma grilla) y otro esquema (otra grilla).
 */
export function mountCatalog(container: HTMLElement): () => void {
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
      'Catálogo de 100.000 productos',
      'Desplazá con la rueda, la barra o el teclado. Hacé clic en un encabezado para ordenar, arrastrá su borde para cambiar el ancho (doble clic lo ajusta al contenido) y arrastrá el encabezado para reordenar. Los controles cambian la cantidad de filas, las columnas visibles y el tipo de registro.',
    );
    let schema: SchemaId = 'products';
    let size: number = SIZES[0];
    let api: GridApi<any>;
    let stopVisibility = (): void => {};
    let columnBoxes: Checkbox[] = [];
    cleanups.push(() => {
      stopVisibility();
      api?.destroy();
    });

    const timing = element('span', { className: 'kdg-demos-status' });
    // Tiempo hasta que el cambio se ve en pantalla: dos cuadros después de aplicarlo.
    const timed = (action: () => void): void => {
      const start = performance.now();
      action();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          timing.textContent = `Último cambio: ${(performance.now() - start).toFixed(1)} ms`;
        }),
      );
    };

    const columnsGroup = group('Columnas:', []);

    // #region create
    // Otro esquema es otra grilla: las columnas se fijan al crearla.
    const createForSchema = (): void => {
      api = createGrid(page.gridArea, { dataset: rowsFor(schema, size), columns: columnsFor(schema) });
      columnBoxes = columnsFor(schema).map((column, columnIndex) =>
        checkbox(column.header, true, (visible) => api.columns.setVisible(columnIndex, visible)),
      );
      // Las casillas siguen a la grilla, que es la que sabe qué columnas se ven.
      stopVisibility = api.on('columnVisibilityChange', (event) => {
        columnBoxes[event.columnIndex].input.checked = event.current;
      });
      columnsGroup.replaceChildren(columnsGroup.firstElementChild!, ...columnBoxes.map((box) => box.label));
    };
    // #endregion create

    // #region changes
    const sizeSelect = select(
      'Filas:',
      SIZES.map((value) => ({ value: String(value), label: sizeLabel(value) })),
      String(size),
      (value) =>
        timed(() => {
          size = Number(value);
          // Otros datos, las mismas columnas: se conservan ancho, orden y visibilidad.
          api.data.setDataset(rowsFor(schema, size));
        }),
    );
    const schemaSelect = select('Registro:', SCHEMAS, schema, (value) =>
      timed(() => {
        schema = value;
        stopVisibility();
        api.destroy();
        createForSchema();
      }),
    );
    // #endregion changes

    page.controls.append(sizeSelect.label, schemaSelect.label, columnsGroup, timing);
    timed(createForSchema);
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
