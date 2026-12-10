// Ejecutar después de compilar el motor, con Playwright disponible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const core = readFileSync(new URL('../../packages/kdatagrid-core/dist/index.js', import.meta.url));
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  ignoreDefaultArgs: ['--hide-scrollbars'],
});
try {
  const page = await browser.newPage({ viewport: { width: 860, height: 550 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().url().endsWith('/core.js')
    ? route.fulfill({ contentType: 'text/javascript', body: core })
    : route.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="host"></div>' }));
  await page.goto('http://grid.test/');
  await page.evaluate(async () => {
    const { createGrid, createSelectionCheckboxColumn } = await import('/core.js');
    window.mount = (count, emptyArea = 'rows') => {
      window.api?.destroy();
      host.style.cssText = 'height:250px;width:420px';
      const data = Array.from({ length: count }, (_, i) => i);
      const col = { valueAccessor: i => i, width: 120 };
      window.orders = [];
      window.doubleClicks = [];
      window.api = createGrid(host, {
        dataset: data, emptyArea, multiSelect: true, minRowHeight: 32,
        currentCellIndicator: 'keyboard', currentRowIndicator: 'auto',
        style: {
          '--kdg-bg-color': '#ffffff', '--kdg-row-alternate-bg': '#ddeeff',
          '--kdg-row-selected-bg': '#99ccff', '--kdg-border-color-soft': '#123456',
        },
        columns: [
          { ...col, header: 'A' },
          createSelectionCheckboxColumn({ frozen: true }),
          { ...col, frozen: true, header: 'B' },
          { ...col, header: 'C', width: 460 },
          { ...col, header: 'D' },
        ],
        on: { columnOrderChange: e => orders.push(e.current), doubleClick: e => doubleClicks.push(e.target.kind) },
      });
      window.q = part => host.querySelector('.kdg-' + part);
      window.x = q('scroll-viewport');
      window.rect = el => el.getBoundingClientRect();
      window.head = i => host.querySelector('.kdg-header-cell[data-column-index="' + i + '"]');
      window.box = (i, sourceIndex = 0) => api.viewport.getCellRect({ sourceIndex, columnIndex: i });
      window.left = el => rect(el).left - rect(x).left;
      window.frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return frame();
    };
  });

  for (const mode of ['plain', 'rows']) {
    await page.evaluate(mode => mount(0, mode), mode);
    assert.deepEqual(await page.evaluate(() => {
      x.scrollLeft = x.scrollWidth;
      return [x.scrollLeft > 0, left(head(1)), left(head(2)), rect(head(4)).right === rect(x).right,
        api.columns.getHeaderRect(0), api.viewport.getFullyVisibleRowCount(), !!q('row')];
    }), [true, 0, 40, true, null, 0, false]);
    await page.evaluate(() => api.data.setDataset([0, 1, 2, 3]));
    assert.deepEqual(await page.evaluate(() => [
      api.columns.getOrder(), api.columns.get(1).frozen, box(0), box(1).left === rect(x).left,
      api.viewport.isCellVisible({ sourceIndex: 0, columnIndex: 0 }), box(3).width,
    ]), [[1, 2, 0, 3, 4], true, null, true, false, 460]);
    const end = await page.evaluate(() => x.scrollLeft);
    await page.locator('.kdg-selection-checkbox-row').first().click();
    await page.locator('.kdg-selection-checkbox-row').nth(2).click({ modifiers: ['Shift'] });
    assert.equal(await page.evaluate(() => api.selection.getCount()), 3);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => x.scrollLeft), end);
    await page.locator('.kdg-selection-checkbox-header').click();
    assert.equal(await page.evaluate(() => x.scrollLeft), end);
    assert.deepEqual(await page.evaluate(() => {
      api.viewport.ensureCellVisible({ sourceIndex: 0, columnIndex: 3 });
      const wide = x.scrollLeft;
      api.viewport.ensureCellVisible({ sourceIndex: 0, columnIndex: 0 });
      return [wide, x.scrollLeft, box(0).left - rect(x).left];
    }), [end, 0, 160]);
  }

  // El orden guardado se normaliza. No notificar un intento que deja el mismo orden.
  assert.deepEqual(await page.evaluate(() => [
    api.columns.move(2, 0), api.columns.move(0, 1), api.columns.move(1, 1),
    api.columns.setOrder([2, 4, 3, 0, 1]), api.columns.setOrder([4, 3, 2, 1, 0]), orders,
  ]), [false, false, false, true, false, [[1, 2, 4, 3, 0]]]);
  await page.locator('[data-column-index="4"].kdg-header-cell').dragTo(page.locator('[data-column-index="1"].kdg-header-cell'));
  assert.deepEqual(await page.evaluate(() => api.columns.getOrder()), [1, 2, 4, 3, 0]);

  // El siguiente encabezado no puede tapar el extremo derecho del agarre.
  const grip = await page.locator('.kdg-header-cell[data-column-index="1"] .kdg-resize-handle').boundingBox();
  await page.mouse.move(grip.x + 6, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 28, grip.y + 8);
  await page.mouse.up();
  assert.equal(await page.evaluate(() => api.columns.getWidth(1)), 62);
  for (const [width, expected] of [[420, [true, true]], [180, [true, false]], [92, [false, false]], [420, [true, true]]]) {
    assert.deepEqual(await page.evaluate(async width => {
      host.style.width = width + 'px';
      await frame();
      x.scrollLeft = x.scrollWidth;
      return [left(head(1)) === 0, left(head(2)) === 62];
    }, width), expected);
  }
  assert.deepEqual(await page.evaluate(() => {
    api.columns.setVisible(1, false);
    x.scrollLeft = x.scrollWidth;
    const alone = left(head(2));
    api.columns.setVisible(1, true);
    return [alone, left(head(2))];
  }), [0, 62]);

  // El ancho de fill se calcula sobre toda la superficie, aun sin registros.
  await page.evaluate(async () => {
    api.destroy();
    const { createGrid } = await import('/core.js');
    host.style.width = '420px';
    const col = { valueAccessor: i => i };
    window.api = createGrid(host, {
      dataset: [], emptyArea: 'rows',
      columns: [
        { ...col, header: 'ID', width: 100, frozen: true },
        { ...col, header: 'Detalle', autoSizeMode: 'fill', minWidth: 220 },
      ],
    });
    window.x = q('scroll-viewport');
    await frame();
  });
  assert.ok(await page.evaluate(() => rect(head(1)).width === x.clientWidth - 100 && x.scrollWidth === x.clientWidth));
  assert.deepEqual(await page.evaluate(async () => {
    host.style.width = '255px';
    await frame();
    x.scrollLeft = x.scrollWidth;
    const empty = x.scrollLeft > 0 && left(head(0)) === 0 && rect(head(1)).width === 220;
    api.data.setDataset([1]);
    api.columns.autoSize(0, 'displayedCells');
    x.scrollLeft = x.scrollWidth;
    const id = box(0);
    return [empty, id.width < 100, id.left === rect(x).left, rect(head(0)).width === id.width,
      rect(head(1)).right === rect(x).right];
  }), [true, true, true, true, true]);

  // Un control del consumidor con z-index alto tampoco intercepta la casilla.
  await page.evaluate(async () => {
    await mount(1);
    const control = document.createElement('button');
    control.style.cssText = 'position:relative;z-index:9999;width:100%;height:20px';
    const cell = box(0);
    document.elementFromPoint(cell.left + 20, cell.top + 12).closest('.kdg-cell-content-host').replaceChildren(control);
    x.scrollLeft = 160;
  });
  await page.locator('.kdg-selection-checkbox-row').click({ timeout: 2500 });
  assert.ok(await page.evaluate(() => api.selection.isSelected(0)));

  // El relleno conserva colores, paridad y divisores sin crear filas ni controles.
  await page.mouse.move(840, 530);
  for (const count of [0, 1, 2]) {
    await page.evaluate(async count => {
      await mount(count);
      host.style.width = '820px';
      api.columns.setWidth(3, 120);
      if (count) api.selection.replace([0]);
      await frame();
    }, count);
    const { points, rows, inert } = await page.evaluate(() => {
      const band = q('empty-area');
      const y = Math.floor(rect(band).top);
      const a = Math.floor(rect(x).left + 8);
      const b = Math.floor(rect(x).right - 10);
      return { rows: host.querySelectorAll('.kdg-row').length, inert: band.inert,
        points: [[a, y + 6], [b, y + 6], [a, y + 38], [b, y + 31], [a + 31, y + 5], [b, rect(q('rows-host')).top + 5]] };
    });
    assert.equal(rows, count);
    assert.ok(inert);
    const colors = await pixels(page, points);
    const first = count % 2 ? 'ddeeff' : 'ffffff';
    assert.deepEqual(colors, [first, first, count % 2 ? 'ffffff' : 'ddeeff', '123456', '123456', count ? '99ccff' : 'ffffff']);
    if (count === 2) {
      // El relleno a la derecha y debajo sigue siendo fondo de grilla al hacer doble clic.
      const { right, second, below } = await page.evaluate(() => ({
        right: rect(x).right - 10, second: box(1, 1).top + 10, below: rect(q('empty-area')).top + 10,
      }));
      await page.mouse.dblclick(right, second);
      await page.mouse.dblclick(right, below);
      assert.deepEqual(await page.evaluate(() => [doubleClicks, [...api.selection.getSnapshot().sourceIndices()]]),
        [['grid', 'grid'], [0]]);
      await page.evaluate(() => {
        for (const i of api.columns.getOrder()) api.columns.setVisible(i, false);
      });
      assert.equal(await page.evaluate(() => q('empty-area').clientHeight > 0), true);
    }
  }

  await checkVertical(page);
  await page.evaluate(() => api.destroy());
  assert.deepEqual(errors, []);
  console.log('Desplazamiento, columnas congeladas, relleno y geometría vertical OK');
} finally {
  await browser.close();
}

async function pixels(page, points) {
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ png, points }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + png;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return points.map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3)
      .map(n => n.toString(16).padStart(2, '0')).join(''));
  }, { png, points });
}

