// Prueba opcional contra el manual servido. Playwright se resuelve en el entorno de prueba.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = new URL('/constructor/', process.argv[2] || 'http://localhost:5173');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const root = page.locator('.tb-demo .kdg-root').first();
  page.setDefaultTimeout(7000);
  await page.goto(url.href);
  await button('Moderno').click();
  for (const id of ['none', 'basico', 'material', 'moderno', 'compacto', 'arena', 'contraste']) {
    await page.goto(url.href + '?tema=' + id);
    await root.waitFor();
    const css =
      id === 'none'
        ? ''
        : await readFile(new URL('../src/examples/themes/tema-' + id + '.css', import.meta.url), 'utf8');
    await button('Ambos').click();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.tb-demo .kdg-root').count(), 2);
    const differences = await page.evaluate(
      ({ id, css }) => {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.append(style);
        const differences = [];
        const properties = [
          'backgroundColor',
          'backgroundImage',
          'backgroundSize',
          'color',
          'fontFamily',
          'fontSize',
          'fontWeight',
          'letterSpacing',
          'lineHeight',
          'fontVariantNumeric',
          'padding',
          'borderRadius',
          'borderRightWidth',
          'borderLeftWidth',
          'borderBottomWidth',
          'outlineWidth',
          'outlineOffset',
          'outlineColor',
          'opacity',
          'boxShadow',
          'accentColor',
        ];
        const parts = [
          '',
          '.kdg-header-cell:first-child',
          '.kdg-header-cell:nth-child(2)',
          '.kdg-header-spacer',
          '.kdg-header-viewport',
          '.kdg-sort-glyph',
          '.kdg-resize-handle',
          '.kdg-cell-current',
          '.kdg-selection-checkbox',
          '.kdg-row-selected .kdg-cell',
          '.kdg-row-selected .kdg-cell:nth-child(3)',
          '.kdg-row-alternate:not(.kdg-row-selected) .kdg-cell',
          '.kdg-vscrollbar-track',
          '.kdg-vscrollbar-thumb',
        ];
        function sample(root) {
          const result = {};
          root.focus({ preventScroll: true });
          if (!root.matches(':focus-visible')) throw Error('Falta el foco de teclado');
          const focus = getComputedStyle(root, '::after');
          result.focus = focus.content + ' ' + focus.borderWidth;
          for (const selector of parts) {
            const el = selector ? root.querySelector(selector) : root;
            if (!el) throw Error('Falta la parte ' + selector);
            const s = getComputedStyle(el);
            for (const prop of properties) result[selector + ' ' + prop] = s[prop];
          }
          result.bar = getComputedStyle(root.querySelector('.kdg-row-current'), '::after').width;
          const thumb = getComputedStyle(root.querySelector('.kdg-vscrollbar-thumb'), '::before');
          result.thumbColor = thumb.backgroundColor;
          result.thumbWidth = thumb.width;
          return result;
        }
        for (const grid of document.querySelectorAll('.tb-demo .kdg-root')) {
          const original = grid.cloneNode(true);
          original.className = 'kdg-root ' + (id === 'none' ? '' : 'tema-' + id);
          // Comparar con la misma tipografía heredada del contenedor de la demo.
          grid.parentElement.append(original);
          const actual = sample(grid),
            expected = sample(original);
          for (const [key, value] of Object.entries(expected)) {
            if (actual[key] === value) continue;
            // El navegador puede serializar una mezcla sRGB como color(srgb …) o rgb(…).
            if (key.endsWith('Color') && CSS.supports('color', value) && CSS.supports('color', actual[key])) {
              const ctx = document.createElement('canvas').getContext('2d');
              const pixel = (c) => {
                ctx.clearRect(0, 0, 1, 1);
                ctx.fillStyle = c;
                ctx.fillRect(0, 0, 1, 1);
                return ctx.getImageData(0, 0, 1, 1).data;
              };
              const a = pixel(value),
                b = pixel(actual[key]);
              if (a.every((n, i) => Math.abs(n - b[i]) <= 1)) continue;
            }
            differences.push([grid.style.colorScheme, key, value, actual[key]]);
          }
          // La clase exportada y la hoja del catálogo deben admitir la misma marca heredada.
          for (const root of [grid, original]) {
            const container = root.parentElement;
            const selected = root.querySelector('.kdg-row-selected .kdg-cell');
            const previous = getComputedStyle(selected).backgroundColor;
            const accent = 'rgb(172, 18, 71)';
            const custom = 'rgb(32, 99, 155)';
            container.style.setProperty('--kdg-accent-color', accent);
            const color = (selector, key) => getComputedStyle(root.querySelector(selector))[key];
            for (const [selector, key] of [
              ['.kdg-cell-current', 'outlineColor'],
              ['.kdg-sort-glyph', 'color'],
              ['.kdg-selection-checkbox', 'accentColor'],
            ]) {
              if (color(selector, key) !== accent) differences.push([root.className, key, color(selector, key)]);
            }
            if (getComputedStyle(selected).backgroundColor === previous) differences.push([root.className, 'selección sin acento']);
            root.style.setProperty('--kdg-row-selected-bg', custom);
            root.style.setProperty('--kdg-current-accent-color', custom);
            if (getComputedStyle(selected).backgroundColor !== custom || color('.kdg-cell-current', 'outlineColor') !== custom)
              differences.push([root.className, 'prioridad del color específico']);
            root.style.removeProperty('--kdg-row-selected-bg');
            root.style.removeProperty('--kdg-current-accent-color');
            container.style.removeProperty('--kdg-accent-color');
            if (getComputedStyle(selected).backgroundColor !== previous) differences.push([root.className, 'restauración del tema']);
          }
          original.remove();
        }
        style.remove();
        return differences;
      },
      { id, css },
    );
    assert.deepEqual(
      differences,
      [],
      id + ' · diferencias con el CSS de ejemplo ' + JSON.stringify(differences.slice(0, 6)),
    );
    await page.reload();
    await root.waitFor();
    assert.match(
      await page.locator('.tb-bar').innerText(),
      new RegExp(
        id === 'none'
          ? 'Desde cero'
          : {
              basico: 'Básico',
              material: 'Material',
              moderno: 'Moderno',
              compacto: 'Compacto',
              arena: 'Arena',
              contraste: 'Alto contraste',
            }[id],
      ),
    );
    console.log(id, '· claro, oscuro y recuperación local');
  }
  await page.goto(url.href + '?tema=moderno');
  await root.waitFor();
  await root.evaluate((el) => (el.dataset.test = 'misma'));
  await page.getByLabel('Nombre', { exact: true }).fill('Azul océano');
  await page.getByLabel('Acento', { exact: true }).fill('#116644');
  assert.equal(await root.getAttribute('data-test'), 'misma');
  await button('Deshacer').click();
  assert.equal(await page.getByLabel('Acento', { exact: true }).inputValue(), '#4f46e5');
  await button('Rehacer').click();
  await button('Comparar original').click();
  assert.equal(
    await root.evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--kdg-current-accent-color').trim().includes('#116644'),
    ),
    false,
  );
  await button('Volver al diseño').click();
  await button('Seleccionar elemento').click();
  await root.locator('.kdg-header-cell').nth(2).click();
  await page.locator('#tb-header:focus').waitFor();
  await button('Exportar').click();
  const code = page.getByLabel('Contenido del archivo');
  assert.match(await code.inputValue(), /tema-azul-oceano/);
  assert.match(await code.inputValue(), /#116644/);
  assert.doesNotMatch(await code.inputValue(), /tb-demo/);
  await button('Proyecto').click();
  const json = await code.inputValue();
  const download = page.waitForEvent('download');
  await button('Descargar todo en ZIP').click();
  const archive = await download;
  assert.equal(archive.suggestedFilename(), 'tema-azul-oceano.zip');
  assert.equal(await archive.failure(), null);
  await button('Cerrar').click();
  await page.goto(url.href + '?tema=none');
  await root.waitFor();
  await button('Exportar').click();
  await page.locator('dialog select').first().selectOption('min');
  assert.doesNotMatch(await code.inputValue(), /--kdg-/);
  await button('Cerrar').click();
  const invalid = JSON.parse(json);
  invalid.light.bg = 'red; } body { display: none';
  await page
    .locator('.tb input[type=file]')
    .setInputFiles({
      name: 'invalido.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(invalid)),
    });
  await page.getByText(/No se pudo abrir ese archivo/).waitFor();
  await page
    .locator('.tb input[type=file]')
    .setInputFiles({ name: 'proyecto.json', mimeType: 'application/json', buffer: Buffer.from(json) });
  await page.locator('.tb-demo .tema-azul-oceano').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await button('Ambos').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('Edición, historial, inspección, exportación, reapertura y ancho móvil correctos.');
} finally {
  await browser.close();
}
