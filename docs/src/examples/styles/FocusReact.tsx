import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { GridApi } from 'kdatagrid-react';
import { products } from './products';
import type { Product } from './products';
import { productColumns } from './columns';
import './focus.css';

const columns = productColumns();

/** La segunda grilla indica el foco de teclado en la celda actual. */
export function FocusReact(): JSX.Element {
  const standardRef = useRef<GridApi<Product>>(null);
  const customRef = useRef<GridApi<Product>>(null);
  const defaultHost = useRef<HTMLDivElement>(null);
  const customHost = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('El foco no está en ninguna de las dos grillas.');

  // El texto muestra qué grilla tiene el foco del teclado y cuál es su celda actual.
  const describe = (): void => {
    const onDefault = defaultHost.current?.contains(document.activeElement) ?? false;
    const onCustom = customHost.current?.contains(document.activeElement) ?? false;
    const api = onDefault ? standardRef.current : onCustom ? customRef.current : null;
    if (!api) {
      setStatus('El foco no está en ninguna de las dos grillas.');
      return;
    }
    const cell = api.navigation.getCurrentCell();
    const name = onDefault ? 'la grilla de la izquierda' : 'la grilla de la derecha';
    setStatus(`El foco está en ${name}. Celda actual: ${cell ? `${products[cell.sourceIndex].name}, columna ${cell.columnIndex}` : 'ninguna'}.`);
  };

  // #region grids
  const standard = <KDataGrid dataset={products} columns={columns} apiRef={standardRef} onCurrentCellChange={describe} />;
  const custom = (
    <KDataGrid dataset={products} columns={columns} apiRef={customRef} onCurrentCellChange={describe}
      className="foco-personalizado" currentCellIndicator="keyboard" currentRowIndicator="auto" />
  );
  // #endregion grids

  return (
    <div onFocus={describe} onBlur={describe}>
      <div className="focus-recipe">
        <div>
          <h3>Contorno predeterminado</h3>
          <div className="focus-recipe-grid" data-grid="default" ref={defaultHost}>
            {standard}
          </div>
        </div>
        <div>
          <h3>Contorno de celda al usar el teclado</h3>
          <div className="focus-recipe-grid" data-grid="custom" ref={customHost}>
            {custom}
          </div>
        </div>
      </div>
      <p className="focus-recipe-status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
