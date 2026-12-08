// Prueba opcional sobre el core compilado. Requiere Playwright y Chromium.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const core = readFileSync(new URL('../../packages/kdatagrid-core/dist/index.js', import.meta.url));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 600 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().endsWith('/core.js')
    ? route.fulfill({ body: core, contentType: 'text/javascript' })
    : route.fulfill({ body: '<!doctype html><div id="grid" style="height:240px"></div>', contentType: 'text/html' }));
  await page.goto('http://grid.test/');
  await page.addStyleTag({ content: `
    .theme .kdg-header-cell { padding: 4px 17px; gap: 9px; border-left: 2px solid; font: 500 16px Arial; }
    .theme .kdg-header-label { letter-spacing: 1px; }
    .theme .kdg-sort-glyph { font-size: 14px; }
    .theme .kdg-cell { font-size: 19px; padding: 3px 13px; border-right: 0; }
    .theme .kdg-cell.wide { padding-inline: 20px; border-left: 2px solid; font-family: Arial; }
    .theme .kdg-cell.wide .kdg-cell-content-host { letter-spacing: 2px; }
    .theme .kdg-cell a { font-size: 24px; }
    .compact .theme .kdg-cell, .compact .theme .kdg-header-cell { padding-inline: 5px; }
    .theme :is(.kdg-cell, .kdg-header-cell):has(.kdg-selection-checkbox) { padding-inline: 0; }
  ` });
  const counts = await page.evaluate(async () => {
    const { createGrid, createSelectionCheckboxColumn, linkRenderer, imageRenderer } = await import('/core.js');
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    const host = document.querySelector('#grid');
    const header = i => host.querySelector('.kdg-header-cell[data-column-index="' + i + '"]');
    const fits = el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight;
    const api = window.grid = createGrid(host, {
      className: 'theme',
      dataset: [],
      rowStyle: row => row === 0 ? { fontWeight: 900 } : undefined,
      columns: [
        createSelectionCheckboxColumn(),
        { header: 'Nombre completo', valueAccessor: i => i === 0 ? 'A' : 'Información', wrapMode: 'none',
          cellClassName: 'wide', autoSizeMode: 'columnHeader' },
        { header: 'Importe total', valueAccessor: i => i, wrapMode: 'none' },
        { header: 'Enlace', renderer: linkRenderer, valueAccessor: i => i, displayFormatter: () => ({ href: '#', text: 'Ficha extensa' }) },
        { header: 'Imagen', renderer: imageRenderer, valueAccessor: i => i, displayFormatter: () => ({ src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>', width: 70 }) },
        { header: 'Propia', valueAccessor: i => i, renderer: {
          render() {}, getPreferredWidth: (_, { row }) => [87.5, NaN, Infinity][row],
        } },
        { header: 'Dos\nlíneas', valueAccessor: () => 'texto largo\r\ntexto largo', sortable: false },
        { header: 'líneas', valueAccessor: () => 'texto largo', sortable: false },
        { header: 'Tope', valueAccessor: () => 'W'.repeat(100), maxAutoSizeWidth: 72 },
      ],
    });
    const c = api.columns;
    c.autoSizeAll('displayedCells');
    const empty = c.getWidth(1);
    check(c.getWidth(6) === c.getWidth(7), 'El título debe medir la línea más ancha');
    api.data.setDataset([0]);
    c.autoSize(3, 'allCellsExceptHeader');
    const singleLink = c.getWidth(3);
    api.data.setDataset([0, 1, 2]);
    api.sorting.set([{ columnIndex: 2, direction: 'asc' }, { columnIndex: 1, direction: 'desc' }]);
    for (const i of [1, 2]) {
      check(fits(header(i).querySelector('.kdg-header-label')), 'Título recortado al ordenar la grilla inicialmente vacía');
    }
    c.autoSize(1, 'columnHeader');
    check(c.getWidth(1) === empty, 'La casilla o el orden alteraron la medida del título');
    c.setVisible(0, false);
    c.move(1, 2);
    c.autoSize(1, 'columnHeader');
    check(c.getWidth(1) === empty, 'Ocultar la casilla o mover la columna alteró la medida');
    c.autoSizeAll('displayedCellsExceptHeader');
    const normal = c.getWidth(1);
    const content = host.querySelectorAll('.wide .kdg-cell-content-host')[1];
    const range = document.createRange();
    range.selectNodeContents(content);
    const expected = range.getBoundingClientRect().width + 42;
    check(Math.abs(normal - expected) <= 1, 'Tipografía por fila o caja de columna incorrecta ' + normal + ' / ' + expected);
    check(c.getWidth(4) === 96, 'Imagen con padding del tema ' + c.getWidth(4));
    check(c.getWidth(5) === 87.5, 'Ancho exterior propio y medidas no finitas');
    check(c.getWidth(6) === c.getWidth(7), 'Texto multilínea');
    check(c.getWidth(8) === 72, 'Tope de autosize');
    const link = c.getWidth(3);
    check(link >= singleLink && fits(host.querySelector('a').parentElement), 'Fuente propia del enlace');
    host.classList.add('compact');
    c.autoSizeAll('allCellsExceptHeader');
    check(c.getWidth(1) === normal - 30 && c.getWidth(3) === link - 16 && c.getWidth(4) === 80, 'Cambio de densidad ' + [normal, c.getWidth(1), link, c.getWidth(3), c.getWidth(4)]);
    c.autoSize(1, 'columnHeader');
    check(c.getWidth(1) === empty - 24, 'Densidad del encabezado');
    c.setWidth(1, 65);
    window.expectedHeader = empty - 24;
    return { normal, empty };
  });
  await page.locator('[data-column-index="1"] .kdg-resize-handle').dblclick();
  const reads = await page.evaluate(async () => {
    const { createGrid } = await import('/core.js');
    if (window.grid.columns.getWidth(1) !== window.expectedHeader) throw new Error('Doble clic en el separador');
    window.grid.destroy();
    const host = document.querySelector('#grid');
    const api = createGrid(host, {
      dataset: { rowCount: 10000, getRow: i => i },
      columns: [{ header: 'Texto', valueAccessor: i => i === 9999 ? 'W'.repeat(32) : 'abc' }],
    });
    api.columns.autoSize(0, 'displayedCellsExceptHeader');
    const visible = api.columns.getWidth(0);
    const before = host.querySelectorAll('.kdg-row').length;
    let samples = 0;
    const original = window.getComputedStyle;
    window.getComputedStyle = (...args) => {
      if (args[0].matches('.kdg-cell, .kdg-cell-content-host')) samples++;
      return original(...args);
    };
    try {
      api.columns.autoSize(0, 'allCellsExceptHeader');
      if (api.columns.getWidth(0) <= visible) throw new Error('No se midió la última fila');
      if (samples > 4 || host.querySelectorAll('.kdg-row').length !== before) throw new Error('Trabajo de DOM por registro');
    } finally {
      window.getComputedStyle = original;
      api.destroy();
    }
    return { samples, mounted: before };
  });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Autosize verificado en Chromium', browser.version(), counts, reads);
} finally {
  await browser.close();
}
