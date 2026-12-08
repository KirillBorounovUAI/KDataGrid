import type { ColumnDefinition } from 'kdatagrid-core';
import type { Product } from './products';

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

/** Columnas básicas de los ejemplos de estilos. */
export function productColumns(): ColumnDefinition<Product>[] {
  return [
    { header: 'Código', width: 80, wrapMode: 'none', valueAccessor: (product) => product.code },
    { header: 'Nombre', width: 200, valueAccessor: (product) => product.name },
    {
      header: 'Precio',
      width: 100,
      wrapMode: 'none',
      valueAccessor: (product) => product.price,
      displayFormatter: (value) => price.format(value as number),
      cellStyle: { textAlign: 'right' },
    },
    { header: 'Stock', width: 70, wrapMode: 'none', valueAccessor: (product) => product.stock, cellStyle: { textAlign: 'right' } },
  ];
}

/** Las mismas columnas más la descripción, que tiene textos largos. */
export function productColumnsWithDescription(): ColumnDefinition<Product>[] {
  return [...productColumns(), { header: 'Descripción', width: 320, autoSizeMode: 'fill', valueAccessor: (product) => product.description }];
}
