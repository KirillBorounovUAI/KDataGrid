// Contrato en ../../../../engineering/specs/01-core.md

import { ensureStylesInjected } from './style';

export interface GridDom {
  doc: Document;
  rootEl: HTMLDivElement;
  headerViewportEl: HTMLDivElement;
  headerContentEl: HTMLDivElement;
  bodyViewportEl: HTMLDivElement;
  rowsHostEl: HTMLDivElement;
  scrollbarTrackEl: HTMLDivElement;
  scrollbarThumbEl: HTMLDivElement;
  focusExitEl: HTMLDivElement;
}

export function buildGridDom(container: HTMLElement): GridDom {
  const doc = container.ownerDocument;
  ensureStylesInjected(doc);

  const rootEl = doc.createElement('div');
  rootEl.className = 'kdg-root';
  rootEl.tabIndex = 0;

  const headerRowEl = doc.createElement('div');
  headerRowEl.className = 'kdg-header-row';

  const headerViewportEl = doc.createElement('div');
  headerViewportEl.className = 'kdg-header-viewport';
  const headerContentEl = doc.createElement('div');
  headerContentEl.className = 'kdg-header-content';
  headerViewportEl.appendChild(headerContentEl);

  const headerSpacerEl = doc.createElement('div');
  headerSpacerEl.className = 'kdg-header-spacer';

  headerRowEl.appendChild(headerViewportEl);
  headerRowEl.appendChild(headerSpacerEl);

  const bodyRowEl = doc.createElement('div');
  bodyRowEl.className = 'kdg-body-row';

  const bodyViewportEl = doc.createElement('div');
  bodyViewportEl.className = 'kdg-body-viewport';
  bodyViewportEl.tabIndex = -1;
  const rowsHostEl = doc.createElement('div');
  rowsHostEl.className = 'kdg-rows-host';
  rowsHostEl.style.cssText = 'position:absolute;top:0;bottom:0;left:0;overflow-x:visible;overflow-y:clip;';
  bodyViewportEl.appendChild(rowsHostEl);

  const scrollbarTrackEl = doc.createElement('div');
  scrollbarTrackEl.className = 'kdg-vscrollbar-track';
  const scrollbarThumbEl = doc.createElement('div');
  scrollbarThumbEl.className = 'kdg-vscrollbar-thumb';
  scrollbarTrackEl.appendChild(scrollbarThumbEl);

  bodyRowEl.appendChild(bodyViewportEl);
  bodyRowEl.appendChild(scrollbarTrackEl);

  const focusExitEl = doc.createElement('div');
  focusExitEl.className = 'kdg-focus-exit';
  focusExitEl.tabIndex = 0;
  focusExitEl.setAttribute('aria-hidden', 'true');
  focusExitEl.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:hidden;outline:none;';

  rootEl.appendChild(headerRowEl);
  rootEl.appendChild(bodyRowEl);
  rootEl.appendChild(focusExitEl);
  container.appendChild(rootEl);

  return {
    doc,
    rootEl,
    headerViewportEl,
    headerContentEl,
    bodyViewportEl,
    rowsHostEl,
    scrollbarTrackEl,
    scrollbarThumbEl,
    focusExitEl,
  };
}
