// Contrato en ../../../../engineering/specs/03-columns.md

import type { AutoSizeMode, GridVisualStyle } from '../types';
import type { GridState } from './state';
import type { ColumnRuntime } from './columns';
import { formatHeaderText, getDisplayValue, sortGlyph } from './columns';
import { linkRenderer } from './builtinRenderers';
import { CELL_METRICS, horizontalInset, measureTextWidth, readFont } from './textMeasure';
import type { CellMetrics, WidthContext } from './textMeasure';
import { createRowNode } from './rowPool';
import type { CellRuntimeSlot } from './rowPool';
import { isStyleResolver, mergeVisualStyles } from './styling';
import { sourceIndexAt } from './sortEngine';
import { isRowNodeVisible } from './geometryQueries';
import { measureViewport } from './verticalGeometry';
import { syncPresentation, trackColumnWidth } from './transaction';
import { requestPresentation } from './pending';

function headerWidth<T>(g: GridState<T>, column: ColumnRuntime<T>): number | undefined {
  const cell = g.headerContentEl.querySelector(`.kdg-header-cell[data-column-index="${column.columnIndex}"]`);
  const label = cell?.querySelector('.kdg-header-label');
  if (!cell || !label) return undefined;

  const style = getComputedStyle(cell);
  let width = horizontalInset(style) + measureTextWidth(formatHeaderText(column), readFont(getComputedStyle(label)));
  const glyph = cell.querySelector('.kdg-sort-glyph');
  const glyphStyle = glyph && getComputedStyle(glyph);
  if (glyphStyle && glyphStyle.display !== 'none') {
    // El gap de flex también ocupa espacio cuando el indicador está vacío.
    width += parseFloat(style.columnGap) || 0;
    const index = g.sortDescriptors.findIndex(d => d.columnIndex === column.columnIndex);
    if (column.sortable || index >= 0) {
      // Dejar lugar para ordenar después del ajuste, incluso con prioridad.
      const priority = Math.max(1, index + 1);
      const font = readFont(glyphStyle);
      width += Math.max(measureTextWidth(sortGlyph('asc', priority), font), measureTextWidth(sortGlyph('desc', priority), font));
    }
  }
  return Math.ceil(width);
}

function readCell(slot: CellRuntimeSlot): CellMetrics {
  return {
    inset: horizontalInset(getComputedStyle(slot.cellNode)),
    font: readFont(getComputedStyle(slot.contentHost.querySelector('a') ?? slot.contentHost)),
  };
}

function hasFontOverride(el: HTMLElement, layer: 'row' | 'cell'): boolean {
  return !!(el.style.getPropertyValue(`--kdg-${layer}-font-weight`) || el.style.getPropertyValue(`--kdg-${layer}-font-style`));
}

function sampleColumn<T>(g: GridState<T>, column: ColumnRuntime<T>): CellMetrics {
  const position = g.mountedColumns.findIndex(c => c.columnIndex === column.columnIndex);
  const link = column.renderer === linkRenderer;
  for (const row of g.activeRows) {
    const slot = row.cellSlots[position];
    if (!slot || (link && !slot.contentHost.firstElementChild)) continue;
    if (typeof g.rowStyle === 'function' && hasFontOverride(row.el, 'row')) continue;
    if (isStyleResolver(column.cellStyle) && hasFontOverride(slot.cellNode, 'cell')) continue;
    return readCell(slot);
  }

  // Sin una fila montada con la tipografía base de la columna, tomar la medida
  // del tema en una caja vacía. No vincular datos ni ejecutar renderers.
  const sample = createRowNode(g.doc, [column], new Map());
  const cell = sample.cellSlots[0];
  if (typeof g.rowClassName === 'string') sample.el.className += ' ' + g.rowClassName;
  if (typeof column.cellClassName === 'string') cell.cellNode.className += ' ' + column.cellClassName;
  if (link) {
    const anchor = g.doc.createElement('a');
    anchor.href = '#';
    cell.contentHost.appendChild(anchor);
  }
  sample.el.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  g.rowsHostEl.appendChild(sample.el);
  try {
    return readCell(cell);
  } finally {
    sample.el.remove();
  }
}

// Para filas sin DOM sólo se pueden resolver reglas controladas.
function resolveAutosizeVisualStyle<T>(column: ColumnRuntime<T>, rowStyle: GridState<T>['rowStyle'], row: T): GridVisualStyle {
  const staticCellStyle = isStyleResolver(column.cellStyle) ? undefined : column.cellStyle;
  const resolvedCellStyle = isStyleResolver(column.cellStyle) ? column.cellStyle(row) : undefined;
  const rowStyleValue = typeof rowStyle === 'function' ? rowStyle(row) : rowStyle;
  return mergeVisualStyles(staticCellStyle, rowStyleValue, resolvedCellStyle);
}

export function resolveAutoSizeSampleRows(count = 0): number {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError('KDataGrid: autoSizeSampleRows must be a non-negative safe integer.');
  }
  return count;
}

