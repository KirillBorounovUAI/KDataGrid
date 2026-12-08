import type { ProductRecord } from './productData';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Las diez columnas del catálogo de productos, con datos de distinto tipo:
 * número, texto corto, categoría, moneda, enteros, texto largo que se parte
 * en líneas, un código sin espacios, una fecha y un sí o no.
 *
 * `as const` conserva el valor exacto de `wrapMode` para que TypeScript
 * acepte las definiciones en `createGrid` y en `<KDataGrid>`.
 */
export const productColumns = [
  {
    header: 'ID',
    width: 70,
    minWidth: 56,
    wrapMode: 'none' as const,
    valueAccessor: (row: ProductRecord) => row.id,
    displayFormatter: (value: unknown) => String(value),
  },
  {
    header: 'Nombre',
    width: 260,
    minWidth: 140,
    wrapMode: 'word' as const,
    valueAccessor: (row: ProductRecord) => row.name,
  },
  {
    header: 'Categoría',
    width: 190,
    minWidth: 110,
    wrapMode: 'none' as const,
    valueAccessor: (row: ProductRecord) => row.category,
  },
  {
    header: 'Precio',
    width: 110,
    minWidth: 80,
    wrapMode: 'none' as const,
    valueAccessor: (row: ProductRecord) => row.price,
    displayFormatter: (value: unknown) => currencyFormatter.format(value as number),
  },
  {
    header: 'Stock',
    width: 90,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: ProductRecord) => row.stock,
  },
  {
    header: 'Rating',
    width: 90,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: ProductRecord) => row.rating,
    displayFormatter: (value: unknown) => (typeof value === 'number' ? `${value.toFixed(1)} / 5` : ''),
  },
  {
    header: 'SKU',
    width: 170,
    minWidth: 120,
    wrapMode: 'anywhere' as const,
    valueAccessor: (row: ProductRecord) => row.sku,
  },
  {
    header: 'Fecha de lanzamiento',
    width: 160,
    minWidth: 110,
    wrapMode: 'word' as const,
    valueAccessor: (row: ProductRecord) => row.releaseDate,
    displayFormatter: (value: unknown) => (typeof value === 'string' ? dateFormatter.format(new Date(value)) : ''),
  },
  {
    header: 'En stock',
    width: 100,
    minWidth: 80,
    wrapMode: 'word' as const,
    valueAccessor: (row: ProductRecord) => row.inStock,
    displayFormatter: (value: unknown) => (value ? 'Sí' : 'No'),
  },
  {
    header: 'Descripción',
    width: 380,
    minWidth: 200,
    wrapMode: 'word' as const,
    valueAccessor: (row: ProductRecord) => row.description,
  },
];