async function checkVertical(page) {
  for (const mode of ['plain', 'rows']) {
    await page.evaluate(mode => mount(101, mode), mode);
    await page.addStyleTag({ content: '.kdg-row:nth-child(odd){height:41.5px}.kdg-row:nth-child(even){height:57.25px}' });
    for (const width of [850, 420, 850]) {
      for (const delta of [-0.25, 0, 0.25]) {
        const result = await page.evaluate(async ([width, delta]) => {
          host.style.width = width + 'px';
          await frame();
          const header = rect(q('header-viewport'));
          const bar = x.offsetHeight - x.clientHeight;
          host.style.height = (2 + header.height + bar + 98.75 + delta) + 'px';
          await frame();
          api.viewport.setFirstVisibleRow(0);
          const full = api.viewport.getFullyVisibleRowCount();
          api.viewport.scrollPage('down');
          const first = api.viewport.getFirstVisibleRow().viewIndex;
          api.viewport.ensureRowVisible(100);
          x.scrollLeft = x.scrollWidth;
          const track = rect(q('vscrollbar-track'));
          const thumb = rect(q('vscrollbar-thumb'));
          return [rect(q('rows-host')).height, full, first, api.viewport.isRowVisible(100),
            track.top === header.bottom, Math.abs(track.bottom - thumb.bottom) < 0.1, box(1, 100).left === rect(x).left];
        }, [width, delta]);
        const full = delta < 0 ? 1 : 2;
        assert.deepEqual(result, [98.75 + delta, full, full, true, true, true, true]);
      }
    }
  }
}
