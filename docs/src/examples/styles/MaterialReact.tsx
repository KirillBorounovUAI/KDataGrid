import { useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import { products } from './products';
import { materialColumns } from './material-columns';
import '../themes/tema-material.css';
import './material.css';

const columns = materialColumns();

export function MaterialReact(): JSX.Element {
  const [count, setCount] = useState(0);

  return (
    <div>
      <div className="material-frame">
        {/* #region grid */}
        {/* La clase del tema va en `className`: queda en la raíz de la grilla. */}
        <KDataGrid
          dataset={products}
          columns={columns}
          className="tema-material"
          minRowHeight={48}
          onSelectionChange={(event) => setCount(event.current.count)}
        />
        {/* #endregion grid */}
      </div>
      <p className="material-status" aria-live="polite">
        {count === 0 ? 'Sin productos seleccionados.' : `${count} producto(s) seleccionado(s).`}
      </p>
      {/* Para comparar: los mismos datos y columnas, sin la clase. */}
      <h3 className="material-compare-title">Las mismas columnas sin el tema</h3>
      <div className="material-compare">
        <KDataGrid dataset={products} columns={columns} />
      </div>
    </div>
  );
}
