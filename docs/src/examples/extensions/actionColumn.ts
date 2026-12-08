import type { ExtensionColumnDefinition, RowContext } from 'kdatagrid-core';

interface Action<T> {
  header: string;
  label: (row: T) => string;
  run: (row: T) => void;
  pressed?: (row: T) => boolean;
}

/** Una acción por fila. La aplicación decide qué hacer y dónde guardar el estado. */
export function actionColumn<T>(action: Action<T>): ExtensionColumnDefinition<T> {
  return {
    header: action.header,
    width: 104,
    extension: {
      create(services, columnIndex) {
        const buttons = new Map<HTMLElement, { button: HTMLButtonElement; row: T }>();

        function paint(button: HTMLButtonElement, row: T) {
          button.textContent = action.label(row);
          if (action.pressed) button.setAttribute('aria-pressed', String(action.pressed(row)));
        }

        function activate(context: RowContext<T>) {
          services.currentCell.moveTo(context.viewIndex, columnIndex);
          action.run(context.row);
          for (const { button, row } of buttons.values()) paint(button, row);
        }

        return {
          bindCell(host, context) {
            const button = host.ownerDocument.createElement('button');
            button.type = 'button';
            button.tabIndex = -1;
            // La grilla sigue ofreciendo el clic cancelable, pero no selecciona la fila.
            button.setAttribute('data-kdg-extension-interactive', 'true');
            button.onclick = () => {
              host.closest<HTMLElement>('.kdg-root')?.focus({ preventScroll: true });
              activate(context);
            };
            buttons.set(host, { button, row: context.row });
            paint(button, context.row);
            host.append(button);
          },
          unbindCell(host) {
            const binding = buttons.get(host);
            if (!binding) return;
            binding.button.onclick = null;
            binding.button.remove();
            buttons.delete(host);
          },
          activateViaKeyboard: activate,
          destroy() {
            buttons.clear();
          },
        };
      },
    },
  };
}
