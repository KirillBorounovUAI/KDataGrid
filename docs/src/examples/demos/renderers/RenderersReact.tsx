import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, reactRenderer } from 'kdatagrid-react';
import type { ColumnDefinition, GridApi } from 'kdatagrid-react';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { descriptionColumn, idColumn, nameColumn, photoColumn, priceColumn, ratingColumn, skuColumn, stockColumn } from './renderers';

// #region favorite
/**
 * Un componente de React con estado local dentro de una celda. El estado se
 * conserva mientras la celda siga mostrando la misma fila y esa fila siga en
 * la página: un render del componente padre, un cambio de ancho o un
 * desplazamiento corto no lo reinician.
 */
function Favorite({ productId }: { productId: number }): JSX.Element {
  const [favorite, setFavorite] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <button
      type="button"
      aria-pressed={favorite}
      data-product-id={productId}
      onClick={() => {
        setFavorite(!favorite);
        setClicks(clicks + 1);
      }}
    >
      {favorite ? '★ Favorito' : '☆ Marcar'}
      {clicks > 0 && ` · ${clicks} clic${clicks === 1 ? '' : 's'}`}
    </button>
  );
}

const favoriteColumn: ColumnDefinition<ProductRecord> = {
  header: 'Favorito',
  width: 190,
  minWidth: 150,
  wrapMode: 'none',
  sortable: false,
  valueAccessor: (product) => product.id,
  // reactRenderer monta el componente dentro de la celda, en el árbol de tu aplicación.
  renderer: reactRenderer((_displayValue, { row }) => <Favorite productId={row.id} />, { getPreferredWidth: () => 190 }),
};
// #endregion favorite

const columns: ColumnDefinition<ProductRecord>[] = [
  idColumn,
  photoColumn,
  nameColumn,
  priceColumn,
  favoriteColumn,
  stockColumn,
  ratingColumn,
  skuColumn,
  descriptionColumn,
];
const STOCK_COLUMN = 5;

export function RenderersReact(): JSX.Element {
  const [api, setApi] = useState<GridApi<ProductRecord> | null>(null);
  const [stockVisible, setStockVisible] = useState(true);
  const rows = useMemo(() => generateProductDataset(100000), []);

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Imágenes, enlaces y controles en las celdas</h2>
        <p>
          Foto y SKU usan los renderers incorporados de imagen y de enlace. Precio, Stock y Valoración usan renderers
          propios, los mismos que con Vanilla. Favorito es un componente de React con estado: marcá algunos y desplazá un poco, cambiá un ancho u ocultá Stock; el estado se conserva mientras la fila siga en la
          página. Al ordenar, las celdas se crean de nuevo.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <label>
          <input type="checkbox" checked={stockVisible} onChange={(event) => api?.columns.setVisible(STOCK_COLUMN, event.target.checked)} />
          Mostrar la columna Stock
        </label>
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          <KDataGrid
            dataset={rows}
            columns={columns}
            apiRef={setApi}
            onColumnVisibilityChange={(event) => {
              if (event.columnIndex === STOCK_COLUMN) setStockVisible(event.current);
            }}
          />
        </div>
      </div>
    </div>
  );
}
