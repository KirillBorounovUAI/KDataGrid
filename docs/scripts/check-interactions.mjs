// Prueba opcional sobre el manual y el core compilados. Requiere Playwright y Chromium.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const core = readFileSync(new URL('../../packages/kdatagrid-core/dist/index.js', import.meta.url));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
try {
  const page = await browser.newPage({ hasTouch: true });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const serve = route => {
    const url = new URL(route.request().url());
    if (url.host !== 'manual.test') return route.abort();
    if (url.pathname === '/test') return route.fulfill({ contentType: 'text/html', body: '<div style="height:320px"></div>' });
    if (url.pathname === '/core.js') return route.fulfill({ contentType: 'text/javascript', body: core });
    const file = path.resolve(dist, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(dist) || !existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  };
  await page.route('**/*', serve);

  // El contexto táctil no anuncia hover. Comprobar el puntero en otra página.
  const mouse = await browser.newPage();
  mouse.on('pageerror', error => errors.push(error.message));
  await mouse.route('**/*', serve);
  await checkHeaders(mouse);
  await mouse.close();

  async function mount(multiSelect = true, indicators = {}) {
    await page.goto('http://manual.test/test');
    await page.evaluate(async ({ multiSelect, indicators }) => {
      const { createGrid, createSelectionCheckboxColumn } = await import('/core.js');
      const api = window.grid = createGrid(document.querySelector('div'), {
        dataset: ['C', 'A', 'D', 'B'], multiSelect, ...indicators,
        columns: [
          { header: 'Nombre', valueAccessor: row => row },
          { header: 'Fija', valueAccessor: row => row, sortable: false },
          createSelectionCheckboxColumn(),
          { header: 'Grupo', valueAccessor: () => 'Grupo' },
        ],
      });
      window.sorts = [];
      window.selections = [];
      api.on('sortChange', event => window.sorts.push(event.reason));
      api.on('selectionChange', event => window.selections.push(event.reason));
      for (const name of ['keyDown', 'click']) api.on(name, event => {
        if (window.cancelGrid) event.preventGridDefault();
      });
      document.addEventListener('keydown', event => { window.prevented = event.defaultPrevented; });
      api.focus();
    }, { multiSelect, indicators });
  }

  const selected = () => page.evaluate(() => [...window.grid.selection.getSnapshot().sourceIndices()]);
  const cell = name => page.locator('.kdg-row .kdg-cell:first-child').getByText(name, { exact: true });
  const press = async (key, prevented) => {
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => window.prevented), prevented, key);
  };

  async function indicators(outline, bar) {
    const actual = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.kdg-cell-current')).outlineStyle !== 'none',
      getComputedStyle(document.querySelector('.kdg-row-current'), '::after').display !== 'none',
    ]);
    assert.deepEqual(actual, [outline, bar]);
  }

  await mount(true, { currentCellIndicator: 'keyboard', currentRowIndicator: 'auto' });
  await indicators(false, true); // focus() por API
  await cell('C').click();
  await press('x', false);
  await page.evaluate(() => { window.cancelGrid = true; });
  await press('ArrowRight', false);
  await page.evaluate(() => { window.cancelGrid = false; });
  await indicators(false, true);
  await press('ArrowLeft', true); // límite, sin cambiar de celda
  await indicators(true, false);
  await page.mouse.move(0, 0);
  await page.keyboard.press('Control+c');
  await indicators(true, false);
  await cell('C').click();
  await indicators(false, true);
  await press('ArrowRight', true);
  await indicators(true, true);
  await page.evaluate(() => window.grid.columns.move(1, 0));
  await indicators(true, false);
  await page.evaluate(() => window.grid.columns.move(2, 0)); // casilla
  await indicators(true, true);
  await page.evaluate(() => window.grid.columns.setVisible(2, false));
  await indicators(true, false);
  await page.evaluate(() => {
    document.body.prepend(document.createElement('button'));
    document.body.append(document.createElement('button'));
    document.body.firstElementChild.focus();
  });
  await indicators(false, true);
  await page.keyboard.press('Tab');
  await indicators(true, false);
  await page.evaluate(() => document.body.lastElementChild.focus());
  await page.keyboard.press('Shift+Tab');
  await indicators(true, false);
  await page.locator('.kdg-cell-current').tap();
  await indicators(false, true);
  assert.deepEqual(await selected(), [0]);
  assert.deepEqual(await page.evaluate(() => window.grid.navigation.getCurrentCell()), { sourceIndex: 0, columnIndex: 1 });
  // Un control de cabecera también puede recibir teclas de navegación y luego perder el foco.
  await page.evaluate(() => {
    const button = document.createElement('button');
    document.querySelector('.kdg-header-cell').append(button);
    button.focus();
  });
  await press('ArrowRight', true);
  await indicators(true, true);
  await page.evaluate(() => document.body.lastElementChild.focus());
  await indicators(false, true);

  await mount(true, { currentCellIndicator: 'never', currentRowIndicator: 'never' });
  await press('ArrowDown', true);
  await indicators(false, false);
  assert.deepEqual(await selected(), [1]);
  await mount();
  await indicators(true, true);
  await cell('C').click();
  for (const [direction, glyph, order] of [['asc', '▲', 'ABCD'], ['desc', '▼', 'DCBA'], [null, '', 'CADB']]) {
    await press('F3', true);
    assert.deepEqual(await page.evaluate(() => window.grid.sorting.get()), direction ? [{ columnIndex: 0, direction }] : []);
    assert.equal(await page.locator('.kdg-sort-glyph').first().textContent(), glyph);
    assert.equal((await page.locator('.kdg-row .kdg-cell:first-child').allTextContents()).join(''), order);
    assert.deepEqual(await page.evaluate(() => window.grid.navigation.getCurrentCell()), { sourceIndex: 0, columnIndex: 0 });
    assert.deepEqual(await selected(), [0]);
  }
  await page.evaluate(() => { window.cancelGrid = true; });
  await press('F3', false);
  await page.evaluate(() => { window.cancelGrid = false; });
  await press('Shift+F3', false);
  await page.keyboard.press('ArrowRight');
  await press('F3', false);
  await page.keyboard.press('ArrowRight');
  await press('F3', false);
  await page.evaluate(() => window.grid.navigation.clearCurrentCell());
  await press('F3', false);
  assert.deepEqual(await page.evaluate(() => window.sorts), ['keyboard', 'keyboard', 'keyboard']);
  await page.locator('.kdg-header-cell').first().click();
  assert.deepEqual(await page.evaluate(() => window.sorts.at(-1)), 'pointer');

  for (const modifier of ['Control', 'Meta']) {
    await mount();
    await cell('C').click();
    await page.evaluate(() => { window.cancelGrid = true; });
    await press(modifier + '+a', false);
    assert.deepEqual(await selected(), [0]);
    await page.evaluate(() => { window.cancelGrid = false; window.getSelection().removeAllRanges(); });
    await press(modifier + '+a', true);
    assert.deepEqual(await selected(), [0, 1, 2, 3]);
    await cell('C').click();
    // Un control de encabezado puede conservar el foco. En el body se devuelve a la raíz.
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.value = 'Editar';
      document.querySelector('.kdg-extension-header-host').append(input);
      input.focus();
    });
    await press(modifier + '+a', false);
    assert.deepEqual(await selected(), [0]);
    const group = page.locator('.kdg-header-cell').last();
    await group.click();
    const first = page.locator('.kdg-header-cell').first();
    for (const direction of ['asc', 'desc', null]) {
      await first.click({ modifiers: [modifier] });
      const expected = [{ columnIndex: 3, direction: 'asc' }];
      if (direction) expected.push({ columnIndex: 0, direction });
      assert.deepEqual(await page.evaluate(() => window.grid.sorting.get()), expected);
    }

    await mount();
    await cell('A').click({ modifiers: [modifier, 'Shift'] });
    await cell('B').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), [1, 2, 3]);
    await cell('C').click();
    await cell('D').click({ modifiers: [modifier] });
    assert.deepEqual(await selected(), [0, 2]);
    await cell('B').click({ modifiers: [modifier, 'Shift'] });
    assert.deepEqual(await selected(), [0, 2, 3]);
    await cell('D').click({ modifiers: [modifier] });
    assert.deepEqual(await selected(), [0, 3]);
    assert.deepEqual(await page.evaluate(() => window.grid.navigation.getCurrentCell()), { sourceIndex: 2, columnIndex: 0 });
    await page.evaluate(() => { window.cancelGrid = true; });
    await cell('A').click({ modifiers: [modifier] });
    assert.deepEqual(await selected(), [0, 3]);
    await page.evaluate(() => { window.cancelGrid = false; window.selections = []; });
    await page.locator('.kdg-selection-checkbox-row').nth(1).click({ modifiers: [modifier] });
    assert.deepEqual(await selected(), [0, 1, 3]);
    assert.deepEqual(await page.evaluate(() => window.selections), ['checkbox']);
    await mount(false);
    await cell('C').click();
    await cell('D').click({ modifiers: [modifier] });
    assert.deepEqual(await selected(), [2]);
  }

  // Afinar el dibujo deja disponible el margen transparente para iniciar el arrastre.
  await mount();
  await page.evaluate(() => {
    document.querySelector('div').style.width = '280px';
    window.grid.data.setDataset(Array.from({ length: 100 }, (_, i) => String(i)));
    window.grid.columns.setWidth(0, 560);
  });
  const thumb = page.locator('.kdg-vscrollbar-thumb');
  const track = await page.locator('.kdg-vscrollbar-track').boundingBox();
  const target = await thumb.boundingBox();
  const width = () => thumb.evaluate(el => parseFloat(getComputedStyle(el, '::before').width));
  const setTheme = (name, value) => page.evaluate(([name, value]) => {
    document.body.style.setProperty(name, value);
  }, [name, value]);
  const normalWidth = '--kdg-scrollbar-thumb-width';
  const hoverWidth = '--kdg-scrollbar-thumb-hover-width';
  const viewport = page.locator('.kdg-body-viewport');
  await viewport.evaluate(el => { el.scrollLeft = 75; });
  assert.equal(await width(), target.width);
  await setTheme(normalWidth, '4px');
  assert.equal(await width(), 4);
  await page.mouse.move(target.x + 1, target.y + target.height / 2);
  assert.equal(await width(), 4);
  await setTheme(hoverWidth, '6px');
  assert.equal(await width(), 6);
  assert.deepEqual(await thumb.boundingBox(), target);
  await page.mouse.down();
  await page.mouse.move(track.x - 50, track.y + track.height + 5);
  assert.equal(await width(), 6);
  assert.ok(await page.evaluate(() => window.grid.viewport.isRowVisible(99)));
  await page.mouse.move(track.x - 50, track.y - 5);
  await page.mouse.up();
  assert.equal(await page.evaluate(() => window.grid.viewport.getFirstVisibleRow().sourceIndex), 0);
  assert.equal(await viewport.evaluate(el => el.scrollLeft), 75);
  assert.equal(await width(), 4);
  await setTheme(normalWidth, '100px');
  assert.equal(await width(), target.width);
  await setTheme(normalWidth, '0px');
  assert.equal(await width(), 1);
  await setTheme(normalWidth, '');
  assert.equal(await width(), target.width);
  await thumb.hover();
  assert.equal(await width(), 6);
  await setTheme(hoverWidth, '');
  assert.equal(await width(), target.width);

  for (const integration of ['vanilla', 'react']) {
    await page.goto('http://manual.test/sandbox/foco-exterior-' + integration + '/');
    const standard = page.locator('[data-grid="default"] .kdg-root');
    const custom = page.locator('[data-grid="custom"] .kdg-root');
    await standard.focus();
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Tab');
    assert.equal(await custom.evaluate(el => el === document.activeElement), true);
    const current = custom.locator('.kdg-cell-current');
    assert.equal(await current.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
    await current.click();
    assert.equal(await current.evaluate(el => getComputedStyle(el).outlineStyle), 'none');

    await page.goto('http://manual.test/sandbox/acciones-' + integration + '/');
    const grid = page.locator('.catalog-actions');
    const checkboxes = grid.locator('.kdg-selection-checkbox-row');
    const total = grid.locator('.kdg-extension-header-host').last();
    await checkboxes.nth(0).click();
    await checkboxes.nth(1).click();
    assert.match(await total.textContent(), /318,00/);
    const product = grid.locator('.kdg-row').filter({ hasText: 'Mesa plegable' });
    await product.getByRole('button', { name: 'Ver detalle' }).click();
    await page.getByText(/SKU-103 · Mesa plegable/).waitFor();
    await product.getByRole('button', { name: 'Marcar' }).click();
    assert.match(await total.textContent(), /318,00/);
    await page.keyboard.press('Space');
    assert.equal(await product.getByRole('button', { name: 'Marcar' }).getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('Space');
    await grid.locator('.kdg-header-cell').filter({ hasText: 'Precio' }).click();
    await grid.locator('.kdg-root').focus();
    await page.keyboard.press('Control+End');
    // Ctrl+Fin cambia la selección. Volver a seleccionar todo incluye las filas fuera de pantalla.
    await page.keyboard.press('Control+a');
    const all = await total.textContent();
    assert.match(all, /2\.?509,00/);
    await grid.locator('.kdg-header-cell').filter({ hasText: 'Precio' }).click();
    assert.equal(await total.textContent(), all);
    await grid.locator('.kdg-root').focus();
    await page.keyboard.press('Control+Home');
    await grid.locator('.kdg-header-cell').filter({ hasText: 'Precio' }).click();
    assert.equal(await product.getByRole('button', { name: 'Marcado' }).getAttribute('aria-pressed'), 'true');
  }
  assert.deepEqual(errors, []);
  console.log('Encabezados, indicadores, F3, selección, barra vertical y extensiones Vanilla/React sin errores en Chromium', browser.version());
} finally {
  await browser.close();
}

async function checkHeaders(page) {
  page.setDefaultTimeout(7000);
  await page.goto('http://manual.test/test');
  await page.evaluate(async () => {
    const { createGrid } = await import('/core.js');
    const host = document.querySelector('div');
    host.style.width = '278px';
    const column = { width: 150, valueAccessor: row => row };
    window.grid = createGrid(host, {
      className: 'theme',
      dataset: ['B', 'A'],
      columns: [
        { ...column, header: 'Ordenar', reorderable: false, headerStyle: { backgroundColor: '#123456' } },
        { ...column, header: 'Mover', sortable: false },
        { ...column, header: 'Fija', sortable: false, reorderable: false, resizable: false },
      ],
    });
  });
  // Un tema exportado puede cargarse después de montar la grilla.
  await page.addStyleTag({ content: '.kdg-root.theme .kdg-resize-handle { background: linear-gradient(gray, gray) center / 1px 40% no-repeat }' });
  const headers = page.locator('.kdg-header-cell');
  const first = headers.nth(0);
  const second = headers.nth(1);
  const tint = cell => cell.evaluate(el => getComputedStyle(el).backgroundImage);
  await first.hover();
  assert.notEqual(await tint(first), 'none');
  assert.equal(await first.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(18, 52, 86)');
  await page.evaluate(() => document.body.style.setProperty('--kdg-header-hover-bg', 'transparent'));
  assert.match(await tint(first), /rgba\(0, 0, 0, 0\)|transparent/);
  await page.evaluate(() => document.body.style.removeProperty('--kdg-header-hover-bg'));
  await second.hover();
  assert.notEqual(await tint(second), 'none');
  await headers.nth(2).hover();
  assert.equal(await tint(headers.nth(2)), 'none');
  assert.equal(await headers.nth(2).locator('.kdg-resize-handle').count(), 0);

  await page.evaluate(() => {
    window.grid.columns.setVisible(2, false);
    window.grid.columns.setOrder([1, 0, 2]);
    const body = document.querySelector('.kdg-body-viewport');
    body.scrollLeft = body.scrollWidth;
  });
  await page.waitForFunction(() => document.querySelector('.kdg-header-viewport').scrollLeft > 0);
  for (const width of [0, 1, 3]) {
    await headers.evaluateAll((cells, width) => {
      for (const cell of cells) cell.style.borderRightWidth = width + 'px';
    }, width);
    for (const [cell, last] of [[second, false], [first, true]]) {
      const grip = cell.locator('.kdg-resize-handle');
      const box = await cell.boundingBox();
      const edge = box.x + box.width;
      const hit = await grip.boundingBox();
      assert.equal(hit.width, 7);
      assert.equal(hit.x, edge - (last ? 7 : 4));
      await page.mouse.move(hit.x, hit.y + 8);
      assert.equal(await tint(cell), 'none');
      const mark = await grip.evaluate(el => {
        const active = getComputedStyle(el, '::after');
        return [getComputedStyle(el).backgroundPositionX, active.width, active.marginRight];
      });
      assert.deepEqual(mark, [last ? '100%' : '50%', '3px', last ? '0px' : '2px']);
      await page.mouse.move(hit.x + 6, hit.y + 8);
      assert.ok(await grip.evaluate(el => {
        const { x, y } = el.getBoundingClientRect();
        return Array.from({ length: 7 }, (_, dx) => document.elementFromPoint(x + dx, y + 8)).every(target => target === el)
          && getComputedStyle(el, '::after').width === '3px';
      }));
      assert.equal(await page.locator('.kdg-header-viewport').evaluate(el => el.scrollWidth), 300);
    }
  }
  await page.mouse.down();
  await page.mouse.move(330, 140);
  assert.equal(await first.locator('.kdg-resize-handle').evaluate(el => getComputedStyle(el, '::after').width), '3px');
  await page.mouse.up();
  assert.ok(await page.evaluate(() => window.grid.columns.getWidth(0) > 150));
  assert.deepEqual(await page.evaluate(() => window.grid.sorting.get()), []);
}
