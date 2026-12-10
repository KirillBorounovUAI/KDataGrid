// Contrato en ../../../../engineering/specs/01-core.md

import { ensureStylesInjected } from './style';

export interface GridDom {
  doc: Document;
  rootEl: HTMLDivElement;
  scrollViewportEl: HTMLDivElement;
  headerViewportEl: HTMLDivElement;
  headerContentEl: HTMLDivElement;
  bodyViewportEl: HTMLDivElement;
  rowsHostEl: HTMLDivElement;
  emptyAreaEl: HTMLDivElement;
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

  const scrollViewportEl = doc.createElement('div');
  scrollViewportEl.className = 'kdg-scroll-viewport';
  scrollViewportEl.tabIndex = -1;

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

  const bodyRowEl = doc.createElement('div');
  bodyRowEl.className = 'kdg-body-row';

  const bodyViewportEl = doc.createElement('div');
  bodyViewportEl.className = 'kdg-body-viewport';
  const rowsHostEl = doc.createElement('div');
  rowsHostEl.className = 'kdg-rows-host';
  rowsHostEl.style.cssText = 'position:absolute;top:0;bottom:0;left:0;overflow-x:visible;overflow-y:clip;';
  const emptyAreaEl = doc.createElement('div');
  emptyAreaEl.className = 'kdg-empty-area';
  emptyAreaEl.setAttribute('aria-hidden', 'true');
  emptyAreaEl.inert = true;
  bodyViewportEl.append(rowsHostEl, emptyAreaEl);

  const scrollbarTrackEl = doc.createElement('div');
  scrollbarTrackEl.className = 'kdg-vscrollbar-track';
  const scrollbarThumbEl = doc.createElement('div');
  scrollbarThumbEl.className = 'kdg-vscrollbar-thumb';
  scrollbarTrackEl.appendChild(scrollbarThumbEl);

  bodyRowEl.appendChild(bodyViewportEl);
  const contentEl = doc.createElement('div');
  contentEl.className = 'kdg-scroll-content';
  contentEl.append(headerRowEl, bodyRowEl);
  scrollViewportEl.appendChild(contentEl);

  const focusExitEl = doc.createElement('div');
  focusExitEl.className = 'kdg-focus-exit';
  focusExitEl.tabIndex = 0;
  focusExitEl.setAttribute('aria-hidden', 'true');
  focusExitEl.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:hidden;outline:none;';

  rootEl.append(scrollViewportEl, headerSpacerEl, scrollbarTrackEl);
  rootEl.appendChild(focusExitEl);
  container.appendChild(rootEl);

  return {
    doc,
    rootEl,
    scrollViewportEl,
    headerViewportEl,
    headerContentEl,
    bodyViewportEl,
    rowsHostEl,
    emptyAreaEl,
    scrollbarTrackEl,
    scrollbarThumbEl,
    focusExitEl,
  };
}
