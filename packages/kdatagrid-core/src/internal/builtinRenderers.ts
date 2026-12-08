// Contrato en ../../../../engineering/specs/06-rendering.md

import type { ImageDisplayValue, LinkDisplayValue, Renderer } from '../types';
import { applyNoWrapSubstitution } from './textUtils';
import { cellMetrics, measureTextCellPreferredWidth } from './textMeasure';

function coerceToText(displayValue: unknown): string {
  if (displayValue === null || displayValue === undefined) return '';
  return typeof displayValue === 'string' ? displayValue : String(displayValue);
}

export const textRenderer: Renderer<unknown> = {
  lifetime: 'slot',
  render(contentHost, displayValue, context) {
    let text = coerceToText(displayValue);
    if (context.wrapMode === 'none') text = applyNoWrapSubstitution(text);
    if (contentHost.textContent !== text) contentHost.textContent = text;
  },
  getPreferredWidth(displayValue, context) {
    let text = coerceToText(displayValue);
    if (context.wrapMode === 'none') text = applyNoWrapSubstitution(text);
    return measureTextCellPreferredWidth(text, context);
  },
};

export const imageRenderer: Renderer<unknown> = {
  lifetime: 'slot',
  render(contentHost, displayValue) {
    contentHost.replaceChildren();
    const value = displayValue as ImageDisplayValue | null | undefined;
    if (!value?.src) return;

    const img = document.createElement('img');
    img.src = value.src;
    img.alt = value.alt ?? '';
    img.decoding = 'async';
    img.style.display = 'block';
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    if (typeof value.width === 'number') img.width = value.width;
    if (typeof value.height === 'number') img.height = value.height;
    contentHost.appendChild(img);
  },
  getPreferredWidth(displayValue, context) {
    const value = displayValue as ImageDisplayValue | null | undefined;
    if (!value || typeof value.width !== 'number') return undefined;
    return value.width + cellMetrics(context).inset;
  },
};

export const linkRenderer: Renderer<unknown> = {
  lifetime: 'slot',
  render(contentHost, displayValue) {
    contentHost.replaceChildren();
    const value = displayValue as LinkDisplayValue | null | undefined;
    if (!value) return;

    const a = document.createElement('a');
    a.href = value.href;
    a.textContent = value.text;
    a.tabIndex = -1;
    if (value.target) a.target = value.target;
    if (value.rel) a.rel = value.rel;
    contentHost.appendChild(a);
  },
  getPreferredWidth(displayValue, context) {
    const value = displayValue as LinkDisplayValue | null | undefined;
    if (!value) return undefined;
    let text = value.text;
    if (context.wrapMode === 'none') text = applyNoWrapSubstitution(text);
    return measureTextCellPreferredWidth(text, context);
  },
  activate(displayValue) {
    const value = displayValue as LinkDisplayValue | null | undefined;
    if (!value?.href) return;
    const a = document.createElement('a');
    a.href = value.href;
    a.rel = value.rel ?? '';
    a.target = value.target ?? '_self';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  },
};
