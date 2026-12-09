// Contrato en ../../../../engineering/specs/10-styling.md

import { SCROLLBAR_WIDTH_PX, SCROLLBAR_MIN_THUMB_PX, DEFAULT_MIN_ROW_HEIGHT_PX } from './constants';

const STYLE_ELEMENT_ID = 'kdatagrid-core-styles';

const CSS = `
/* Los valores de reserva se resuelven al usar cada color para que el tema pueda heredarse. */
.kdg-root {
  --_kdg-bg-color: #ffffff;
  --_kdg-fg-color: #1a1a1a;
  --_kdg-header-bg-color: #f2f4f7;
  --_kdg-border-color: #d0d5dd;
  --_kdg-border-color-soft: #eaecf0;
  --_kdg-row-alternate-bg: #f8fafc;
  --_kdg-row-hover-bg: #eef2f6;
  --_kdg-row-selected-bg: #dbeafe;
  --_kdg-current-accent-color: #2563eb;
  --_kdg-scrollbar-track-color: #f2f4f7;
  --_kdg-scrollbar-thumb-color: #98a2b3;
  --_kdg-scrollbar-thumb-hover-color: #667085;
  --kdg-col-template: 0px;
  --kdg-min-row-height: ${DEFAULT_MIN_ROW_HEIGHT_PX}px;
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;

  width: 100%;
  height: 100%;
  border: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  font-size: 13px;
  color: var(--kdg-fg-color, var(--_kdg-fg-color));
  background: var(--kdg-bg-color, var(--_kdg-bg-color));
  overflow: hidden;
}

.kdg-root:focus {
  outline: 2px solid var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
  outline-offset: -2px;
}

/* El indicador interior complementa el outline cuando el contenedor lo recorta. */
.kdg-root:focus::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
  pointer-events: none;
}

.kdg-root:focus:not(:focus-visible) {
  outline: none;
}

.kdg-root:focus:not(:focus-visible)::after {
  content: none;
}

.kdg-header-row {
  display: flex;
  flex-direction: row;
  flex: 0 0 auto;
}

.kdg-header-viewport {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  border-bottom: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
  background: var(--kdg-header-bg-color, var(--_kdg-header-bg-color));
  box-sizing: border-box;
}

.kdg-header-spacer {
  flex: 0 0 ${SCROLLBAR_WIDTH_PX}px;
  width: ${SCROLLBAR_WIDTH_PX}px;
  box-sizing: border-box;
  border-bottom: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
  border-left: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
  background: var(--kdg-header-bg-color, var(--_kdg-header-bg-color));
}

.kdg-header-content {
  display: grid;
  grid-template-columns: var(--kdg-col-template);
  width: max-content;
  min-width: 100%;
}

.kdg-header-cell {
  position: relative;

  grid-row: 1;
  padding: 8px 10px;
  border-right: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
  box-sizing: border-box;
  min-height: 1px;
  user-select: none;
  display: flex;
  align-items: center;
  gap: 4px;

  background-color: var(--kdg-header-cell-background-color, transparent);
  color: var(--kdg-header-cell-color, inherit);
  font-weight: var(--kdg-header-cell-font-weight, 600);
  font-style: var(--kdg-header-cell-font-style, normal);
  text-decoration: var(--kdg-header-cell-text-decoration, none);
  text-align: var(--kdg-header-cell-text-align, left);
}

.kdg-header-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

@media (any-hover: hover) {
  .kdg-header-actionable:hover:not(:has(.kdg-resize-handle:hover, .kdg-resize-handle-active)) {
    --_kdg-header-tint: var(--kdg-header-hover-bg, color-mix(in srgb, currentColor 7%, transparent));
    background-image: linear-gradient(var(--_kdg-header-tint), var(--_kdg-header-tint));
  }
}

.kdg-header-cell-dragging {
  opacity: 0.5;
}

.kdg-header-cell-drop-target {
  outline: 2px dashed var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
  outline-offset: -2px;
}

.kdg-sort-glyph {
  color: var(--kdg-accent-color, inherit);
  flex: 0 0 auto;
  font-size: 11px;
  opacity: 0.8;
}

/* right: 0 termina antes del borde. La caja transparente lo cubre y el
   espaciador lleva el origen del agarre hasta su extremo, incluso sin borde. */
.kdg-resize-edge {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 0;
  display: flex;
  border-right: inherit;
  border-right-color: transparent;
  transform: translateX(100%);
  pointer-events: none;
  z-index: 1;
}

.kdg-resize-edge::before {
  content: '';
  border-right: inherit;
}

.kdg-resize-handle {
  position: relative;
  flex: 0 0 7px;
  margin-left: -4px;
  pointer-events: auto;
  cursor: col-resize;
  touch-action: none;
}

.kdg-resize-handle:hover::after,
.kdg-resize-handle-active::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  width: 3px;
  margin: 0 auto;
  background: var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
}

/* La última franja queda entera dentro de la columna. Tanto la marca
   del tema como el resaltado de arrastre terminan en el mismo borde. */
.kdg-root .kdg-header-cell .kdg-resize-handle.kdg-resize-handle-last {
  margin-left: -7px;
  background-position-x: right;
}

.kdg-resize-handle.kdg-resize-handle-last::after {
  margin-right: 0;
}

.kdg-body-row {
  display: flex;
  flex-direction: row;
  flex: 1 1 auto;
  min-height: 0;
}

.kdg-body-viewport {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  box-sizing: border-box;
}

.kdg-rows-host {
  width: max-content;
  min-width: 100%;
}

.kdg-row {
  display: grid;
  grid-template-columns: var(--kdg-col-template);

  width: max-content;
  box-sizing: border-box;

  min-height: var(--kdg-min-row-height, 1px);
  border-bottom: 1px solid var(--kdg-border-color-soft, var(--_kdg-border-color-soft));

  user-select: none;
}

.kdg-row-current {
  position: relative;
}

.kdg-row-current::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 3px;
  background: var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
  pointer-events: none;
}

.kdg-cell {
  display: flex;

  grid-row: 1;

  align-items: center;
  padding: 6px 10px;
  line-height: 1.4;
  border-right: 1px solid var(--kdg-border-color-soft, var(--_kdg-border-color-soft));
  box-sizing: border-box;
  min-height: 1px;
  overflow: hidden;

  --kdg-eff-background-color: var(--kdg-static-background-color, transparent);
  background-color: var(--kdg-cell-background-color, var(--kdg-row-background-color, var(--kdg-eff-background-color)));
  color: var(--kdg-cell-color, var(--kdg-row-color, var(--kdg-static-color, inherit)));
  font-weight: var(--kdg-cell-font-weight, var(--kdg-row-font-weight, var(--kdg-static-font-weight, normal)));
  font-style: var(--kdg-cell-font-style, var(--kdg-row-font-style, var(--kdg-static-font-style, normal)));
  text-decoration: var(--kdg-cell-text-decoration, var(--kdg-row-text-decoration, var(--kdg-static-text-decoration, none)));
  text-align: var(--kdg-cell-text-align, var(--kdg-row-text-align, var(--kdg-static-text-align, left)));
}

.kdg-row-alternate .kdg-cell {
  --kdg-eff-background-color: var(--kdg-static-background-color, var(--kdg-row-alternate-bg, var(--_kdg-row-alternate-bg)));
}

.kdg-row:hover .kdg-cell {
  background-color: var(--kdg-row-hover-bg, var(--_kdg-row-hover-bg));
}

.kdg-row-selected .kdg-cell,
.kdg-row-selected:hover .kdg-cell {
  background-color: var(--kdg-row-selected-bg, var(--_kdg-selection-tint, var(--_kdg-row-selected-bg)));
}

/* Sin acento, la mezcla queda indefinida y var() conserva el fondo original del esquema. */
@supports (color: color-mix(in srgb, red, white)) {
  .kdg-row-selected .kdg-cell {
    --_kdg-selection-tint: color-mix(in srgb, var(--kdg-accent-color) 16%, var(--kdg-bg-color, var(--_kdg-bg-color)));
  }
}

.kdg-cell-content-host {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

.kdg-cell-current {
  outline: 2px solid var(--kdg-current-accent-color, var(--kdg-accent-color, var(--_kdg-current-accent-color)));
  outline-offset: -2px;
}

.kdg-rows-host[data-kdg-hide-cell] > .kdg-row > .kdg-cell-current {
  outline: none;
}

.kdg-rows-host[data-kdg-hide-row-mark] > .kdg-row-current::after {
  display: none;
}

.kdg-wrap-none {
  white-space: nowrap;
  text-overflow: ellipsis;
}

.kdg-wrap-word {
  white-space: pre-wrap;
  overflow-wrap: normal;
  word-break: normal;
}

.kdg-wrap-anywhere {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.kdg-vscrollbar-track {
  position: relative;
  flex: 0 0 ${SCROLLBAR_WIDTH_PX}px;
  width: ${SCROLLBAR_WIDTH_PX}px;

  box-sizing: border-box;
  background: var(--kdg-scrollbar-track-color, var(--_kdg-scrollbar-track-color));
  border-left: 1px solid var(--kdg-border-color, var(--_kdg-border-color));
}

.kdg-vscrollbar-thumb {
  position: absolute;
  left: 2px;
  right: 2px;
  top: 0;
  min-height: ${SCROLLBAR_MIN_THUMB_PX}px;
  border-radius: 5px;
  cursor: pointer;
  touch-action: none;
}

/* Sólo cambia el dibujo. Toda la caja del pulgar sigue disponible para arrastrar. */
.kdg-vscrollbar-thumb::before {
  content: '';
  position: absolute;
  inset: 0;
  margin-inline: auto;
  min-width: 1px;
  max-width: 100%;
  width: var(--kdg-scrollbar-thumb-width, 100%);
  border-radius: inherit;
  background: var(--kdg-scrollbar-thumb-color, var(--_kdg-scrollbar-thumb-color));
  pointer-events: none;
}

.kdg-vscrollbar-thumb:hover::before,
.kdg-vscrollbar-thumb:active::before {
  width: var(--kdg-scrollbar-thumb-hover-width, var(--kdg-scrollbar-thumb-width, 100%));
  background: var(--kdg-scrollbar-thumb-hover-color, var(--_kdg-scrollbar-thumb-hover-color));
}

.kdg-extension-header-host {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-inline: auto;
}

.kdg-selection-checkbox {
  accent-color: var(--kdg-accent-color, inherit);
  display: block;
  margin: 0 auto;
  cursor: pointer;
}

@supports (color: light-dark(#000, #fff)) {
  .kdg-root {
    --_kdg-bg-color: light-dark(#ffffff, #16181c);
    --_kdg-fg-color: light-dark(#1a1a1a, #e6e8eb);
    --_kdg-header-bg-color: light-dark(#f2f4f7, #1f2227);
    --_kdg-border-color: light-dark(#d0d5dd, #3a3f46);
    --_kdg-border-color-soft: light-dark(#eaecf0, #2c3036);
    --_kdg-row-alternate-bg: light-dark(#f8fafc, #1b1e23);
    --_kdg-row-hover-bg: light-dark(#eef2f6, #22262c);
    --_kdg-row-selected-bg: light-dark(#dbeafe, #1e3a5f);
    --_kdg-current-accent-color: light-dark(#2563eb, #60a5fa);
    --_kdg-scrollbar-track-color: light-dark(#f2f4f7, #1f2227);
    --_kdg-scrollbar-thumb-color: light-dark(#98a2b3, #4b5158);
    --_kdg-scrollbar-thumb-hover-color: light-dark(#667085, #6b7280);
  }
}
`;

export function ensureStylesInjected(doc: Document): void {
  if (doc.getElementById(STYLE_ELEMENT_ID)) return;
  const styleEl = doc.createElement('style');
  styleEl.id = STYLE_ELEMENT_ID;
  styleEl.textContent = CSS;
  doc.head.appendChild(styleEl);
}
