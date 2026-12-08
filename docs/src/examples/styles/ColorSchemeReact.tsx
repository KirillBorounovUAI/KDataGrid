import { useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition } from 'kdatagrid-react';
import { products } from './products';
import type { Product } from './products';
import { rowStyle, schemeColumns } from './color-scheme-columns';
import './color-scheme.css';

const columns: AnyColumnDefinition<Product>[] = [createSelectionCheckboxColumn<Product>(), ...schemeColumns()];

/** Una aplicación con selector de tema y dos grillas que lo siguen sin recibir ningún prop. */
export function ColorSchemeReact(): JSX.Element {
  // #region switch
  // La elección va a un atributo de la raíz de la aplicación (data-esquema, más
  // abajo). El CSS decide el esquema de color y las grillas lo siguen.
  const [scheme, setScheme] = useState('pagina');
  // #endregion switch
  const [selected, setSelected] = useState({ plain: 0, tokens: 0 });

  // #region grids
  // Ninguna de las dos grillas recibe un prop de tema claro u oscuro.
  const plain = (
    <KDataGrid
      dataset={products}
      columns={columns}
      rowStyle={rowStyle}
      onSelectionChange={(event) => setSelected((value) => ({ ...value, plain: event.current.count }))}
    />
  );
  const themed = (
    <KDataGrid
      dataset={products}
      columns={columns}
      rowStyle={rowStyle}
      className="grilla-app"
      onSelectionChange={(event) => setSelected((value) => ({ ...value, tokens: event.current.count }))}
    />
  );
  // #endregion grids

  return (
    <div className="app" data-esquema={scheme}>
      <div className="app-barra">
        <strong>Inventario</strong>
        <label>
          Tema de la aplicación
          <select data-control="scheme" value={scheme} onChange={(event) => setScheme(event.target.value)}>
            <option value="pagina">Como la página</option>
            <option value="claro">Claro</option>
            <option value="oscuro">Oscuro</option>
          </select>
        </label>
      </div>
      <div className="app-grillas">
        <div>
          <h3>Sin clase de tema</h3>
          <div className="app-grilla" data-grid="plain">
            {plain}
          </div>
        </div>
        <div>
          <h3>Con los colores de la aplicación</h3>
          <div className="app-grilla" data-grid="tokens">
            {themed}
          </div>
        </div>
      </div>
      <p className="app-estado" aria-live="polite">
        {selected.plain + selected.tokens} fila(s) seleccionada(s) entre las dos grillas. Al cambiar el tema se conservan: las grillas son las
        mismas.
      </p>
    </div>
  );
}
