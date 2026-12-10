import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition } from 'kdatagrid-react';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { createRowNumberColumn } from '../../extensions/rowNumberColumn';
import { switchView } from './switchView';
import './selection.css';

export function SelectionReact(): JSX.Element {
  const [multiSelect, setMultiSelect] = useState(true);
  const [useSwitches, setUseSwitches] = useState(false);
  const [count, setCount] = useState(0);
  const [size, setSize] = useState(60);
  const products = useMemo(() => generateProductDataset(size), [size]);

  // #region columns
  const columns = useMemo<AnyColumnDefinition<ProductRecord>[]>(
    () => [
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
    ],
    [useSwitches],
  );
  // #endregion columns

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Selección y columna de checkbox</h2>
        <p>
          Desplazate a la derecha y usá las casillas fijas. Probá con dos filas o ninguna para ver el relleno. Seleccioná con clic, Ctrl+clic (Command+clic en Mac) y Shift+clic, o con las casillas. Con la celda actual en la columna de casillas,
          Space marca la fila y Shift+Space extiende hasta ella. La casilla del encabezado selecciona todo o limpia. La
          columna «#» numera las filas por su posición.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <label>
          Filas{' '}
          <select value={size} onChange={event => setSize(Number(event.target.value))}>
            <option>60</option>
            <option>2</option>
            <option>0</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={multiSelect}
            onChange={(event) => {
              setMultiSelect(event.target.checked);
              setCount(0);
            }}
          />
          Selección múltiple (monta otra grilla)
        </label>
        <label>
          <input
            type="checkbox"
            checked={useSwitches}
            onChange={(event) => {
              setUseSwitches(event.target.checked);
              setCount(0);
            }}
          />
          Interruptores en lugar de casillas (monta otra grilla)
        </label>
        <span className="selection-summary">
          {count} de {products.length} filas seleccionadas.
        </span>
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          {/* #region grid */}
          {/* `multiSelect` y las columnas se leen al montar: otra `key` monta otra grilla. */}
          <KDataGrid
            key={`${multiSelect}-${useSwitches}`}
            dataset={products}
            emptyArea="rows"
            columns={columns}
            multiSelect={multiSelect}
            onSelectionChange={(event) => setCount(event.current.count)}
          />
          {/* #endregion grid */}
        </div>
      </div>
    </div>
  );
}
