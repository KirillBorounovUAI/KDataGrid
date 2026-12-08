import type { GridApi, GridPointerTarget } from 'kdatagrid-core';

/**
 * Lo que hace la barra de herramientas, escrito sólo con `GridApi`. Sirve
 * igual para Vanilla y para React: cambia cómo se conectan los botones.
 */

export type Log = (name: string, detail: string) => void;

// #region columns
/** Muestra u oculta todas las columnas en un solo paso. */
export function setAllVisible<T>(api: GridApi<T>, visible: boolean): void {
  api.batch(() => {
    for (const columnIndex of api.columns.getOrder()) api.columns.setVisible(columnIndex, visible);
  });
}
// #endregion columns

// #region layout
export interface SavedLayout {
  order: number[];
  widths: number[];
  visible: boolean[];
}

export function captureLayout<T>(api: GridApi<T>): SavedLayout {
  const order = api.columns.getOrder();
  const indices = order.map((_, columnIndex) => columnIndex);
  return {
    order,
    widths: indices.map((columnIndex) => api.columns.getWidth(columnIndex)),
    visible: indices.map((columnIndex) => api.columns.isVisible(columnIndex)),
  };
}

/** Aplica anchos, visibilidad y orden juntos: la grilla se redibuja una vez. */
export function restoreLayout<T>(api: GridApi<T>, layout: SavedLayout): void {
  api.batch(() => {
    layout.widths.forEach((width, columnIndex) => api.columns.setWidth(columnIndex, width));
    layout.visible.forEach((visible, columnIndex) => api.columns.setVisible(columnIndex, visible));
    api.columns.setOrder(layout.order);
  });
}

/** Invierte el orden y cambia los anchos, para tener algo que restaurar. */
export function scrambleLayout<T>(api: GridApi<T>): void {
  api.batch(() => {
    const reversed = api.columns.getOrder().reverse();
    api.columns.setOrder(reversed);
    reversed.forEach((columnIndex, position) => api.columns.setWidth(columnIndex, 90 + ((position * 37) % 140)));
  });
}
// #endregion layout

// #region selection
/** Selecciona una fila de cada tres con una sola operación, sin armar una lista. */
export function selectEveryThird<T>(api: GridApi<T>, log: Log): void {
  function* everyThird(): Generator<number> {
    for (let sourceIndex = 0; sourceIndex < api.data.getRowCount(); sourceIndex += 3) yield sourceIndex;
  }
  const start = performance.now();
  api.selection.select(everyThird());
  log('selection.select', `una de cada tres filas en ${(performance.now() - start).toFixed(1)} ms`);
}
// #endregion selection

// #region navigation
/** Lleva la celda actual a una fila de los datos y devuelve el foco a la grilla. */
export function goToRow<T>(api: GridApi<T>, text: string, log: Log): void {
  const sourceIndex = Number(text);
  const rowCount = api.data.getRowCount();
  if (text.trim() === '' || !Number.isInteger(sourceIndex) || sourceIndex < 0 || sourceIndex >= rowCount) {
    log('ir a la fila', `«${text}» no es una fila entre 0 y ${rowCount - 1}`);
    return;
  }
  const firstVisibleColumn = api.columns.getVisibleOrder()[0];
  if (firstVisibleColumn === undefined) {
    // Sin columnas visibles no hay celda actual: se conserva la posición para cuando vuelvan.
    api.viewport.setFirstVisibleRow(sourceIndex);
    return;
  }
  const columnIndex = api.navigation.getCurrentCell()?.columnIndex ?? firstVisibleColumn;
  api.navigation.setCurrentCell({ sourceIndex, columnIndex });
  api.focus();
}
// #endregion navigation

/** Una línea con el estado que le interesa a la barra, leído de la grilla. */
export function describeStatus<T>(api: GridApi<T>): string {
  const current = api.navigation.getCurrentCell();
  const first = api.viewport.getFirstVisibleRow();
  const sort = api.sorting.get().map((item) => `columna ${item.columnIndex} ${item.direction}`).join(', ');
  return [
    `Seleccionadas: ${api.selection.getCount()} (${api.selection.getState()})`,
    `celda actual: ${current ? `fila ${current.sourceIndex}, columna ${current.columnIndex}` : 'ninguna'}`,
    `primera fila a la vista: ${first ? `${first.sourceIndex} (posición ${first.viewIndex})` : 'ninguna'}`,
    `orden: ${sort || 'ninguno'}`,
  ].join(' · ');
}

// #region menu
/** Opciones del menú contextual según dónde se hizo clic. */
export function menuItems<T>(api: GridApi<T>, target: GridPointerTarget, log: Log): [string, () => void][] {
  if (target.kind === 'cell' || target.kind === 'row') {
    const sourceIndex = target.sourceIndex;
    const items: [string, () => void][] = [
      [`Seleccionar sólo la fila ${sourceIndex}`, () => api.selection.replace([sourceIndex])],
      [api.selection.isSelected(sourceIndex) ? 'Quitar de la selección' : 'Agregar a la selección', () => api.selection.toggle(sourceIndex)],
    ];
    if (target.kind === 'cell') {
      const cell = { sourceIndex, columnIndex: target.columnIndex };
      items.push(['Hacerla la celda actual', () => api.navigation.setCurrentCell(cell)]);
      items.push(['Registrar su valor', () => log('data.getDisplayValue', String(api.data.getDisplayValue(cell)))]);
    }
    return items;
  }
  if (target.kind === 'columnHeader') {
    const columnIndex = target.columnIndex;
    const items: [string, () => void][] = [
      ['Ocultar la columna', () => api.columns.setVisible(columnIndex, false)],
      ['Ajustar el ancho al contenido', () => api.columns.autoSize(columnIndex, 'displayedCells')],
    ];
    if (api.columns.get(columnIndex).kind === 'data') {
      items.push(['Ordenar de menor a mayor', () => api.sorting.set([{ columnIndex, direction: 'asc' }])]);
      items.push(['Ordenar de mayor a menor', () => api.sorting.set([{ columnIndex, direction: 'desc' }])]);
    }
    items.push(['Quitar el orden', () => api.sorting.clear()]);
    return items;
  }
  return [['Mostrar todas las columnas', () => setAllVisible(api, true)]];
}
// #endregion menu
