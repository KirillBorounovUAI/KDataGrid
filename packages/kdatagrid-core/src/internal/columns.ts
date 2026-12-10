// Contrato en ../../../../engineering/specs/03-columns.md

import type {
  AnyColumnDefinition,
  ColumnExtensionDefinition,
  ColumnExtensionInstance,
  DefaultColumnOptions,
  ExtensionColumnDefinition,
  WrapMode,
  AutoSizeMode,
  SortComparator,
  Renderer,
  GridVisualStyle,
} from '../types';
import { applyNoWrapSubstitution } from './textUtils';
import { textRenderer } from './builtinRenderers';

function isExtensionColumnDefinition<T>(def: AnyColumnDefinition<T>): def is ExtensionColumnDefinition<T> {
  return 'extension' in def;
}

export interface ExtensionColumnRuntimeState<T> {
  definition: ColumnExtensionDefinition<T>;
  instance: ColumnExtensionInstance<T> | null;
}

export interface ColumnRuntime<T> {
  columnIndex: number;
  displayIndex: number;
  definition: AnyColumnDefinition<T>;
  header: string;
  visible: boolean;
  width: number;
  minWidth: number;
  maxWidth: number;
  maxAutoSizeWidth: number;
  wrapMode: WrapMode;
  resizable: boolean;
  reorderable: boolean;
  frozen: boolean;
  sortable: boolean;
  autoSizeMode: AutoSizeMode;
  fillWeight: number;
  valueAccessor: (row: T) => unknown;
  displayFormatter: (value: unknown, row: T) => unknown;
  renderer: Renderer<T>;
  sortValueAccessor: (row: T) => unknown;
  comparator: SortComparator<T> | null;

  cellClassName: string | ((row: T) => string | undefined) | undefined;
  cellStyle: GridVisualStyle | ((row: T) => GridVisualStyle | undefined) | undefined;
  headerClassName: string | undefined;
  headerStyle: GridVisualStyle | undefined;

  kind: 'data' | 'extension';
  extensionRuntime: ExtensionColumnRuntimeState<T> | null;
}

export type ColumnDefaults = Required<DefaultColumnOptions>;

const BUILT_IN_COLUMN_DEFAULTS: ColumnDefaults = {
  width: 120,
  minWidth: 40,
  maxWidth: Number.POSITIVE_INFINITY,
  maxAutoSizeWidth: Number.POSITIVE_INFINITY,
  autoSizeMode: 'allCellsExceptHeader',
  wrapMode: 'word',
  visible: true,
  sortable: true,
  reorderable: true,
  resizable: true,
};

export function resolveColumnDefaults(defaultColumn: DefaultColumnOptions | undefined): ColumnDefaults {
  const resolved = { ...BUILT_IN_COLUMN_DEFAULTS };
  if (!defaultColumn) return resolved;
  for (const key of Object.keys(resolved) as (keyof ColumnDefaults)[]) {
    const value = defaultColumn[key];
    if (value !== undefined) (resolved as Record<string, unknown>)[key] = value;
  }
  return resolved;
}

const defaultFormatter = (value: unknown): unknown => (value === null || value === undefined ? '' : String(value));
const noValue = (): unknown => undefined;

interface ResolvedDimensions {
  width: number;
  minWidth: number;
  maxWidth: number;
  maxAutoSizeWidth: number;
}

function resolveDimensions(
  def: { width?: number; minWidth?: number; maxWidth?: number; maxAutoSizeWidth?: number },
  defaults: ColumnDefaults,
): ResolvedDimensions {
  const minWidth = Math.max(0, def.minWidth ?? defaults.minWidth);
  const maxWidth = Math.max(minWidth, def.maxWidth ?? defaults.maxWidth);
  const width = Math.min(Math.max(def.width ?? defaults.width, minWidth), maxWidth);
  const maxAutoSizeWidth = def.maxAutoSizeWidth ?? defaults.maxAutoSizeWidth;
  return { width, minWidth, maxWidth, maxAutoSizeWidth };
}

function normalizeExtensionColumn<T>(def: ExtensionColumnDefinition<T>, columnIndex: number, defaults: ColumnDefaults): ColumnRuntime<T> {
  return {
    columnIndex,
    displayIndex: columnIndex,
    definition: def,
    header: def.header,
    frozen: def.frozen ?? false,
    visible: def.visible ?? defaults.visible,
    ...resolveDimensions(def, defaults),
    wrapMode: 'none',
    resizable: def.resizable ?? defaults.resizable,
    reorderable: def.reorderable ?? false,
    sortable: false,
    autoSizeMode: 'none',
    fillWeight: 1,
    valueAccessor: noValue,
    displayFormatter: (value: unknown) => value,
    renderer: textRenderer as Renderer<T>,
    sortValueAccessor: noValue,
    comparator: null,
    cellClassName: def.cellClassName,
    cellStyle: def.cellStyle,
    headerClassName: def.headerClassName,
    headerStyle: def.headerStyle,
    kind: 'extension',
    extensionRuntime: { definition: def.extension, instance: null },
  };
}

