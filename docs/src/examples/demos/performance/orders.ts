import type { ColumnDefinition, Dataset, DefaultColumnOptions } from 'kdatagrid-core';

/** Un pedido de ejemplo. Todos sus campos se calculan a partir de su posición. */
export interface Order {
  number: number;
  product: string;
  category: string;
  units: number;
  amount: number;
  /** Días desde el 1 de enero de 2024. */
  day: number;
}

/** Cantidades de filas para probar. */
export const SIZES = [100_000, 1_000_000, 10_000_000] as const;

const CATEGORIES = ['Herramientas', 'Iluminación', 'Oficina', 'Electrónica', 'Hogar', 'Jardín', 'Deportes', 'Librería'];
const PRODUCTS = [
  'Taladro percutor',
  'Lámpara de escritorio',
  'Silla ergonómica',
  'Monitor 27 pulgadas',
  'Teclado mecánico',
  'Escalera plegable',
  'Caja de herramientas',
  'Auriculares inalámbricos',
  'Pizarra blanca',
  'Reflector solar',
  'Purificador de aire',
  'Manguera extensible',
  'Mochila de trekking',
  'Cuaderno rayado',
  'Cinta métrica',
  'Organizador de cables',
];

/** Mezcla los bits de un entero: el mismo índice da siempre el mismo resultado. */
function mix(index: number): number {
  let x = (index + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

// #region dataset
/** El pedido de una posición. No guarda nada: lo calcula cada vez que se lo piden. */
export function orderAt(index: number): Order {
  const bits = mix(index);
  const units = 1 + (bits % 40);
  return {
    number: index + 1,
    product: PRODUCTS[(bits >>> 6) % PRODUCTS.length],
    category: CATEGORIES[(bits >>> 10) % CATEGORIES.length],
    units,
    amount: units * (5 + ((bits >>> 13) % 49_500) / 100),
    day: (bits >>> 20) % 730,
  };
}

/**
 * Un dataset por índice: la cantidad de filas y una función que devuelve la
 * fila pedida. Diez millones de pedidos no ocupan memoria, porque no existen
 * hasta que la grilla pide uno.
 */
export function ordersDataset(rowCount: number): Dataset<Order> {
  return { rowCount, getRow: orderAt };
}
// #endregion dataset

const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });
const date = new Intl.DateTimeFormat('es-AR', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' });
const count = new Intl.NumberFormat('es-AR');
const FIRST_DAY = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;

/** Índice de la columna Importe en `orderColumns`: lo usa el botón que ordena. */
export const AMOUNT_COLUMN = 4;

// #region columns
// `valueAccessor` devuelve el dato con el que se ordena; `displayFormatter` lo
// convierte en texto sólo para las celdas que se muestran. Ordenar un millón
// de filas no formatea un millón de importes.
export const orderColumns: ColumnDefinition<Order>[] = [
  { header: 'N.º', width: 120, valueAccessor: (order) => order.number, displayFormatter: (value) => count.format(value as number) },
  { header: 'Producto', width: 220, valueAccessor: (order) => order.product },
  { header: 'Categoría', width: 150, valueAccessor: (order) => order.category },
  { header: 'Unidades', width: 100, valueAccessor: (order) => order.units },
  { header: 'Importe', width: 140, valueAccessor: (order) => order.amount, displayFormatter: (value) => currency.format(value as number) },
  { header: 'Fecha', width: 120, valueAccessor: (order) => order.day, displayFormatter: (value) => date.format(FIRST_DAY + (value as number) * DAY_MS) },
];

// El doble clic sobre el borde de un encabezado ajusta el ancho al contenido.
// Con `displayedCells` mide sólo las filas a la vista; el valor incorporado
// mide todas, y con millones de filas eso tarda.
export const orderDefaults: DefaultColumnOptions = { wrapMode: 'none', autoSizeMode: 'displayedCells' };
// #endregion columns

export const formatCount = (value: number): string => count.format(value);

/** «100.000 filas», «1.000.000 de filas». */
export const formatRows = (value: number): string => `${count.format(value)} ${value > 0 && value % 1_000_000 === 0 ? 'de filas' : 'filas'}`;
