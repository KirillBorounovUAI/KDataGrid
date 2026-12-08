// Comportamiento y pruebas en ../../../../engineering/specs/16-documentation.md y ../../../../engineering/checks/manual.md.

import { createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, SortDirection } from 'kdatagrid-core';
import type { Product } from '../../examples/styles/products';
import { EXAMPLE_THEMES } from '../../examples/themes';

export type Integration = 'vanilla' | 'react';
export type ThemeId = string;
export type ColumnKey = 'check' | 'code' | 'name' | 'category' | 'price' | 'stock';

export interface Config {
  integration: Integration;
  theme: ThemeId;
  multiSelect: boolean;
  checkboxColumn: boolean;
  order: ColumnKey[];
  visible: Record<ColumnKey, boolean>;
  width: Record<ColumnKey, number>;
  sort: { key: ColumnKey; direction: SortDirection }[];
}

interface DataColumnSpec {
  key: Exclude<ColumnKey, 'check'>;
  header: string;
  width: number;
  noWrap: boolean;
  currency?: boolean;
}

export const DATA_COLUMNS: DataColumnSpec[] = [
  { key: 'code', header: 'Código', width: 90, noWrap: true },
  { key: 'name', header: 'Nombre', width: 220, noWrap: false },
  { key: 'category', header: 'Categoría', width: 140, noWrap: true },
  { key: 'price', header: 'Precio', width: 110, noWrap: true, currency: true },
  { key: 'stock', header: 'Stock', width: 80, noWrap: true },
];

export const COLUMN_LABEL: Record<ColumnKey, string> = {
  check: 'Casillas',
  code: 'Código',
  name: 'Nombre',
  category: 'Categoría',
  price: 'Precio',
  stock: 'Stock',
};

export const THEMES: { value: ThemeId; label: string; className: string | undefined; cssFile: string | undefined }[] = [
  { value: 'none', label: 'Predeterminado', className: undefined, cssFile: undefined },
  ...EXAMPLE_THEMES.map((theme) => ({ value: theme.id, label: theme.label, className: theme.className, cssFile: theme.file })),
];

const CHECK_WIDTH = 40;
const CONTROL_MAX_WIDTH = 600;
const CONTROL_MAX_GROWTH = 100;
const CONTROL_STEP = 1;

export interface WidthLimits {
  minWidth: number;
  maxWidth: number;
}

export const DEFAULT_WIDTH_LIMITS: WidthLimits = { minWidth: 40, maxWidth: Number.POSITIVE_INFINITY };

export interface WidthScale {
  min: number;
  max: number;
  step: number;
}

// Conservar la fracción del ancho al formar la escala de pasos enteros.
export const widthRange = (width: number, limits: WidthLimits = DEFAULT_WIDTH_LIMITS): WidthScale => {
  const shown =
    width < CONTROL_MAX_WIDTH
      ? CONTROL_MAX_WIDTH
      : CONTROL_MAX_WIDTH + CONTROL_MAX_GROWTH * (Math.floor((width - CONTROL_MAX_WIDTH) / CONTROL_MAX_GROWTH) + 1);
  const stepsBelow = Math.max(0, Math.floor((width - limits.minWidth) / CONTROL_STEP));
  const stepsAbove =
    limits.maxWidth < shown
      ? Math.max(0, Math.floor((limits.maxWidth - width) / CONTROL_STEP))
      : Math.ceil((shown - width) / CONTROL_STEP);
  return { min: width - stepsBelow * CONTROL_STEP, max: width + stepsAbove * CONTROL_STEP, step: CONTROL_STEP };
};

export const isOnScale = (scale: WidthScale, width: number): boolean => {
  const tolerance = 1e-6;
  const steps = (width - scale.min) / scale.step;
  return width >= scale.min - tolerance && width <= scale.max + tolerance && Math.abs(steps - Math.round(steps)) < tolerance;
};

export function initialConfig(integration: Integration = 'vanilla'): Config {
  return {
    integration,
    theme: 'none',
    multiSelect: true,
    checkboxColumn: false,
    order: DATA_COLUMNS.map((column) => column.key),
    visible: { check: true, code: true, name: true, category: true, price: true, stock: true },
    width: { check: CHECK_WIDTH, ...Object.fromEntries(DATA_COLUMNS.map((column) => [column.key, column.width])) } as Record<ColumnKey, number>,
    sort: [],
  };
}

export function definedKeys(config: Pick<Config, 'checkboxColumn'>): ColumnKey[] {
  return [...(config.checkboxColumn ? (['check'] as ColumnKey[]) : []), ...DATA_COLUMNS.map((column) => column.key)];
}

export const columnIndexOf = (config: Pick<Config, 'checkboxColumn'>, key: ColumnKey): number => definedKeys(config).indexOf(key);

export const themeOf = (theme: ThemeId) => THEMES.find((item) => item.value === theme)!;

const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });

