import { createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, ExtensionColumnDefinition } from 'kdatagrid-core';
import { catalog } from '../selection/catalog';
import type { CatalogProduct } from '../selection/catalog';
import { actionColumn } from './actionColumn';
import { subtotalColumn } from './subtotalColumn';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

// #region detail
function detailColumn(open: (product: CatalogProduct) => void): ExtensionColumnDefinition<CatalogProduct> {
  return actionColumn({ header: 'Ficha', label: () => 'Ver detalle', run: open });
}
// #endregion detail

// #region favorites
export function favoriteColumn<T>(key: (row: T) => string, favorites: Set<string>): ExtensionColumnDefinition<T> {
  return actionColumn({
    header: 'Favoritos',
    label: row => favorites.has(key(row)) ? 'Marcado' : 'Marcar',
    pressed: row => favorites.has(key(row)),
    run(row) {
      const id = key(row);
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
    },
  });
}
// #endregion favorites

export function describe(product: CatalogProduct): string {
  return [product.code, product.name, product.category, money.format(product.price)].join(' · ');
}

export function actionColumns(open: (product: CatalogProduct) => void): AnyColumnDefinition<CatalogProduct>[] {
  // El conjunto pertenece a esta grilla y sobrevive al reciclado y a ocultar la columna.
  const favorites = new Set<string>();
  return [
    createSelectionCheckboxColumn<CatalogProduct>(),
    { header: 'Producto', width: 145, valueAccessor: row => row.name },
    { header: 'Precio', width: 92, valueAccessor: row => row.price, displayFormatter: value => money.format(Number(value)) },
    detailColumn(open),
    favoriteColumn(row => row.code, favorites),
    subtotalColumn(index => catalog[index].price, amount => money.format(amount)),
  ];
}
