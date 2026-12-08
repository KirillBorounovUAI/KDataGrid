// Captura opcional de la portada sobre el manual compilado. Requiere Playwright y Chromium.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const output = process.argv[2] ?? fileURLToPath(new URL('../../engineering/assets/kdatagrid.png', import.meta.url));
const width = 1160;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined, args: ['--disable-lcd-text'] });
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2.5, colorScheme: 'light' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = path.resolve(dist, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
    if (url.host !== 'manual.test' || !file.startsWith(dist) || !existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });
  await page.goto('http://manual.test/sandbox/proyectos-react/');
  const grid = page.locator('.projects-grid .kdg-root');
  await grid.locator('.project-state').first().waitFor();
  await page.setViewportSize({ width: 1500 + width - Math.round((await grid.boundingBox()).width), height: 900 });

  const images = [];
  let geometry;
  for (const scheme of ['light', 'dark']) {
    await page.locator('.projects select').selectOption(scheme);
    await page.waitForFunction(scheme => {
      const root = document.querySelector('.projects-grid .kdg-root');
      return getComputedStyle(root).colorScheme === scheme;
    }, scheme);
    await page.evaluate(() => document.fonts.ready);
    const layout = await grid.evaluate(root => ({
      width: root.clientWidth, height: root.clientHeight,
      columns: [...root.querySelectorAll('.kdg-header-cell')].map(cell => cell.offsetWidth),
      rows: [...root.querySelectorAll('.kdg-row')].map(row => row.offsetHeight),
    }));
    geometry ??= layout;
    assert.deepEqual(layout, geometry, 'Las vistas clara y oscura deben coincidir al superponerlas.');
    assert.equal(layout.rows.length, 6);
    assert.ok(new Set(layout.rows).size > 1, 'La portada debe mostrar filas de distintas alturas.');
    assert.equal(await grid.locator('.kdg-header-cell .kdg-resize-handle').count(), layout.columns.length);
    assert.deepEqual(await grid.locator('.kdg-sort-glyph').allTextContents(), ['', '▲1', '', '▼2', '', '']);
    assert.match(await grid.locator('.kdg-row-selected .kdg-cell-current').textContent(), /^Migración de servicios/);
    images.push((await grid.screenshot()).toString('base64'));
  }

  const height = Math.round((await grid.boundingBox()).height);
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>
    body { margin: 0; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; }
    img:nth-child(2) { clip-path: polygon(350px 0, 100% 0, 100% 100%, 1106px 100%); }
  </style>${images.map(data => `<img src="data:image/png;base64,${data}">`).join('')}`);
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  await page.screenshot({ path: output });
  console.log(output, geometry);
} finally {
  await browser.close();
}
