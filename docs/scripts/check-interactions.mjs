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
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.host !== 'manual.test') return route.abort();
    if (url.pathname === '/test') return route.fulfill({ contentType: 'text/html', body: '<div style="height:320px"></div>' });
    if (url.pathname === '/core.js') return route.fulfill({ contentType: 'text/javascript', body: core });
    const file = path.resolve(dist, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(dist) || !existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });

  async function mount(multiSelect = true) {
    await page.goto('http://manual.test/test');
    await page.evaluate(async multiSelect => {
      const { createGrid, createSelectionCheckboxColumn } = await import('/core.js');
      const api = window.grid = createGrid(document.querySelector('div'), {
        dataset: ['C', 'A', 'D', 'B'], multiSelect,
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
    }, multiSelect);
  }

  const selected = () => page.evaluate(() => [...window.grid.selection.getSnapshot().sourceIndices()]);
  const cell = name => page.locator('.kdg-row .kdg-cell:first-child').getByText(name, { exact: true });
  const press = async (key, prevented) => {
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => window.prevented), prevented, key);
  };

  await mount();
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

  for (const integration of ['vanilla', 'react']) {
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
  console.log('F3, selección y extensiones Vanilla/React sin errores en Chromium', browser.version());
} finally {
  await browser.close();
}
