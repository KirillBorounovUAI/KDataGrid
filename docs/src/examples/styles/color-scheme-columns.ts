import type { ColumnDefinition, GridVisualStyle } from 'kdatagrid-core';
import type { Product } from './products';

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

// #region rules
// Las reglas no escriben un color: nombran una variable de la aplicación
// (color-scheme.css). Cuando cambia el esquema cambia el valor de la variable,
// y las filas que están en pantalla toman el color nuevo sin evaluar nada.
/** Fondo de aviso para los productos sin stock. */
export const rowStyle = (product: Product): GridVisualStyle | undefined =>
  product.stock === 0 ? { backgroundColor: 'var(--app-aviso-fondo)' } : undefined;

/** Stock en el color de aviso cuando quedan menos de diez unidades. */
const stockStyle = (product: Product): GridVisualStyle =>
  product.stock < 10 ? { textAlign: 'right', color: 'var(--app-aviso-texto)', fontWeight: 700 } : { textAlign: 'right' };
// #endregion rules

/** Columnas de datos del ejemplo, compartidas por las dos integraciones. */
export function schemeColumns(): ColumnDefinition<Product>[] {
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
    { header: 'Stock', width: 70, wrapMode: 'none', valueAccessor: (product) => product.stock, cellStyle: stockStyle },
  ];
}
