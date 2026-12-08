import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi, GridEventName, SelectionSnapshot } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import { productColumns } from '../../shared/columns';
import type { ProductRecord } from '../../shared/productData';
import { LOGGED_EVENTS, describeEvent } from './eventLog';
import { captureLayout, describeStatus, goToRow, menuItems, restoreLayout, scrambleLayout, selectEveryThird, setAllVisible } from './actions';
import type { SavedLayout } from './actions';
import { button, checkbox, demoPage, element } from '../ui';
import './toolbar.css';

const MAX_LOG_ENTRIES = 200;

export function mountToolbar(container: HTMLElement): () => void {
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
      'Barra de herramientas y eventos',
      'Los controles de abajo usan sólo la API de la grilla: mostrar y ocultar columnas, guardar y restaurar su disposición, guardar la selección e ir a una fila. El panel «Eventos» registra cada evento con su causa. Probá también el clic derecho sobre una celda o un encabezado, Supr y Esc.',
    );
    page.controls.className = 'kdg-demo-api-toolbar';
    page.body.classList.add('kdg-demo-api-body');

    // Registro de eventos ---------------------------------------------------
    const entries = element('div', { className: 'kdg-demo-api-log-entries' });
    const logTitle = element('span');
    let logCount = 0;
    const showCount = (): void => {
      logTitle.textContent = `Eventos (${logCount})`;
    };
    const log = (name: string, detail: string): void => {
      entries.prepend(element('div', { className: 'kdg-demo-api-log-entry' }, [element('strong', { text: name }), ` ${detail}`]));
      while (entries.childElementCount > MAX_LOG_ENTRIES) entries.lastElementChild!.remove();
      logCount += 1;
      showCount();
    };
    const clearLog = button('Limpiar', () => {
      entries.replaceChildren();
      logCount = 0;
      showCount();
    });
    page.body.append(element('div', { className: 'kdg-demo-api-log' }, [element('div', { className: 'kdg-demo-api-log-title' }, [logTitle, clearLog]), entries]));
    showCount();

    // #region grid
    const columns: AnyColumnDefinition<ProductRecord>[] = [createSelectionCheckboxColumn<ProductRecord>(), ...productColumns];
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<ProductRecord>;
    cleanups.push(() => api?.destroy());
    api = createGrid(page.gridArea, {
      dataset: generateProductDataset(20000),
      columns,
      defaultColumn: { minWidth: 48, maxAutoSizeWidth: 420 },
    });
    // #endregion grid

    // #region events
    const stops = LOGGED_EVENTS.map((name) => api.on(name, (event) => log(name, describeEvent(name, event))));

    // Los eventos de entrada llegan antes de que la grilla actúe y se pueden cancelar.
    let cancelRowClick = false;
    stops.push(
      api.on('click', (event) => {
        const cancel = cancelRowClick && (event.target.kind === 'cell' || event.target.kind === 'row');
        if (cancel) event.preventGridDefault();
        log('click', describeEvent('click', event) + (cancel ? ' · cancelado con preventGridDefault()' : ''));
      }),
      api.on('keyDown', (event) => {
        const key = event.nativeEvent.key;
        if (key === 'Delete') {
          event.preventGridDefault();
          log('atajo propio', `Supr: acá se borrarían ${api.selection.getCount()} fila(s) seleccionada(s)`);
        } else if (key === 'Escape') {
          event.preventGridDefault();
          api.selection.clear();
        }
      }),
      api.on('contextMenu', (event) => {
        event.nativeEvent.preventDefault(); // sin el menú del navegador
        openMenu(event.nativeEvent.clientX, event.nativeEvent.clientY, menuItems(api, event.target, log));
        log('contextMenu', describeEvent('contextMenu', event));
      }),
    );
    // #endregion events

    // Menú contextual propio ------------------------------------------------
    let menu: HTMLElement | null = null;
    const closeMenu = (): void => {
      menu?.remove();
      menu = null;
    };
    const openMenu = (x: number, y: number, items: [string, () => void][]): void => {
      closeMenu();
      menu = element('div', { className: 'kdg-demo-api-menu' });
      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;
      menu.addEventListener('pointerdown', (event) => event.stopPropagation());
      for (const [label, action] of items) {
        menu.append(
          button(label, () => {
            action();
            closeMenu();
          }),
        );
      }
      document.body.append(menu);
    };
    window.addEventListener('pointerdown', closeMenu);
    window.addEventListener('keydown', closeMenu);
    cleanups.push(() => {
      window.removeEventListener('pointerdown', closeMenu);
      window.removeEventListener('keydown', closeMenu);
      closeMenu();
    });

    // Barra de herramientas -------------------------------------------------
    const fieldset = (legend: string, children: Node[]): HTMLFieldSetElement => element('fieldset', {}, [element('legend', { text: legend }), ...children]);
    let savedLayout: SavedLayout | null = null;
    let savedSelection: SelectionSnapshot | null = null;

    const columnBoxes = element('span');
    const restoreLayoutButton = button('Restaurar', () => savedLayout && restoreLayout(api, savedLayout));
    const restoreSelectionButton = button('Restaurar', () => savedSelection && api.selection.replace(savedSelection));
    const rowInput = element('input');
    rowInput.type = 'number';
    rowInput.value = '5000';
    rowInput.setAttribute('aria-label', 'Fila de los datos');
    const status = element('div', { className: 'kdg-demo-api-status' });

    page.controls.append(
      fieldset('Columnas', [columnBoxes, button('Ocultar todas', () => setAllVisible(api, false)), button('Mostrar todas', () => setAllVisible(api, true))]),
      fieldset('Disposición', [
        button('Guardar', () => {
          savedLayout = captureLayout(api);
          log('disposición guardada', `${savedLayout.order.length} columnas`);
          refresh();
        }),
        restoreLayoutButton,
        button('Desordenar', () => scrambleLayout(api)),
        button('Ajustar anchos', () => api.columns.autoSizeAll('displayedCells')),
      ]),
      fieldset('Selección', [
        button('Una de cada tres', () => selectEveryThird(api, log)),
        button('Guardar', () => {
          savedSelection = api.selection.getSnapshot();
          refresh();
        }),
        restoreSelectionButton,
        button('Limpiar', () => api.selection.clear()),
      ]),
      fieldset('Ir a', [
        rowInput,
        button('Ir a la fila', () => goToRow(api, rowInput.value, log)),
        button('Página anterior', () => api.viewport.scrollPage('up')),
        button('Página siguiente', () => api.viewport.scrollPage('down')),
      ]),
      checkbox('Cancelar el clic sobre las filas', cancelRowClick, (checked) => {
        cancelRowClick = checked;
      }).label,
      status,
    );

    // #region refresh
    // La barra no guarda una copia del estado: lo vuelve a leer cuando la grilla avisa.
    const refresh = (): void => {
      columnBoxes.replaceChildren(
        ...api.columns.getOrder().map((columnIndex) => {
          const column = api.columns.get(columnIndex);
          return checkbox(column.header || 'Casilla', column.visible, (visible) => api.columns.setVisible(columnIndex, visible)).label;
        }),
      );
      restoreLayoutButton.disabled = savedLayout === null;
      restoreSelectionButton.disabled = savedSelection === null;
      restoreSelectionButton.textContent = savedSelection ? `Restaurar (${savedSelection.count})` : 'Restaurar';
      status.textContent = describeStatus(api);
    };
    const watched: GridEventName[] = ['columnVisibilityChange', 'columnOrderChange', 'selectionChange', 'currentCellChange', 'firstVisibleRowChange', 'sortChange'];
    stops.push(...watched.map((name) => api.on(name, refresh)));
    // #endregion refresh
    cleanups.push(() => {
      for (const stop of stops) stop();
    });
    refresh();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
