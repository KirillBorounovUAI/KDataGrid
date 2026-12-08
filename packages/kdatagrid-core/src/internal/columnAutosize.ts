// Contrato en ../../../../engineering/specs/03-columns.md

import type { AutoSizeMode, GridVisualStyle } from '../types';
import type { GridState } from './state';
import type { ColumnRuntime } from './columns';
import { formatHeaderTextForMeasurement, getDisplayValue } from './columns';
import { measureTextWidth, readFontFromElement } from './textMeasure';
import { isStyleResolver, mergeVisualStyles } from './styling';
import { sourceIndexAt } from './sortEngine';
import { isRowNodeVisible } from './geometryQueries';
import { measureViewport } from './verticalGeometry';
import { trackColumnWidth } from './transaction';
import { requestPresentation } from './pending';

interface CellChrome {
  horizontalPadding: number;
  borderWidth: number;
}

function getCellChrome<T>(g: GridState<T>): CellChrome {
  const sample = g.rowsHostEl.querySelector('.kdg-cell');
  if (!sample) return { horizontalPadding: 20, borderWidth: 1 };
  const style = getComputedStyle(sample);
  const paddingLeft = parseFloat(style.paddingLeft) || 0;
  const paddingRight = parseFloat(style.paddingRight) || 0;
  const borderRight = parseFloat(style.borderRightWidth) || 0;
  return { horizontalPadding: paddingLeft + paddingRight, borderWidth: borderRight };
}

function getHeaderFont<T>(g: GridState<T>, columnIndex: number): string {
  const sample = g.headerContentEl.querySelector(`.kdg-header-cell[data-column-index="${columnIndex}"]`);
  return sample ? readFontFromElement(sample) : '600 13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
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
    if (typeof candidate !== 'number') return;
    preferred = preferred === null ? candidate : Math.max(preferred, candidate);
  };

  if (includeHeader) {
    const chrome = getCellChrome(g);
    const headerFont = getHeaderFont(g, column.columnIndex);
    const headerTextWidth = measureTextWidth(formatHeaderTextForMeasurement(column), headerFont);
    consider(Math.ceil(headerTextWidth) + chrome.horizontalPadding + chrome.borderWidth);
  }

  if (includeCells) {
    const getPreferredWidth = column.renderer.getPreferredWidth;
    if (getPreferredWidth) {
      if (displayedOnly) {
        const viewport = measureViewport(g);
        for (const node of g.activeRows) {
          if (node.boundSourceIndex === null || !isRowNodeVisible(g, node, viewport)) continue;
          const row = g.dataset.getRow(node.boundSourceIndex);
          const displayValue = getDisplayValue(column, row);
          consider(
            getPreferredWidth(displayValue, {
              row,
              sourceIndex: node.boundSourceIndex,
              columnIndex: column.columnIndex,
              wrapMode: column.wrapMode,
              resolvedStyle: resolveAutosizeVisualStyle(column, g.rowStyle, row),
            }),
          );
        }
      } else {
        for (let viewIndex = 0; viewIndex < g.viewCount; viewIndex++) {
          const sourceIndex = sourceIndexAt(g, viewIndex);
          const row = g.dataset.getRow(sourceIndex);
          const displayValue = getDisplayValue(column, row);
          consider(
            getPreferredWidth(displayValue, {
              row,
              sourceIndex,
              columnIndex: column.columnIndex,
              wrapMode: column.wrapMode,
              resolvedStyle: resolveAutosizeVisualStyle(column, g.rowStyle, row),
            }),
          );
        }
      }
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