// La grilla y el código copiable comparten las definiciones y el orden completo, incluidas las columnas ocultas.
export function buildColumns(config: Config): AnyColumnDefinition<Product>[] {
  const columns: AnyColumnDefinition<Product>[] = [];
  if (config.checkboxColumn) {
    columns.push(createSelectionCheckboxColumn<Product>({ width: config.width.check, ...(config.visible.check ? {} : { visible: false }) }));
  }
  for (const spec of DATA_COLUMNS) {
    columns.push({
      header: spec.header,
      width: config.width[spec.key],
      ...(config.visible[spec.key] ? {} : { visible: false }),
      ...(spec.noWrap ? { wrapMode: 'none' as const } : {}),
      valueAccessor: (product: Product) => product[spec.key],
      ...(spec.currency ? { displayFormatter: (value: unknown) => price.format(value as number) } : {}),
    });
  }
  return columns;
}

export function orderAsIndices(config: Config): number[] | null {
  const indices = config.order.map((key) => columnIndexOf(config, key));
  return indices.every((value, position) => value === position) ? null : indices;
}

export function sortAsModel(config: Config): { columnIndex: number; direction: SortDirection }[] {
  return config.sort.map((item) => ({ columnIndex: columnIndexOf(config, item.key), direction: item.direction }));
}

function columnLines(config: Config, indent: string): string[] {
  const lines: string[] = [];
  if (config.checkboxColumn) {
    const options: string[] = [];
    if (config.width.check !== CHECK_WIDTH) options.push(`width: ${config.width.check}`);
    if (!config.visible.check) options.push('visible: false');
    lines.push(`${indent}createSelectionCheckboxColumn<Product>(${options.length ? `{ ${options.join(', ')} }` : ''}),`);
  }
  for (const spec of DATA_COLUMNS) {
    const parts = [`header: '${spec.header}'`, `width: ${config.width[spec.key]}`];
    if (!config.visible[spec.key]) parts.push('visible: false');
    if (spec.noWrap) parts.push("wrapMode: 'none'");
    parts.push(`valueAccessor: (product) => product.${spec.key}`);
    if (spec.currency) parts.push('displayFormatter: (value) => price.format(value as number)');
    lines.push(`${indent}{ ${parts.join(', ')} },`);
  }
  return lines;
}

function operationLines(config: Config, api: string, indent: string): string[] {
  const lines: string[] = [];
  const order = orderAsIndices(config);
  if (order) lines.push(`${indent}${api}.columns.setOrder([${order.join(', ')}]);`);
  const sort = sortAsModel(config);
  if (sort.length > 0) {
    lines.push(`${indent}${api}.sorting.set([${sort.map((item) => `{ columnIndex: ${item.columnIndex}, direction: '${item.direction}' }`).join(', ')}]);`);
  }
  return lines;
}

export const SCHEME_FILE = 'esquema-de-color.css';

export function mainFileName(integration: Integration): string {
  return integration === 'vanilla' ? 'main.ts' : 'Productos.tsx';
}

export function generateCode(config: Config): string {
  const theme = themeOf(config.theme);
  const packageName = config.integration === 'vanilla' ? 'kdatagrid-core' : 'kdatagrid-react';
  const cssImport = theme.cssFile ? [`import './${SCHEME_FILE}';`, `import './${theme.cssFile}';`] : [];
  const priceLine = "const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' });";

  if (config.integration === 'vanilla') {
    const names = ['createGrid', ...(config.checkboxColumn ? ['createSelectionCheckboxColumn'] : [])];
    const options = [
      '  dataset: products,',
      ...(theme.className ? [`  className: '${theme.className}',`] : []),
      ...(config.multiSelect ? [] : ['  multiSelect: false,']),
      '  columns: [',
      ...columnLines(config, '    '),
      '  ],',
    ];
    const operations = operationLines(config, 'api', '');
    return [
      `import { ${names.join(', ')} } from '${packageName}';`,
      "import { products, type Product } from './products';",
      ...cssImport,
      '',
      priceLine,
      '',
      '// El elemento #grilla necesita una altura, por ejemplo height: 360px.',
      "const api = createGrid<Product>(document.querySelector<HTMLElement>('#grilla')!, {",
      ...options,
      '});',
      ...(operations.length ? ['', ...operations] : []),
      '',
    ].join('\n');
  }

  const names = ['KDataGrid', ...(config.checkboxColumn ? ['createSelectionCheckboxColumn'] : [])];
  const operations = operationLines(config, 'event.api', '          ');
  const props = [
    '        dataset={products}',
    '        columns={columns}',
    ...(theme.className ? [`        className="${theme.className}"`] : []),
    ...(config.multiSelect ? [] : ['        multiSelect={false}']),
    ...(operations.length ? ['        onReady={(event) => {', ...operations, '        }}'] : []),
  ];
  return [
    `import { ${names.join(', ')} } from '${packageName}';`,
    `import type { AnyColumnDefinition } from '${packageName}';`,
    "import { products, type Product } from './products';",
    ...cssImport,
    '',
    priceLine,
    '',
    'const columns: AnyColumnDefinition<Product>[] = [',
    ...columnLines(config, '  '),
    '];',
    '',
    'export function Productos() {',
    '  return (',
    '    <div style={{ height: 360 }}>',
    '      <KDataGrid',
    ...props,
    '      />',
    '    </div>',
    '  );',
    '}',
    '',
  ].join('\n');
}
