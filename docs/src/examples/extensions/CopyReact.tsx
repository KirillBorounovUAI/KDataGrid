import { useEffect, useRef } from 'react';
import { KDataGrid, createSelectionCheckboxColumn, type GridApi } from 'kdatagrid-react';
import { catalog, catalogColumns, type CatalogProduct } from '../selection/catalog';
import { enableCopy } from './copySelection';

const columns = [...catalogColumns(), createSelectionCheckboxColumn<CatalogProduct>()];

export function CopyReact() {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<GridApi<CatalogProduct>>(null);
  useEffect(() => enableCopy(host.current!, api.current!, (row, column, display) =>
    column === 3 ? String(row.price) : String(display ?? '')), []);
  return (
    <div ref={host} style={{ height: 245 }}>
      <KDataGrid apiRef={api} dataset={catalog} columns={columns} />
    </div>
  );
}
