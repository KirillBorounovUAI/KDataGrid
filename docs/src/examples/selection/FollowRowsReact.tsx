import { useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-react';
import { catalog, catalogColumns } from './catalog';
import type { CatalogProduct } from './catalog';
import { describeSelection, sortByName } from './identity';
import type { SelectedRow } from './identity';
import './follow-rows.css';

// checkbox (columnIndex 0), código (1), nombre (2), categoría (3), precio (4)
const NAME_COLUMN = 2;

/** La misma consigna que la versión Vanilla, con `<KDataGrid>`. */
export function FollowRowsReact(): JSX.Element {
  // #region grid
  const columns = useMemo<AnyColumnDefinition<CatalogProduct>[]>(
    () => [createSelectionCheckboxColumn<CatalogProduct>(), ...catalogColumns()],
    [],
  );
  const apiRef = useRef<GridApi<CatalogProduct>>(null);
  const [rows, setRows] = useState<SelectedRow[]>([]);
  const [beforeSort, setBeforeSort] = useState(new Map<string, number | null>());
  const [sorted, setSorted] = useState(false);
  // #endregion grid

  return (
    <div className="follow-rows">
      <div className="follow-rows-toolbar">
        <button
          type="button"
          aria-pressed={sorted}
          onClick={() => apiRef.current && sortByName(apiRef.current, NAME_COLUMN, !sorted)}
        >
          {sorted ? 'Quitar el orden' : 'Ordenar por nombre'}
        </button>
        También podés hacer clic en el header «Nombre».
      </div>
      <div className="follow-rows-grid">
        {/* #region events */}
        <KDataGrid
          dataset={catalog}
          columns={columns}
          apiRef={apiRef}
          onSelectionChange={(event) => setRows(describeSelection(event.api))}
          onSortChange={(event) => {
            setBeforeSort(new Map(rows.map((row) => [row.code, row.viewIndex])));
            setRows(describeSelection(event.api));
            setSorted(event.current.length > 0);
          }}
        />
        {/* #endregion events */}
      </div>
      <div className="follow-rows-panel" aria-live="polite">
        {rows.length === 0 ? (
          'Sin selección. Tildá dos productos.'
        ) : (
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>sourceIndex</th>
                <th>viewIndex</th>
                <th>Antes de ordenar</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const before = beforeSort.get(row.code);
                const moved = before !== undefined && before !== row.viewIndex;
                return (
                  <tr key={row.code} data-code={row.code}>
                    <td>{row.code}</td>
                    <td>{row.name}</td>
                    <td>{row.sourceIndex}</td>
                    <td className={moved ? 'follow-rows-moved' : undefined}>{row.viewIndex}</td>
                    <td>{before === undefined ? '—' : before}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