export function normalizeColumns<T>(defs: readonly AnyColumnDefinition<T>[], defaults: ColumnDefaults): ColumnRuntime<T>[] {
  const columns = defs.map((def, index): ColumnRuntime<T> => {
    if (isExtensionColumnDefinition(def)) {
      return normalizeExtensionColumn(def, index, defaults);
    }

    return {
      columnIndex: index,
      displayIndex: index,
      definition: def,
      header: def.header,
      frozen: def.frozen ?? false,
      visible: def.visible ?? defaults.visible,
      ...resolveDimensions(def, defaults),
      wrapMode: def.wrapMode ?? defaults.wrapMode,
      resizable: def.resizable ?? defaults.resizable,
      reorderable: def.reorderable ?? defaults.reorderable,
      sortable: def.sortable ?? defaults.sortable,
      autoSizeMode: def.autoSizeMode ?? defaults.autoSizeMode,
      fillWeight: def.fillWeight ?? 1,
      valueAccessor: def.valueAccessor,
      displayFormatter: def.displayFormatter ?? defaultFormatter,
      renderer: (def.renderer as Renderer<T> | undefined) ?? (textRenderer as Renderer<T>),
      sortValueAccessor: def.sortValueAccessor ?? def.valueAccessor,
      comparator: def.comparator ?? null,
      cellClassName: def.cellClassName,
      cellStyle: def.cellStyle,
      headerClassName: def.headerClassName,
      headerStyle: def.headerStyle,
      kind: 'data',
      extensionRuntime: null,
    };
  });
  normalizedOrder(columns, columns).forEach((column, i) => { column.displayIndex = i; });
  return columns;
}

// Las congeladas no reordenables conservan su lugar de declaración dentro
// del bloque, incluso al restaurar un orden anterior al congelado.
export function normalizedOrder<T>(columns: ColumnRuntime<T>[], requested: ColumnRuntime<T>[]): ColumnRuntime<T>[] {
  const frozen = columns.filter(c => c.frozen);
  if (!frozen.length) return requested;
  const movable = requested.filter(c => c.frozen && c.reorderable);
  let next = 0;
  return frozen.map(c => c.reorderable ? movable[next++] : c).concat(requested.filter(c => !c.frozen));
}

export function destroyExtensionInstances<T>(columns: ColumnRuntime<T>[]): void {
  for (const column of columns) {
    const runtime = column.extensionRuntime;
    if (!runtime?.instance) continue;
    runtime.instance.destroy();
    runtime.instance = null;
  }
}

export function getDisplayValue<T>(column: ColumnRuntime<T>, row: T): unknown {
  return column.displayFormatter(column.valueAccessor(row), row);
}

export function effectiveWidth<T>(column: ColumnRuntime<T>): number {
  return Math.min(Math.max(column.width, column.minWidth), column.maxWidth);
}

export function columnsInDisplayOrder<T>(columns: ColumnRuntime<T>[]): ColumnRuntime<T>[] {
  return columns.slice().sort((a, b) => a.displayIndex - b.displayIndex);
}

export function visibleColumnsInDisplayOrder<T>(columns: ColumnRuntime<T>[]): ColumnRuntime<T>[] {
  return columns
    .filter((c) => c.visible)
    .slice()
    .sort((a, b) => a.displayIndex - b.displayIndex);
}

export function visibleColumnsInColumnIndexOrder<T>(columns: ColumnRuntime<T>[]): ColumnRuntime<T>[] {
  return columns.filter((c) => c.visible).sort((a, b) => a.columnIndex - b.columnIndex);
}

export function columnDisplayPositions<T>(orderedByDisplay: ColumnRuntime<T>[]): Map<number, number> {
  const map = new Map<number, number>();
  orderedByDisplay.forEach((c, i) => map.set(c.columnIndex, i + 1));
  return map;
}

// El reparto usa el espacio efectivo. Conservar aparte los anchos lógicos que consulta y persiste la aplicación.
export function computeResolvedWidths<T>(orderedVisibleColumns: ColumnRuntime<T>[], viewportWidth: number): number[] {
  const fixed = orderedVisibleColumns.filter((c) => c.autoSizeMode !== 'fill');
  const fillCols = orderedVisibleColumns.filter((c) => c.autoSizeMode === 'fill');

  const fixedWidth = fixed.reduce((sum, c) => sum + effectiveWidth(c), 0);

  if (fillCols.length === 0) {
    return orderedVisibleColumns.map((c) => effectiveWidth(c));
  }

  const remaining = Math.max(0, viewportWidth - fixedWidth);
  const totalWeight = fillCols.reduce((sum, c) => sum + Math.max(0, c.fillWeight), 0) || fillCols.length;

  return orderedVisibleColumns.map((c) => {
    if (c.autoSizeMode !== 'fill') return effectiveWidth(c);
    const weight = Math.max(0, c.fillWeight) || 1;
    const share = (remaining * weight) / totalWeight;
    return Math.min(Math.max(share, c.minWidth), c.maxWidth);
  });
}

export function computeColumnTemplate(widths: number[]): string {
  if (widths.length === 0) return '0px';
  return widths.map((w) => `${w}px`).join(' ');
}

export function formatHeaderText<T>(column: ColumnRuntime<T>): string {
  return column.wrapMode === 'none' ? applyNoWrapSubstitution(column.header) : column.header;
}

export function sortGlyph(direction: 'asc' | 'desc', priority?: number): string {
  return (direction === 'asc' ? '▲' : '▼') + (priority ?? '');
}

export function wrapModeClassName(mode: WrapMode): string {
  switch (mode) {
    case 'none':
      return 'kdg-wrap-none';
    case 'anywhere':
      return 'kdg-wrap-anywhere';
    case 'word':
    default:
      return 'kdg-wrap-word';
  }
}
