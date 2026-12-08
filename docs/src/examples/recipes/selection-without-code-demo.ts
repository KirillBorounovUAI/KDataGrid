import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi, SelectionSnapshot } from 'kdatagrid-core';
import { createRowNumberColumn } from '../extensions/rowNumberColumn';
import { sourceIndexColumn } from './index-columns';
import { restorePositions, restoreSelection, savePositions, saveSelection } from './selection-without-code';
import { describeReading, otherReadings, readings } from './readings';
import type { Reading } from './readings';
import { button, createLog, element, group } from './recipe-ui';
import './recipes.css';

const describe = describeReading;

export function mountSelectionWithoutCode(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const columns: AnyColumnDefinition<Reading>[] = [
      createSelectionCheckboxColumn<Reading>(),
      createRowNumberColumn<Reading>(),
      sourceIndexColumn<Reading>(),
      { header: 'Sensor', width: 110, wrapMode: 'none', valueAccessor: (row) => row.sensor },
      { header: 'Valor', width: 80, wrapMode: 'none', valueAccessor: (row) => row.value },
      { header: 'Hora', width: 80, wrapMode: 'none', sortable: false, valueAccessor: (row) => row.time },
    ];

    const controls = element('div', 'recipe-controls');
    const gridHost = element('div', 'recipe-grid');
    const panels = element('div', 'recipe-panels');
    const state = element('section', 'recipe-state');
    const log = createLog('Eventos');
    panels.append(state, log.root);
    container.append(controls, gridHost, panels);

    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Reading>;
    cleanups.push(() => api?.destroy());
    api = createGrid(gridHost, { dataset: readings, columns });
    let snapshot: SelectionSnapshot | null = null;
    let positions: number[] | null = null;
    let lastResult = 'Seleccioná dos lecturas y guardá la selección.';

    const selected = (): string =>
      Array.from(api.selection.getSnapshot().sourceIndices(), (index) => `${index}: ${describe(api.data.getRow(index))}`).join(' · ') || 'ninguna';

    const show = (): void => {
      state.replaceChildren(
        element('p', undefined, `Selección actual: ${selected()}`),
        element('p', undefined, `Selección guardada en memoria: ${snapshot ? `${snapshot.count} fila(s), índices ${Array.from(snapshot.sourceIndices()).join(', ')}` : 'ninguna'}`),
        element('p', undefined, `Posiciones guardadas (JSON): ${positions ? JSON.stringify(positions) : 'ninguna'}`),
        element('p', 'recipe-result', lastResult),
      );
    };

    const stopSelection = api.on('selectionChange', (event) => {
      log.write(`selectionChange ${event.previous.count} → ${event.current.count} (reason: ${event.reason})`);
      show();
    });
    const stopDataset = api.on('datasetChange', () => log.write('datasetChange: los datos se reemplazaron'));
    cleanups.push(stopSelection, stopDataset);

    const act = (message: string, run: () => void): (() => void) => () => {
      log.write(`— ${message}`);
      run();
      show();
    };

    controls.append(
      group(
        'Con los mismos datos',
        button('Guardar la selección', act('Guardar la selección', () => {
          snapshot = saveSelection(api);
          lastResult = `Selección guardada con ${snapshot.count} fila(s).`;
        })),
        button('Ordenar por valor / quitar el orden', act('Ordenar', () => {
          if (api.sorting.get().length > 0) api.sorting.clear();
          else api.sorting.set([{ columnIndex: 4, direction: 'desc' }]);
          lastResult = 'El orden cambió las posiciones; la selección es la misma.';
        })),
        button('Cambiar la selección', act('Cambiar la selección', () => {
          api.selection.replace([api.view.getSourceIndex(0)]);
          lastResult = 'Ahora está seleccionada sólo la primera fila de la vista.';
        })),
      ),
      group(
        'Restaurar',
        button('Restaurar la selección guardada', act('Restaurar la selección guardada', () => {
          if (!snapshot) {
            lastResult = 'Primero guardá la selección.';
            return;
          }
          const changed = restoreSelection(api, snapshot);
          lastResult = changed
            ? 'La selección volvió a ser la guardada: replace devolvió true.'
            : 'replace devolvió false: la selección guardada ya no vale para estos datos, o ya era la selección actual.';
        })),
      ),
      group(
        'Reemplazar los datos',
        button('Cargar otras lecturas', act('setDataset(otras lecturas)', () => {
          api.data.setDataset(otherReadings);
          lastResult = 'Datos reemplazados: la selección quedó vacía.';
        })),
        button('Volver a asignar los mismos datos', act('setDataset(los mismos datos)', () => {
          api.data.setDataset(api.data.getDataset());
          lastResult = 'Son los mismos datos, pero se asignaron de nuevo: la selección guardada antes ya no se puede restaurar.';
        })),
        button('Seleccionar la fila 1', act('Seleccionar la fila 1', () => {
          if (api.data.getRowCount() > 1) api.selection.replace([1]);
          lastResult = 'Quedó seleccionada la fila 1 de los datos actuales.';
        })),
        button('Volver a las lecturas originales', act('setDataset(lecturas)', () => {
          api.data.setDataset(readings);
          lastResult = 'Volvieron las lecturas originales, asignadas de nuevo.';
        })),
      ),
      group(
        'Por posición',
        button('Guardar posiciones', act('Guardar posiciones', () => {
          positions = savePositions(api);
          lastResult = `Posiciones guardadas: ${JSON.stringify(positions)}.`;
        })),
        button('Recargar en el mismo orden', act('Recarga en el mismo orden', () => reload(readings.slice()))),
        button('Recargar en otro orden', act('Recarga en orden inverso', () => reload(readings.slice().reverse()))),
        button('Recargar con menos filas', act('Recarga con 5 filas', () => reload(readings.slice(0, 5)))),
      ),
    );

    function reload(rows: Reading[]): void {
      api.data.setDataset(rows);
      if (!positions) {
        lastResult = 'Recargado. No había posiciones guardadas.';
        return;
      }
      const result = restorePositions(api, positions);
      const records = result.applied.map((index) => `${index}: ${describe(rows[index])}`).join(' · ') || 'ninguno';
      lastResult = `Posiciones aplicadas: ${records}. Omitidas: ${result.skipped.length ? result.skipped.join(', ') : 'ninguna'}.`;
    }

    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
