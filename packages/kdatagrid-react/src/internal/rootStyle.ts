// Contrato en ../../../../engineering/specs/14-react.md

import type { CSSProperties } from 'react';

const UNITLESS_PROPERTIES: ReadonlySet<string> = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'boxFlex',
  'boxFlexGroup',
  'boxOrdinalGroup',
  'columnCount',
  'columns',
  'flex',
  'flexGrow',
  'flexPositive',
  'flexShrink',
  'flexNegative',
  'flexOrder',
  'gridArea',
  'gridRow',
  'gridRowEnd',
  'gridRowSpan',
  'gridRowStart',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnSpan',
  'gridColumnStart',
  'fontWeight',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'scale',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
  'fillOpacity',
  'floodOpacity',
  'stopOpacity',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
]);

function isUnitless(name: string): boolean {
  if (UNITLESS_PROPERTIES.has(name)) return true;
  const unprefixed = name.replace(/^(?:Webkit|Moz|ms|O)(?=[A-Z])/, '');
  return unprefixed !== name && UNITLESS_PROPERTIES.has(unprefixed.charAt(0).toLowerCase() + unprefixed.slice(1));
}

// El core recibe CSS del DOM. Convertir los números con las mismas excepciones de unidades que React.
export function toRootStyle(style: CSSProperties | undefined): Record<string, string> | undefined {
  if (!style) return undefined;
  const rootStyle: Record<string, string> = {};
  for (const name of Object.keys(style)) {
    const value: unknown = (style as Record<string, unknown>)[name];
    if (value === null || value === undefined || typeof value === 'boolean' || value === '') continue;
    const needsUnit = typeof value === 'number' && value !== 0 && !name.startsWith('--') && !isUnitless(name);
    rootStyle[name] = needsUnit ? `${value}px` : String(value).trim();
  }
  return rootStyle;
}
