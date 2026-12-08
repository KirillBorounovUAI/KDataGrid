// Contrato en ../../../../engineering/specs/10-styling.md

import type { GridVisualStyle } from '../types';

const CONTROLLED_CSS_PROP: Record<keyof GridVisualStyle, string> = {
  backgroundColor: 'background-color',
  color: 'color',
  fontWeight: 'font-weight',
  fontStyle: 'font-style',
  textDecoration: 'text-decoration',
  textAlign: 'text-align',
};

const CONTROLLED_KEYS = Object.keys(CONTROLLED_CSS_PROP) as (keyof GridVisualStyle)[];

export function resolveClassNameValue<T>(value: string | ((row: T) => string | undefined) | undefined, row: T): string {
  const resolved = typeof value === 'function' ? value(row) : value;
  return resolved ?? '';
}

export function isStyleResolver<T>(
  value: GridVisualStyle | ((row: T) => GridVisualStyle | undefined) | undefined,
): value is (row: T) => GridVisualStyle | undefined {
  return typeof value === 'function';
}

export function updateConsumerClassName(el: HTMLElement, previous: string, next: string): void {
  if (previous === next) return;
  if (previous) for (const cls of previous.split(/\s+/)) if (cls) el.classList.remove(cls);
  if (next) for (const cls of next.split(/\s+/)) if (cls) el.classList.add(cls);
}

export function applyVisualStyleVars(el: HTMLElement, varPrefix: string, style: GridVisualStyle | undefined): void {
  for (const key of CONTROLLED_KEYS) {
    const cssName = `--kdg-${varPrefix}-${CONTROLLED_CSS_PROP[key]}`;
    const value = style?.[key];
    if (value === undefined) el.style.removeProperty(cssName);
    else el.style.setProperty(cssName, String(value));
  }
}

export function mergeVisualStyles(...layers: (GridVisualStyle | undefined)[]): GridVisualStyle {
  const merged: GridVisualStyle = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of CONTROLLED_KEYS) {
      const value = layer[key];
      if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}
