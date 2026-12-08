import { useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn } from 'kdatagrid-react';
import type { AnyColumnDefinition, GridLifecycleEvent } from 'kdatagrid-react';
import { products } from './products';
import type { Product } from './products';
import { productColumns } from './columns';
import { EXAMPLE_THEMES } from '../themes';
import '../themes/tema-basico.css';
import '../themes/tema-material.css';
import '../themes/tema-moderno.css';
import '../themes/tema-compacto.css';
import '../themes/tema-arena.css';
import '../themes/tema-contraste.css';
import './theme-gallery.css';

const columns: AnyColumnDefinition<Product>[] = [createSelectionCheckboxColumn<Product>(), ...productColumns()];

/** Una selección y una celda actual, para ver esos estados en cada tema. */
const prepare = (event: GridLifecycleEvent<Product>): void => {
  event.api.selection.select([1, 2]);
  event.api.navigation.setCurrentCell({ sourceIndex: 3, columnIndex: 2 });
};

/** Cada tema de ejemplo en una región clara y en una oscura de la misma página. */
export function ThemeGalleryReact(): JSX.Element {
  const [themeId, setThemeId] = useState(EXAMPLE_THEMES[0].id);
  const theme = EXAMPLE_THEMES.find((item) => item.id === themeId)!;

  // #region grids
  // Cambiar `className` cambia el tema en las mismas grillas. Las dos reciben
  // la misma clase; el esquema lo pone cada región.
  const light = <KDataGrid dataset={products} columns={columns} className={theme.className} onReady={prepare} />;
  const dark = <KDataGrid dataset={products} columns={columns} className={theme.className} onReady={prepare} />;
  // #endregion grids

  return (
    <div className="theme-gallery">
      <label className="theme-gallery-choice">
        Tema
        <select data-control="theme" value={themeId} onChange={(event) => setThemeId(event.target.value)}>
          {EXAMPLE_THEMES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <p className="theme-gallery-summary" aria-live="polite">
        {theme.summary} Clase: {theme.className}. Hoja: {theme.file}.
      </p>
      <div className="theme-gallery-regions">
        <section className="theme-gallery-region esquema-claro">
          <h3>En una región clara</h3>
          <div className="theme-gallery-grid" data-grid="light">
            {light}
          </div>
        </section>
        <section className="theme-gallery-region esquema-oscuro">
          <h3>En una región oscura</h3>
          <div className="theme-gallery-grid" data-grid="dark">
            {dark}
          </div>
        </section>
      </div>
    </div>
  );
}
