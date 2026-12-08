import type { ColumnDefinition, Renderer } from 'kdatagrid-core';
import type { Product } from './products';

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

/** Etiqueta de disponibilidad: el renderer pone el texto y la clase; el aspecto lo da el tema. */
const availabilityRenderer: Renderer<Product> = {
  render(host, displayValue) {
    const stock = displayValue as number;
    const chip = document.createElement('span');
    chip.className = stock === 0 ? 'md-chip md-chip-out' : stock < 10 ? 'md-chip md-chip-low' : 'md-chip';
    chip.textContent = stock === 0 ? 'Sin stock' : stock < 10 ? 'Últimas unidades' : 'Disponible';
    host.replaceChildren(chip);
  },
  getPreferredWidth: () => 150,
};

/** Columnas de la grilla Material, compartidas por las dos integraciones. */
export function materialColumns(): ColumnDefinition<Product>[] {
  return [
    { header: 'Código', width: 96, wrapMode: 'none', valueAccessor: (product) => product.code },
    { header: 'Producto', width: 230, valueAccessor: (product) => product.name },
    { header: 'Categoría', width: 140, wrapMode: 'none', valueAccessor: (product) => product.category },
    {
      header: 'Precio',
      width: 120,
      wrapMode: 'none',
      valueAccessor: (product) => product.price,
      displayFormatter: (value) => price.format(value as number),
      cellStyle: { textAlign: 'right' },
    },
    {
      header: 'Disponibilidad',
      width: 160,
      wrapMode: 'none',
      valueAccessor: (product) => product.stock,
      displayFormatter: (value) => value,
      renderer: availabilityRenderer,
    },
    { header: 'Descripción', width: 320, valueAccessor: (product) => product.description },
  ];
}
