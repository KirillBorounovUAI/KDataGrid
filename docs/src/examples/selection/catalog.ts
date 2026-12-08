import type { ColumnDefinition, SortComparator } from 'kdatagrid-core';

/**
 * Catálogo chico con un código de producto único. El orden inicial es el de
 * los códigos y difiere del orden por nombre, así que ordenar por nombre mueve
 * casi todas las filas.
 */
export interface CatalogProduct {
  code: string;
  name: string;
  category: string;
  price: number;
}

export const catalog: readonly CatalogProduct[] = [
  { code: 'SKU-101', name: 'Taladro inalámbrico', category: 'Herramientas', price: 129 },
  { code: 'SKU-102', name: 'Auriculares con cancelación', category: 'Electrónica', price: 189 },
  { code: 'SKU-103', name: 'Mesa plegable', category: 'Hogar', price: 74 },
  { code: 'SKU-104', name: 'Lámpara de pie', category: 'Iluminación', price: 58 },
  { code: 'SKU-105', name: 'Batidora de mano', category: 'Cocina', price: 41 },
  { code: 'SKU-106', name: 'Zapatillas de trekking', category: 'Deportes', price: 96 },
  { code: 'SKU-107', name: 'Cafetera italiana', category: 'Cocina', price: 33 },
  { code: 'SKU-108', name: 'Organizador de cajón', category: 'Hogar', price: 12 },
  { code: 'SKU-109', name: 'Escritorio de pino', category: 'Oficina', price: 210 },
  { code: 'SKU-110', name: 'Ventilador de techo', category: 'Hogar', price: 145 },
  { code: 'SKU-111', name: 'Hervidor eléctrico', category: 'Cocina', price: 29 },
  { code: 'SKU-112', name: 'Parlante portátil', category: 'Electrónica', price: 67 },
  { code: 'SKU-113', name: 'Destornillador de precisión', category: 'Herramientas', price: 18 },
  { code: 'SKU-114', name: 'Ropero de dos puertas', category: 'Hogar', price: 330 },
  { code: 'SKU-115', name: 'Guantes de jardinería', category: 'Jardín', price: 9 },
  { code: 'SKU-116', name: 'Monitor curvo', category: 'Electrónica', price: 299 },
  { code: 'SKU-117', name: 'Nevera portátil', category: 'Deportes', price: 88 },
  { code: 'SKU-118', name: 'Impresora láser', category: 'Oficina', price: 175 },
  { code: 'SKU-119', name: 'Funda de notebook', category: 'Oficina', price: 22 },
  { code: 'SKU-120', name: 'Kit de herramientas', category: 'Herramientas', price: 64 },
  { code: 'SKU-121', name: 'Silla de oficina', category: 'Oficina', price: 240 },
  { code: 'SKU-122', name: 'Tostadora', category: 'Cocina', price: 37 },
  { code: 'SKU-123', name: 'Cortina blackout', category: 'Hogar', price: 45 },
  { code: 'SKU-124', name: 'Estantería metálica', category: 'Hogar', price: 99 },
];

// #region columns
const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

/** Orden alfabético en español: el comparador ya devuelve el resultado según la dirección pedida. */
export const byName: SortComparator<CatalogProduct> = (a, b, direction) =>
  (direction === 'asc' ? 1 : -1) * a.name.localeCompare(b.name, 'es');

/** Columnas de datos del catálogo, en el orden en que se declaran: código (0), nombre (1), categoría (2), precio (3). */
export function catalogColumns(): ColumnDefinition<CatalogProduct>[] {
  return [
    { header: 'Código', width: 90, wrapMode: 'none', sortable: false, valueAccessor: (row) => row.code },
    { header: 'Nombre', width: 220, valueAccessor: (row) => row.name, comparator: byName },
    { header: 'Categoría', width: 120, wrapMode: 'none', valueAccessor: (row) => row.category },
    {
      header: 'Precio',
      width: 100,
      wrapMode: 'none',
      valueAccessor: (row) => row.price,
      displayFormatter: (value) => price.format(value as number),
    },
  ];
}
// #endregion columns
