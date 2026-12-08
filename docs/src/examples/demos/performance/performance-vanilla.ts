import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { AMOUNT_COLUMN, SIZES, formatCount, formatRows, orderColumns, orderDefaults, ordersDataset } from './orders';
import type { Order } from './orders';
import { formatFrames, formatMs, painted, runFrames, timeUntilPainted } from './measure';
import { button, demoPage, element, select } from '../ui';
import './performance.css';

/**
 * Una grilla con hasta diez millones de filas. Los botones hacen operaciones
 * sobre todo el dataset y el panel muestra cuánto tardó cada una en este
 * navegador y cuántas filas hay de verdad en la página.
 */
export function mountPerformance(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const page = demoPage(
      container,
      'Hasta diez millones de filas',
      'La grilla crea elementos sólo para las filas que se ven, así que desplazarse o saltar a cualquier fila cuesta lo mismo con cien mil filas que con diez millones. Ordenar es distinto: lee todas las filas. Elegí una cantidad, usá los botones y mirá los tiempos, medidos en tu navegador.',
    );
    let size: number = SIZES[1];
    let busy = false;
    let destroyed = false;
    let sweep: ReturnType<typeof runFrames> | null = null;

    // Panel de mediciones: un rótulo y un valor por dato.
    const panel = element('dl', { className: 'performance-panel' });
    const readout = (label: string): HTMLElement => {
      const value = element('dd', { text: '—' });
      panel.append(element('div', {}, [element('dt', { text: label }), value]));
      return value;
    };
    const rowsValue = readout('Filas del dataset');
    const mountedValue = readout('Filas en la página');
    const firstValue = readout('Primera fila visible');
    const lastValue = readout('Última operación, hasta verse en pantalla');
    const sweepValue = readout('Recorrido de punta a punta');
    lastValue.setAttribute('aria-live', 'polite');
    page.controls.after(panel);

    // #region create
    const createdAt = performance.now();
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Order>;
    cleanups.push(() => api?.destroy());
    // Un dataset por índice: la grilla pide cada fila cuando la necesita.
    api = createGrid(page.gridArea, { dataset: ordersDataset(size), columns: orderColumns, defaultColumn: orderDefaults });
    // #endregion create
    cleanups.push(() => {
      destroyed = true;
      sweep?.cancel();
    });

    // #region state
    const showState = (): void => {
      rowsValue.textContent = formatCount(api.view.getRowCount());
      // Las filas que existen como elementos de la página, sea cual sea el tamaño del dataset.
      mountedValue.textContent = String(page.gridArea.querySelectorAll('.kdg-row').length);
      const first = api.viewport.getFirstVisibleRow();
      firstValue.textContent = first ? formatCount(first.viewIndex + 1) : '—';
    };
    // #endregion state

    // #region measure
    // Una operación a la vez: avisa que empezó, la ejecuta y muestra cuánto
    // tardó hasta verse en pantalla.
    const measure = async (label: string, action: () => void): Promise<void> => {
      if (busy) return;
      setBusy(true);
      lastValue.textContent = `${label}…`;
      const elapsed = await timeUntilPainted(action);
      if (destroyed) return;
      lastValue.textContent = `${label}: ${formatMs(elapsed)}`;
      showState();
      setBusy(false);
    };
    // #endregion measure

    const lastViewIndex = (): number => api.view.getRowCount() - 1;

    // #region operations
    const sizeSelect = select(
      'Filas:',
      SIZES.map((value) => ({ value: String(value), label: formatCount(value) })),
      String(size),
      (value) => {
        size = Number(value);
        void measure(`Mostrar ${formatRows(size)}`, () => api.data.setDataset(ordersDataset(size)));
      },
    );
    // Las operaciones del área visible reciben el `sourceIndex` de la fila: con
    // un orden activo, `api.view` convierte la posición en ese índice.
    const endButton = button('Ir al final', () => void measure('Ir al final', () => api.viewport.ensureRowVisible(api.view.getSourceIndex(lastViewIndex()))));
    const randomButton = button('Ir a una fila al azar', () => {
      const viewIndex = Math.floor(Math.random() * api.view.getRowCount());
      void measure(`Ir a la fila ${formatCount(viewIndex + 1)}`, () => api.viewport.setFirstVisibleRow(api.view.getSourceIndex(viewIndex)));
    });
    const sortButton = button('Ordenar por importe', () => {
      if (api.sorting.get().length > 0) void measure('Quitar el orden', () => api.sorting.clear());
      else void measure(`Ordenar ${formatRows(size)} por importe`, () => api.sorting.set([{ columnIndex: AMOUNT_COLUMN, direction: 'desc' }]));
    });
    const selectButton = button('Seleccionar todo', () => {
      if (api.selection.getCount() > 0) void measure('Quitar la selección', () => api.selection.clear());
      else void measure(`Seleccionar ${formatRows(size)}`, () => api.selection.selectAll());
    });
    // #endregion operations

    // #region sweep
    // De la primera fila a la última en cinco segundos: en cada cuadro la grilla
    // muestra otra parte del dataset, sin pasar por las filas intermedias.
    const sweepButton = button('Recorrer todo en 5 segundos', async () => {
      if (busy) return;
      setBusy(true);
      sweepValue.textContent = 'Recorriendo…';
      const last = lastViewIndex();
      sweep = runFrames(5000, (progress) => api.viewport.setFirstVisibleRow(api.view.getSourceIndex(Math.round(progress * last))));
      const stats = await sweep.done;
      sweep = null;
      if (destroyed || stats === null) return;
      sweepValue.textContent = formatFrames(stats);
      showState();
      setBusy(false);
    });
    // #endregion sweep

    const controls = [sizeSelect.input, endButton, randomButton, sortButton, selectButton, sweepButton];
    function setBusy(value: boolean): void {
      busy = value;
      for (const control of controls) control.disabled = value;
    }

    // Los rótulos siguen a la grilla: el usuario también ordena con un clic en
    // un encabezado y selecciona con el puntero o el teclado.
    const stopListening = [
      api.on('firstVisibleRowChange', () => {
        if (sweep === null) showState();
      }),
      api.on('sortChange', (event) => {
        sortButton.textContent = event.current.length > 0 ? 'Quitar el orden' : 'Ordenar por importe';
      }),
      api.on('selectionChange', () => {
        selectButton.textContent = api.selection.getCount() > 0 ? 'Quitar la selección' : 'Seleccionar todo';
      }),
    ];

    cleanups.push(...stopListening);
    page.controls.append(sizeSelect.label, endButton, randomButton, sortButton, selectButton, sweepButton);
    showState();
    void painted().then(() => {
      if (destroyed) return;
      lastValue.textContent = `Mostrar ${formatRows(size)}: ${formatMs(performance.now() - createdAt)}`;
      showState();
    });
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
