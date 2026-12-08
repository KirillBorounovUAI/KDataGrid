import { imageRenderer, linkRenderer } from 'kdatagrid-core';
import type { ColumnDefinition, ImageDisplayValue, LinkDisplayValue, Renderer } from 'kdatagrid-core';
import type { ProductRecord } from '../../shared/productData';
import { avatarUrl } from './avatars';

/**
 * Columnas con contenido propio, compartidas por las dos integraciones. Un
 * renderer es la pieza que presenta el contenido de una celda: recibe el
 * elemento donde escribir y el valor que devolvió `displayFormatter`.
 */

// #region price
/** Precio con el símbolo a la izquierda y el importe alineado a la derecha. */
const amount = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const priceRenderer: Renderer<ProductRecord> = {
  render(host, displayValue) {
    const symbol = document.createElement('span');
    symbol.textContent = 'US$';
    symbol.style.color = 'light-dark(#667085, #98a2b3)';
    const value = document.createElement('span');
    // textContent: el valor se muestra como texto, nunca se interpreta como HTML.
    value.textContent = amount.format(displayValue as number);
    value.style.fontVariantNumeric = 'tabular-nums';
    const line = document.createElement('div');
    line.style.cssText = 'display:flex; justify-content:space-between; gap:8px; width:100%;';
    line.append(symbol, value);
    // Cuando la celda pasa a mostrar otra fila, se reemplaza el contenido anterior.
    host.replaceChildren(line);
  },
  // Ancho que necesita este contenido, para el ajuste al contenido de la columna.
  getPreferredWidth: (displayValue) => 44 + amount.format(displayValue as number).length * 8,
};

export const priceColumn: ColumnDefinition<ProductRecord> = {
  header: 'Precio',
  width: 120,
  minWidth: 90,
  wrapMode: 'none',
  valueAccessor: (product) => product.price,
  displayFormatter: (value) => value, // el renderer recibe el número
  renderer: priceRenderer,
};
// #endregion price

// #region stars
const starsRenderer: Renderer<ProductRecord> = {
  render(host, displayValue) {
    const rating = displayValue as number;
    const full = Math.round(rating);
    host.textContent = `${'★'.repeat(full)}${'☆'.repeat(5 - full)}  ${rating.toFixed(1)}`;
  },
  getPreferredWidth: () => 140,
};

export const ratingColumn: ColumnDefinition<ProductRecord> = {
  header: 'Valoración',
  width: 140,
  minWidth: 110,
  wrapMode: 'none',
  valueAccessor: (product) => product.rating,
  displayFormatter: (value) => value,
  renderer: starsRenderer,
};
// #endregion stars

// #region bar
const STOCK_MAX = 500;

const stockRenderer: Renderer<ProductRecord> = {
  render(host, displayValue) {
    const stock = displayValue as number;
    const percent = Math.max(0, Math.min(100, (stock / STOCK_MAX) * 100));
    const fill = document.createElement('div');
    fill.style.cssText = `width:${percent}%; height:100%; background:${stock === 0 ? '#d92d20' : percent < 20 ? '#f79009' : '#12b76a'};`;
    const track = document.createElement('div');
    track.style.cssText = 'flex:1 1 auto; height:8px; background:light-dark(#eef1f5, #2c3036); border-radius:4px; overflow:hidden;';
    track.append(fill);
    const label = document.createElement('span');
    label.textContent = String(stock);
    label.style.cssText = 'flex:0 0 auto; font-size:12px; font-variant-numeric:tabular-nums;';
    const line = document.createElement('div');
    line.style.cssText = 'display:flex; align-items:center; gap:6px; width:100%;';
    line.append(track, label);
    host.replaceChildren(line);
  },
};

export const stockColumn: ColumnDefinition<ProductRecord> = {
  header: 'Stock',
  width: 130,
  minWidth: 100,
  wrapMode: 'none',
  valueAccessor: (product) => product.stock,
  displayFormatter: (value) => value,
  renderer: stockRenderer,
};
// #endregion bar

// #region builtin
/** Imagen con el renderer incorporado: el ancho y el alto reservan el lugar antes de que cargue. */
export const photoColumn: ColumnDefinition<ProductRecord> = {
  header: 'Foto',
  width: 70,
  minWidth: 60,
  wrapMode: 'none',
  resizable: false,
  valueAccessor: (product) => product.sku,
  displayFormatter: (value): ImageDisplayValue => ({ src: avatarUrl(value as string, 40), alt: '', width: 40, height: 40 }),
  renderer: imageRenderer,
};

/** Enlace con el renderer incorporado: Enter sobre la celda actual lo abre. */
export const skuColumn: ColumnDefinition<ProductRecord> = {
  header: 'SKU',
  width: 190,
  minWidth: 140,
  wrapMode: 'none',
  valueAccessor: (product) => product.sku,
  displayFormatter: (value): LinkDisplayValue => ({ text: value as string, href: `#producto-${value as string}` }),
  renderer: linkRenderer,
};
// #endregion builtin

export const idColumn: ColumnDefinition<ProductRecord> = {
  header: 'ID',
  width: 70,
  minWidth: 56,
  wrapMode: 'none',
  valueAccessor: (product) => product.id,
};

export const nameColumn: ColumnDefinition<ProductRecord> = {
  header: 'Nombre',
  width: 220,
  minWidth: 140,
  valueAccessor: (product) => product.name,
};

export const descriptionColumn: ColumnDefinition<ProductRecord> = {
  header: 'Descripción',
  width: 320,
  minWidth: 200,
  valueAccessor: (product) => product.description,
};