function prepareMeasurement<T>(g: GridState<T>, column: ColumnRuntime<T>, mode: AutoSizeMode, sampleSize: number) {
  if (!column.visible || column.kind === 'extension' || column.autoSizeMode === 'fill') return null;
  if (mode === 'fill' || mode === 'none' || mode === 'notSet') return null;

  const displayed = mode === 'displayedCellsExceptHeader' || mode === 'displayedCells';
  const getPreferredWidth = mode === 'columnHeader' ? undefined : column.renderer.getPreferredWidth;
  const limit = Math.max(column.minWidth, Math.min(column.maxWidth, column.maxAutoSizeWidth));
  let preferred: number | undefined;
  const consider = (candidate: number | undefined): void => {
    if (candidate !== undefined && Number.isFinite(candidate)) {
      preferred = Math.max(preferred ?? column.minWidth, candidate);
    }
  };
  if (mode === 'columnHeader' || mode === 'allCells' || mode === 'displayedCells') consider(headerWidth(g, column));

  // La tipografía y los márgenes de la columna se consultan a demanda una vez por ajuste.
  let metrics: CellMetrics | undefined;
  const getMetrics = () => (metrics ??= sampleColumn(g, column));
  const atLimit = () => (preferred ?? column.minWidth) >= limit;
  const measureRow = (sourceIndex: number): void => {
    if (!getPreferredWidth) return;
    const row = g.dataset.getRow(sourceIndex);
    const displayValue = getDisplayValue(column, row);
    const context: WidthContext<T> = {
      row,
      sourceIndex,
      columnIndex: column.columnIndex,
      wrapMode: column.wrapMode,
      resolvedStyle: resolveAutosizeVisualStyle(column, g.rowStyle, row),
      [CELL_METRICS]: getMetrics,
    };
    consider(getPreferredWidth(displayValue, context));
  };

  if (getPreferredWidth) {
    const count = displayed ? sampleSize : g.viewCount;
    for (let i = 0; i < count && !atLimit(); i++) measureRow(sourceIndexAt(g, i));
  }

  return {
    column,
    initialWidth: column.width,
    needsVisible: () => displayed && !!getPreferredWidth && !atLimit(),
    measureVisible(rows: readonly number[]): void {
      for (const sourceIndex of rows) {
        if (atLimit()) break;
        measureRow(sourceIndex);
      }
    },
    apply(first: boolean): boolean {
      const width = Math.min(preferred ?? column.width, limit);
      if (width === column.width || (!first && width < column.width)) return false;
      trackColumnWidth(g, column);
      column.width = width;
      return true;
    },
  };
}

// El prefijo se recorre por índice, sin copiarlo ni construir la inversa del orden.
// Sólo hace falta recordar las filas visibles que quedan fuera de la muestra.
function additionalVisibleRows<T>(g: GridState<T>, prefix: number, seen: Set<number>): number[] {
  const rows: number[] = [];
  const viewport = measureViewport(g);
  for (const node of g.activeRows) {
    const { boundViewIndex, boundSourceIndex } = node;
    if (boundViewIndex === null || boundViewIndex < prefix || boundSourceIndex === null || seen.has(boundSourceIndex)) continue;
    if (!isRowNodeVisible(g, node, viewport)) continue;
    seen.add(boundSourceIndex);
    rows.push(boundSourceIndex);
  }
  return rows;
}

const MAX_GROUP_PASSES = 3;

export function autoSizeColumns<T>(
  g: GridState<T>, columns: readonly ColumnRuntime<T>[], mode?: AutoSizeMode, maxPasses = MAX_GROUP_PASSES,
): boolean {
  syncPresentation(g);
  const prefix = Math.min(g.autoSizeSampleRows, g.viewCount);
  const measurements = columns.map(c => prepareMeasurement(g, c, mode ?? c.autoSizeMode, prefix)).filter(m => m !== null);
  const seen = new Set<number>();

  for (let pass = 0; pass < maxPasses; pass++) {
    const first = pass === 0;
    const pending = prefix < g.viewCount ? measurements.filter(m => m.needsVisible()) : [];
    if (!first && !pending.length) break;

    // Todas las columnas ven la misma ventana. Al cambiar la altura del encabezado
    // o de las filas pueden aparecer otras filas que todavía no aportaron su ancho.
    if (pending.length) {
      if (!first) syncPresentation(g);
      const visible = additionalVisibleRows(g, prefix, seen);
      if (!first && !visible.length) break;
      for (const m of pending) m.measureVisible(visible);
    }
    let changed = false;
    for (const m of measurements) {
      if (m.apply(first)) changed = true;
    }
    if (!changed) break;
    requestPresentation(g, { geometry: true });
  }

  return measurements.some(m => m.column.width !== m.initialWidth);
}

export function autoSizeColumn<T>(g: GridState<T>, columnIndex: number, mode?: AutoSizeMode): boolean {
  return autoSizeColumns(g, [g.columns[columnIndex]], mode, 1);
}
