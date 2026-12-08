import type { ColumnDefinition } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import { productColumns } from '../../shared/columns';
import { generateEventLogDataset } from '../../shared/eventLogData';
import { eventLogColumns } from '../../shared/eventLogColumns';

/** Cantidades de filas para probar, de cien mil a ninguna. */
export const SIZES = [100000, 10000, 1000, 100, 10, 1, 0] as const;

/** Dos tipos de registro con columnas distintas: cada uno necesita su propia grilla. */
export const SCHEMAS = [
  { value: 'products', label: 'Productos' },
  { value: 'events', label: 'Eventos' },
] as const;

export type SchemaId = (typeof SCHEMAS)[number]['value'];

// Las filas de un esquema y del otro tienen otra forma. `any` es deliberado en
// este punto: el tipo de fila se elige mientras la página funciona.
export function rowsFor(schema: SchemaId, size: number): any[] {
  return schema === 'products' ? generateProductDataset(size) : generateEventLogDataset(size);
}

export function columnsFor(schema: SchemaId): ColumnDefinition<any>[] {
  return schema === 'products' ? productColumns : eventLogColumns;
}

export const sizeLabel = (size: number): string => size.toLocaleString('es-AR');
