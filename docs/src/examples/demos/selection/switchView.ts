import type { HeaderCheckboxViewFactory, RowCheckboxViewFactory, SelectionCheckboxViewOptions } from 'kdatagrid-core';

/**
 * Una vista propia para la columna de checkbox: interruptores en lugar de
 * casillas. La vista sólo dibuja el estado que recibe en `update` y avisa la
 * activación con `actions.activate`; qué se selecciona lo sigue decidiendo la
 * columna, igual que con las casillas incorporadas.
 */

// El elemento que recibe el clic lleva este atributo: así la grilla sabe que el
// clic es del control y no selecciona la fila como con un clic común.
const CONTROL_ATTRIBUTE = 'data-kdg-extension-interactive';

function createSwitch(label: string): HTMLSpanElement {
  const control = document.createElement('span');
  control.className = 'interruptor';
  control.setAttribute('role', 'checkbox');
  control.setAttribute('aria-label', label);
  control.setAttribute(CONTROL_ATTRIBUTE, 'true');
  return control;
}

// #region row
const rowSwitch: RowCheckboxViewFactory = {
  create(host, actions) {
    const control = createSwitch('Seleccionar la fila');
    // Shift extiende la selección hasta esta fila: la vista sólo lo informa.
    const onClick = (event: MouseEvent): void => actions.activate({ shiftKey: event.shiftKey });
    control.addEventListener('click', onClick);
    host.append(control);
    return {
      update(state) {
        control.setAttribute('aria-checked', String(state.checked));
      },
      destroy() {
        control.removeEventListener('click', onClick);
        control.remove();
      },
    };
  },
};
// #endregion row

// #region header
const headerSwitch: HeaderCheckboxViewFactory = {
  create(host, actions) {
    const control = createSwitch('Seleccionar todas las filas');
    const onClick = (): void => actions.activate();
    control.addEventListener('click', onClick);
    host.append(control);
    return {
      // 'checked': todas; 'indeterminate': algunas; 'unchecked': ninguna.
      update(state) {
        control.setAttribute('aria-checked', state === 'checked' ? 'true' : state === 'indeterminate' ? 'mixed' : 'false');
      },
      destroy() {
        control.removeEventListener('click', onClick);
        control.remove();
      },
    };
  },
};
// #endregion header

export const switchView: SelectionCheckboxViewOptions = { row: rowSwitch, header: headerSwitch };
