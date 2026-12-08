import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { ColumnDefinition, GridApi, SelectionChangeEvent } from 'kdatagrid-react';
import { products } from './products';
import type { Product } from './products';

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

// Las columnas se leen al crear la grilla. Declararlas fuera del componente
// deja claro que no cambian entre renders.
// #region columns
const columns: ColumnDefinition<Product>[] = [
  { header: 'Código', width: 90, wrapMode: 'none', valueAccessor: (product) => product.code },
  { header: 'Nombre', width: 240, valueAccessor: (product) => product.name },
  { header: 'Categoría', width: 130, valueAccessor: (product) => product.category },
  {
    header: 'Precio',
    width: 110,
    valueAccessor: (product) => product.price,
    displayFormatter: (value) => price.format(value as number),
  },
  { header: 'Stock', width: 80, valueAccessor: (product) => product.stock },
];
// #endregion columns

export function App(): JSX.Element {
  // #region component
  const apiRef = useRef<GridApi<Product>>(null);
  const [mounted, setMounted] = useState(true);
  const [status, setStatus] = useState('Hacé clic en una fila para seleccionarla.');

  const onSelectionChange = (event: SelectionChangeEvent<Product>): void => {
    const names = Array.from(event.current.sourceIndices(), (sourceIndex) => event.api.data.getRow(sourceIndex).name);
    setStatus(names.length === 0 ? 'Sin selección.' : `${names.length} seleccionado(s): ${names.join(', ')}`);
  };

  // La API se usa cuando hace falta, por ejemplo desde un botón.
  const selectFirstOutOfStock = (): void => {
    const api = apiRef.current;
    const sourceIndex = products.findIndex((product) => product.stock === 0);
    if (!api || sourceIndex === -1) return;
    api.selection.replace([sourceIndex]);
    api.viewport.ensureRowVisible(sourceIndex);
  };

  return (
    <div className="first-grid-example">
      <div className="first-grid">
        {mounted && <KDataGrid dataset={products} columns={columns} apiRef={apiRef} onSelectionChange={onSelectionChange} />}
      </div>
      <p className="first-grid-status" aria-live="polite">
        {status}
      </p>
      <div className="first-grid-actions">
        <button type="button" disabled={!mounted} onClick={selectFirstOutOfStock}>
          Ir al primero sin stock
        </button>
        <button
          type="button"
          onClick={() => {
            setMounted(!mounted);
            setStatus(mounted ? 'La grilla se desmontó.' : 'Hacé clic en una fila para seleccionarla.');
          }}
        >
          {mounted ? 'Desmontar la grilla' : 'Montarla de nuevo'}
        </button>
      </div>
    </div>
  );
  // #endregion component
}

export default App;
