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
import { trackColumnWidth } from './transaction';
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

export function computePreferredWidth<T>(g: GridState<T>, column: ColumnRuntime<T>, mode: AutoSizeMode): number | null {
  if (column.kind === 'extension') return null;
  if (mode === 'fill' || mode === 'none' || mode === 'notSet') return null;

  const includeHeader = mode === 'columnHeader' || mode === 'allCells' || mode === 'displayedCells';
  const includeCells = mode !== 'columnHeader';
  const displayedOnly = mode === 'displayedCellsExceptHeader' || mode === 'displayedCells';

  let preferred: number | null = null;
  const consider = (candidate: number | undefined): void => {
    if (typeof candidate !== 'number' || !Number.isFinite(candidate)) return;
    preferred = preferred === null ? candidate : Math.max(preferred, candidate);
  };

  if (includeHeader) consider(headerWidth(g, column));

  const getPreferredWidth = column.renderer.getPreferredWidth;
  if (includeCells && getPreferredWidth) {
    // Sólo los renderers que necesitan la caja de la columna piden esta lectura.
    let metrics: CellMetrics | undefined;
    const getMetrics = () => (metrics ??= sampleColumn(g, column));
    const measureRow = (sourceIndex: number): void => {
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

    if (displayedOnly) {
      const viewport = measureViewport(g);
      for (const node of g.activeRows) {
        if (node.boundSourceIndex !== null && isRowNodeVisible(g, node, viewport)) measureRow(node.boundSourceIndex);
      }
    } else {
      for (let viewIndex = 0; viewIndex < g.viewCount; viewIndex++) measureRow(sourceIndexAt(g, viewIndex));
    }
  }

  return preferred === null ? column.width : preferred;
}

export function autoSizeColumn<T>(g: GridState<T>, columnIndex: number, modeOverride?: AutoSizeMode): boolean {
  const column = g.columns[columnIndex];
  if (!column || !column.visible) return false;
  if (column.autoSizeMode === 'fill') return false;

  const preferred = computePreferredWidth(g, column, modeOverride ?? column.autoSizeMode);
  if (preferred === null) return false;

  const autoSizeMax = Math.min(column.maxWidth, column.maxAutoSizeWidth);
  const next = Math.max(column.minWidth, Math.min(preferred, autoSizeMax));
  if (next === column.width) return false;

  trackColumnWidth(g, column);
  column.width = next;
  requestPresentation(g, { geometry: true });
  return true;
}
