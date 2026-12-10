// Contrato en ../../../../engineering/specs/10-styling.md

import type { GridOptions } from '../types';
import type { GridState } from './state';
import { syncEmptyColumns } from './columnGeometry';
import { refreshCurrentIndicators } from './visualState';

const STRUCTURAL_ROOT_CLASS = 'kdg-root';

const MANAGED_ROOT_STYLE_PROPERTIES: ReadonlySet<string> = new Set(['--kdg-min-row-height', '--kdg-col-template']);

export interface RootPresentationOptions extends Pick<GridOptions<unknown>, 'className' | 'emptyArea' | 'currentCellIndicator' | 'currentRowIndicator'> {
  style?: object;
}

export interface RootPresentationState extends Pick<RootPresentationOptions, 'emptyArea' | 'currentCellIndicator' | 'currentRowIndicator'> {
  classTokens: readonly string[];
  style: ReadonlyMap<string, string>;
}

export function createRootPresentationState(): RootPresentationState {
  return { classTokens: [], style: new Map() };
}

function parseClassTokens(className: string | undefined): string[] {
  if (!className) return [];
  const tokens: string[] = [];
  for (const token of className.split(/\s+/)) {
    if (token && token !== STRUCTURAL_ROOT_CLASS && !tokens.includes(token)) tokens.push(token);
  }
  return tokens;
}

function collectStyle(style: object | undefined): Map<string, string> {
  const collected = new Map<string, string>();
  if (!style) return collected;
  for (const name of Object.keys(style)) {
    if (MANAGED_ROOT_STYLE_PROPERTIES.has(name)) continue;
    const value = (style as Record<string, unknown>)[name];
    if (value === null || value === undefined || value === '') continue;
    collected.set(name, String(value));
  }
  return collected;
}

function writeStyleProperty(el: HTMLElement, name: string, value: string): void {
  if (name.startsWith('--')) {
    if (value === '') el.style.removeProperty(name);
    else el.style.setProperty(name, value);
  } else {
    (el.style as unknown as Record<string, string>)[name] = value;
  }
}

function sameStyle(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  if (a.size !== b.size) return false;
  const other = b.entries();
  for (const [name, value] of a) {
    const entry = other.next().value as [string, string];
    if (entry[0] !== name || entry[1] !== value) return false;
  }
  return true;
}

export function applyRootPresentation<T>(g: GridState<T>, options: RootPresentationOptions): void {
  const { className, style, emptyArea, currentCellIndicator, currentRowIndicator } = options;
  const el = g.rootEl;
  const previous = g.rootPresentation;

  const classTokens = parseClassTokens(className);
  for (const token of previous.classTokens) if (!classTokens.includes(token)) el.classList.remove(token);
  for (const token of classTokens) if (!previous.classTokens.includes(token)) el.classList.add(token);

  const nextStyle = collectStyle(style);
  if (!sameStyle(previous.style, nextStyle)) {
    for (const name of previous.style.keys()) if (!nextStyle.has(name)) writeStyleProperty(el, name, '');
    for (const [name, value] of nextStyle) writeStyleProperty(el, name, value);
  }

  g.rootPresentation = { classTokens, style: nextStyle, emptyArea, currentCellIndicator, currentRowIndicator };
  if (previous.emptyArea !== emptyArea) {
    el.toggleAttribute('data-kdg-empty-rows', emptyArea === 'rows');
    syncEmptyColumns(g);
  }
  refreshCurrentIndicators(g);
}
