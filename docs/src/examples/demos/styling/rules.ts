import type { ColumnDefinition, GridVisualStyle } from 'kdatagrid-core';
import type { ProductRecord } from '../../shared/productData';

/** Lo que la aplicación puede cambiar mientras la grilla está en pantalla. */
export interface StylingSettings {
  /** Un producto tiene «poco stock» cuando le quedan menos unidades que este umbral. */
  threshold: number;
}

export type ThemeId = 'pagina' | 'noche';

export const THEMES: readonly { value: ThemeId; label: string }[] = [
  { value: 'pagina', label: 'El de la página' },
  { value: 'noche', label: 'Noche (siempre oscuro)' },
];

export const THRESHOLDS = [10, 30, 100, 250] as const;

/** Clases de la raíz de la grilla: la del aspecto general y, si corresponde, la del tema. */
export const rootClassName = (theme: ThemeId): string => (theme === 'noche' ? 'tabla-productos tema-noche' : 'tabla-productos');

// #region colors
// Las reglas nombran variables de tu CSS (styling.css) en vez de escribir un
// color: así el aviso cambia con el tema sin volver a evaluar ninguna regla.
const LOW_STOCK_BACKGROUND = 'var(--poco-stock-fondo)';
const LOW_STOCK_TEXT = 'var(--poco-stock-texto)';
// #endregion colors

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

/**
 * Reglas de estilo de la demo. Las funciones leen `settings` cada vez que la
 * grilla las evalúa: al cambiar el umbral alcanza con `api.styles.refresh()`.
 */
export function createRules(settings: StylingSettings) {
  const lowStock = (product: ProductRecord): boolean => product.stock < settings.threshold;

  // #region row
  /** Clase de fila: el aspecto lo decide tu CSS (styling.css). */
  const rowClassName = (product: ProductRecord): string | undefined => (product.stock === 0 ? 'sin-stock' : undefined);

  /** Estilo de fila: la grilla lo combina con el puntero y la selección, propiedad por propiedad. */
  const rowStyle = (product: ProductRecord): GridVisualStyle | undefined =>
    lowStock(product) ? { backgroundColor: LOW_STOCK_BACKGROUND } : undefined;
  // #endregion row

  // #region columns
  const columns: ColumnDefinition<ProductRecord>[] = [
    { header: 'ID', width: 60, wrapMode: 'none', valueAccessor: (product) => product.id },
    { header: 'Nombre', width: 220, valueAccessor: (product) => product.name },
    { header: 'Categoría', width: 170, wrapMode: 'none', valueAccessor: (product) => product.category },
    {
      header: 'Precio',
      width: 120,
      wrapMode: 'none',
      valueAccessor: (product) => product.price,
      displayFormatter: (value) => price.format(value as number),
      // Estilo calculado por fila: el precio en rojo y en negrita cuando hay poco stock.
      cellStyle: (product) =>
        lowStock(product) ? { textAlign: 'right', color: LOW_STOCK_TEXT, fontWeight: 700 } : { textAlign: 'right' },
      // La clase del encabezado es fija.
      headerClassName: 'encabezado-precio',
    },
    {
      header: 'Stock',
      width: 90,
      wrapMode: 'none',
      valueAccessor: (product) => product.stock,
      // Estilo fijo de la columna: vale para todas sus celdas.
      cellStyle: { textAlign: 'right' },
      // Clase calculada por fila: el aspecto lo decide tu CSS.
      cellClassName: (product) => (product.stock === 0 ? 'agotado' : undefined),
    },
  ];
  // #endregion columns

  return { columns, rowClassName, rowStyle };
}
