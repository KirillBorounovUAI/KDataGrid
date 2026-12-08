import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition, GridApi, SelectionSnapshot } from 'kdatagrid-react';
import { sourceIndexColumn } from './index-columns';
import { restorePositions, restoreSelection, savePositions, saveSelection } from './selection-without-code';
import { describeReading, otherReadings, readings } from './readings';
import type { Reading } from './readings';
import './recipes.css';

const columns: AnyColumnDefinition<Reading>[] = [
  createSelectionCheckboxColumn<Reading>(),
  sourceIndexColumn<Reading>(),
  { header: 'Sensor', width: 110, wrapMode: 'none', valueAccessor: (row) => row.sensor },
  { header: 'Valor', width: 80, wrapMode: 'none', valueAccessor: (row) => row.value },
  { header: 'Hora', width: 80, wrapMode: 'none', sortable: false, valueAccessor: (row) => row.time },
];

export function SelectionWithoutCodeReact(): JSX.Element {
  const apiRef = useRef<GridApi<Reading>>(null);
  const [rows, setRows] = useState<Reading[]>(readings);
  const [selected, setSelected] = useState('ninguna');
  const [result, setResult] = useState('Seleccioná dos lecturas y guardá la selección.');
  // La copia de la selección y las posiciones son datos de la aplicación.
  const snapshot = useRef<SelectionSnapshot | null>(null);
  const positions = useRef<number[] | null>(null);

  const describeSelection = (api: GridApi<Reading>): string =>
    Array.from(api.selection.getSnapshot().sourceIndices(), (index) => `${index}: ${describeReading(api.data.getRow(index))}`).join(' · ') || 'ninguna';

  // #region connect
  // Con los mismos datos: guardar y restaurar la copia con la API.
  const save = (): void => {
    const api = apiRef.current;
    if (!api) return;
    snapshot.current = saveSelection(api);
    setResult(`Selección guardada con ${snapshot.current.count} fila(s).`);
  };
  const restore = (): void => {
    const api = apiRef.current;
    if (!api || !snapshot.current) return;
    const changed = restoreSelection(api, snapshot.current);
    setResult(
      changed
        ? 'La selección volvió a ser la guardada: replace devolvió true.'
        : 'replace devolvió false: la selección guardada ya no vale para estos datos, o ya era la selección actual.',
    );
  };

  // Al recargar: otro arreglo en `dataset` reemplaza los datos. Las posiciones
  // guardadas se aplican en onDatasetChange, cuando la grilla ya tiene los nuevos.
  const reload = (next: Reading[]): void => {
    if (apiRef.current) positions.current = savePositions(apiRef.current);
    setRows(next);
  };
  const onDatasetChange = (): void => {
    const api = apiRef.current;
    if (!api || !positions.current) return;
    const outcome = restorePositions(api, positions.current);
    positions.current = null;
    setResult(`Posiciones aplicadas: ${outcome.applied.join(', ') || 'ninguna'}. Omitidas: ${outcome.skipped.join(', ') || 'ninguna'}.`);
  };
  // #endregion connect

  return (
    <div className="recipe-demo">
      <div className="recipe-controls">
        <fieldset className="recipe-group">
          <legend>Con los mismos datos</legend>
          <button type="button" onClick={save}>
            Guardar la selección
          </button>
          <button type="button" onClick={() => apiRef.current?.selection.replace([apiRef.current.view.getSourceIndex(0)])}>
            Cambiar la selección
          </button>
          <button type="button" onClick={restore}>
            Restaurar la selección guardada
          </button>
        </fieldset>
        <fieldset className="recipe-group">
          <legend>Reemplazar los datos</legend>
          <button
            type="button"
            onClick={() => {
              positions.current = null;
              setRows(otherReadings);
              setResult('Datos reemplazados: la selección quedó vacía.');
            }}
          >
            Cargar otras lecturas
          </button>
          <button
            type="button"
            onClick={() => {
              positions.current = null;
              setRows(readings);
              setResult('Volvieron las lecturas originales, asignadas de nuevo.');
            }}
          >
            Volver a las lecturas originales
          </button>
        </fieldset>
        <fieldset className="recipe-group">
          <legend>Por posición</legend>
          <button type="button" onClick={() => reload(readings.slice())}>
            Recargar en el mismo orden
          </button>
          <button type="button" onClick={() => reload(readings.slice().reverse())}>
            Recargar en otro orden
          </button>
        </fieldset>
      </div>
      <div className="recipe-grid">
        <KDataGrid
          dataset={rows}
          columns={columns}
          apiRef={apiRef}
          onSelectionChange={(event) => setSelected(describeSelection(event.api))}
          onDatasetChange={onDatasetChange}
        />
      </div>
      <div className="recipe-panels">
        <section className="recipe-state" aria-live="polite">
          <p>Selección actual: {selected}</p>
          <p className="recipe-result">{result}</p>
        </section>
      </div>
    </div>
  );
}
