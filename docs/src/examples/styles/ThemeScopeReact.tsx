import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import { products } from './products';
import { productColumns } from './columns';
import '../themes/tema-arena.css';
import './theme-scope.css';

const columns = productColumns();

/** Dos grillas con los mismos datos: sólo la primera recibe la clase del tema. */
export function ThemeScopeReact(): JSX.Element {
  // #region grids
  const themed = <KDataGrid dataset={products} columns={columns} className="tema-arena" />;
  const plain = <KDataGrid dataset={products} columns={columns} />;
  // #endregion grids

  return (
    <div className="theme-scope">
      <div>
        <h3>Con la clase tema-arena</h3>
        <div className="theme-scope-grid" data-grid="themed">
          {themed}
        </div>
      </div>
      <div>
        <h3>Sin clase de tema</h3>
        <div className="theme-scope-grid" data-grid="plain">
          {plain}
        </div>
      </div>
    </div>
  );
}
