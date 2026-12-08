import { useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-react';
import { catalog, catalogColumns } from '../selection/catalog';
import type { CatalogProduct } from '../selection/catalog';
import { sortByName } from '../selection/identity';
import { createRowNumberColumn } from './rowNumberColumn';
import { countStep, describeCounters, emptyCounters } from './lifecycleCounters';
import './row-number.css';

// «#» (columnIndex 0), código (1), nombre (2), categoría (3), precio (4)
const NAME_COLUMN = 2;

/** La misma definición de la columna «#» dentro de `<KDataGrid>`. */
export function RowNumbersReact(): JSX.Element {
  const [counters, setCounters] = useState(emptyCounters);
  const [mounted, setMounted] = useState(true);
  // #region insert
  // La columna «#» es un elemento más del arreglo de columnas.
  const columns = useMemo<AnyColumnDefinition<CatalogProduct>[]>(
    () => [
      createRowNumberColumn<CatalogProduct>({ onLifecycle: (step) => setCounters((value) => countStep(value, step)) }),
      ...catalogColumns(),
    ],
    [],
  );
  const apiRef = useRef<GridApi<CatalogProduct>>(null);
  // #endregion insert

  const run = (action: (api: GridApi<CatalogProduct>) => void) => () => {
    if (apiRef.current) action(apiRef.current);
  };

  return (
    <div className="row-number-demo">
      <div className="row-number-toolbar">
        <button type="button" onClick={run((api) => sortByName(api, NAME_COLUMN, api.sorting.get().length === 0))}>
          Ordenar por nombre / quitar el orden
        </button>
        <button type="button" onClick={run((api) => api.viewport.scrollRows(5))}>
          Desplazar 5 filas
        </button>
        <button type="button" onClick={run((api) => api.viewport.scrollRows(-catalog.length))}>
          Volver arriba
        </button>
        <button type="button" onClick={run((api) => api.columns.setVisible(0, !api.columns.isVisible(0)))}>
          Ocultar o mostrar «#»
        </button>
        <button type="button" onClick={() => setMounted(!mounted)}>
          Desmontar o montar la grilla
        </button>
      </div>
      <div className="row-number-grid">{mounted && <KDataGrid dataset={catalog} columns={columns} apiRef={apiRef} />}</div>
      <ul className="row-number-counters" aria-live="polite">
        {describeCounters(counters).map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </div>
  );
}
