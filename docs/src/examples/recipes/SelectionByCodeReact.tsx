import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition, DatasetChangeEvent, GridApi } from 'kdatagrid-react';
import { sourceIndexColumn } from './index-columns';
import { captureSelectedKeys, indexByKey, restoreSelectedKeys } from './selection-by-code';
import { ORIGIN, START, TARGETS, codeOf } from './items';
import type { Item } from './items';
import './recipes.css';

const columns: AnyColumnDefinition<Item>[] = [
  createSelectionCheckboxColumn<Item>(),
  sourceIndexColumn<Item>(),
  { header: 'Código', width: 80, wrapMode: 'none', valueAccessor: (row) => row.code || '(sin código)' },
  { header: 'Nombre', width: 260, valueAccessor: (row) => row.name },
];

export function SelectionByCodeReact(): JSX.Element {
  const apiRef = useRef<GridApi<Item>>(null);
  const [rows, setRows] = useState<Item[]>(ORIGIN);
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState('Datos [A, B, C] con A y C seleccionados. Elegí un reemplazo.');
  // Códigos guardados justo antes de cambiar el prop `dataset`.
  const pendingCodes = useRef<string[] | null>(null);

  // #region connect
  // 1. Antes de reemplazar: guardar los códigos seleccionados y pasar los datos nuevos.
  const replaceWith = (next: Item[]): void => {
    if (apiRef.current) pendingCodes.current = captureSelectedKeys(apiRef.current, codeOf);
    setRows(next);
  };

  // 2. Cuando la grilla ya tiene los datos nuevos: buscar los códigos y seleccionarlos.
  const onDatasetChange = (event: DatasetChangeEvent<Item>): void => {
    const codes = pendingCodes.current;
    pendingCodes.current = null;
    if (codes === null) return;
    const outcome = restoreSelectedKeys(event.api, codes, indexByKey(event.current, codeOf));
    setResult(
      `Seleccionados: ${outcome.selected.join(', ') || 'ninguno'}. ` +
        `Códigos que ya no están: ${outcome.missing.join(', ') || 'ninguno'}. ` +
        `Códigos repetidos, sin seleccionar: ${outcome.ambiguous.join(', ') || 'ninguno'}.`,
    );
  };
  // #endregion connect

  const describe = (api: GridApi<Item>): string =>
    Array.from(api.selection.getSnapshot().sourceIndices(), (index) => `${api.data.getRow(index).code || '—'} (sourceIndex ${index})`).join(', ') || 'vacía';

  return (
    <div className="recipe-demo">
      <div className="recipe-controls">
        <fieldset className="recipe-group">
          <legend>Reemplazar los datos</legend>
          {TARGETS.map((target) => (
            <button key={target.label} type="button" onClick={() => replaceWith(target.rows)}>
              {target.label}
            </button>
          ))}
        </fieldset>
        <fieldset className="recipe-group">
          <legend>Datos de partida</legend>
          <button
            type="button"
            onClick={() => {
              pendingCodes.current = null;
              // Una copia nueva del arreglo vuelve a asignar los datos aunque ya fueran [A, B, C].
              setRows(ORIGIN.slice());
              setResult('Datos [A, B, C]. Seleccioná registros y elegí un reemplazo.');
            }}
          >
            Volver a [A, B, C]
          </button>
        </fieldset>
      </div>
      <div className="recipe-grid">
        <KDataGrid
          dataset={rows}
          columns={columns}
          apiRef={apiRef}
          onReady={(event) => {
            event.api.selection.replace(START);
          }}
          onSelectionChange={(event) => setSelected(describe(event.api))}
          onDatasetChange={onDatasetChange}
        />
      </div>
      <div className="recipe-panels">
        <section className="recipe-state" aria-live="polite">
          <p>Datos actuales: [{rows.map((row) => row.code || '—').join(', ')}]</p>
          <p>Selección: {selected || 'vacía'}</p>
          <p className="recipe-result">{result}</p>
        </section>
      </div>
    </div>
  );
}
