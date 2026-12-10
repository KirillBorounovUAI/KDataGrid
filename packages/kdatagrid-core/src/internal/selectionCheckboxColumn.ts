// Contrato en ../../../../engineering/specs/11-extensions.md

import type {
  ChangeReason,
  CheckboxInstance,
  ColumnExtensionInstance,
  ColumnExtensionServices,
  ExtensionColumnDefinition,
  HeaderCheckboxInstance,
  HeaderCheckboxState,
  HeaderCheckboxViewFactory,
  RowCheckboxState,
  RowCheckboxViewFactory,
  RowContext,
  SelectionState,
  SelectionCheckboxColumnOptions,
} from '../types';
import { EXTENSION_BINDING_GENERATION, EXTENSION_INTERACTIVE_ATTR, RUN_EXTENSION_INTERACTION } from './constants';

type InteractionRunner = (reason: ChangeReason, fn: () => void) => void;
type BindingGenerationReader = (columnIndex: number) => number | null;

interface RowCheckboxBinding {
  instance: CheckboxInstance | null;
  sourceIndex: number;
  generation: number | null;
}

// Una acción guardada por una vista propia puede llegar después de reciclar su host.
function releaseBinding(binding: RowCheckboxBinding): void {
  const instance = binding.instance;
  binding.instance = null;
  instance?.destroy();
}

function interactionRunnerOf(services: ColumnExtensionServices): InteractionRunner {
  const hook = (services as unknown as Record<symbol, unknown>)[RUN_EXTENSION_INTERACTION];
  return typeof hook === 'function' ? (hook as InteractionRunner) : (_reason, fn) => fn();
}

function bindingGenerationReaderOf(services: ColumnExtensionServices): BindingGenerationReader {
  const hook = (services as unknown as Record<symbol, unknown>)[EXTENSION_BINDING_GENERATION];
  return typeof hook === 'function' ? (hook as BindingGenerationReader) : () => 0;
}

function aggregateToHeaderState(state: SelectionState): HeaderCheckboxState {
  if (state === 'all') return 'checked';
  if (state === 'partial') return 'indeterminate';
  return 'unchecked';
}

function createBuiltinRowCheckboxView(): RowCheckboxViewFactory {
  return {
    create(host, actions) {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'kdg-selection-checkbox kdg-selection-checkbox-row';
      input.tabIndex = -1;
      input.setAttribute(EXTENSION_INTERACTIVE_ATTR, 'true');
      input.addEventListener('click', (event) => {
        actions.activate({ shiftKey: event.shiftKey });
        host.closest<HTMLElement>('.kdg-root')?.focus({ preventScroll: true });
      });
      host.appendChild(input);
      return {
        update(state: RowCheckboxState) {
          input.checked = state.checked;
        },
        destroy() {
          input.remove();
        },
      };
    },
  };
}

function createBuiltinHeaderCheckboxView(): HeaderCheckboxViewFactory {
  return {
    create(host, actions) {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'kdg-selection-checkbox kdg-selection-checkbox-header';
      input.tabIndex = -1;
      input.setAttribute(EXTENSION_INTERACTIVE_ATTR, 'true');
      input.addEventListener('click', () => {
        actions.activate();
        host.closest<HTMLElement>('.kdg-root')?.focus({ preventScroll: true });
      });
      host.appendChild(input);
      return {
        update(state: HeaderCheckboxState) {
          input.checked = state === 'checked';
          input.indeterminate = state === 'indeterminate';
        },
        destroy() {
          input.remove();
        },
      };
    },
  };
}

function createSelectionCheckboxExtension<T>(rowView: RowCheckboxViewFactory, headerView: HeaderCheckboxViewFactory) {
  return {
    create(services: ColumnExtensionServices, columnIndex: number): ColumnExtensionInstance<T> {
      const selection = services.selection;
      const runInteraction = interactionRunnerOf(services);
      const bindingGeneration = bindingGenerationReaderOf(services);
      const mountedByHost = new Map<HTMLElement, RowCheckboxBinding>();
      let headerInstance: HeaderCheckboxInstance | null = null;
      let destroyed = false;

      const resync = (): void => {
        for (const { instance, sourceIndex } of mountedByHost.values()) {
          instance?.update({ checked: selection.isSelected(sourceIndex) });
        }
        if (headerInstance) headerInstance.update(aggregateToHeaderState(selection.getState()));
      };

      const unsubscribe = selection.subscribe(resync);

      function activateRow(rowContext: RowContext<T>, modifiers: { shiftKey: boolean }): void {
        runInteraction('checkbox', () => {
          services.currentCell.moveTo(rowContext.viewIndex, columnIndex);

          if (modifiers.shiftKey && selection.multiSelect) {
            selection.selectRangeTo(rowContext.viewIndex);
          } else {
            selection.toggle(rowContext.sourceIndex);
            selection.setAnchor(rowContext.viewIndex);
          }
        });
      }

      return {
        mountHeader(headerHost) {
          if (!selection.multiSelect) return;
          headerInstance = headerView.create(headerHost, {
            activate() {
              if (destroyed || bindingGeneration(columnIndex) === null) return;
              runInteraction('checkbox', () => {
                if (selection.getState() === 'all') selection.clear();
                else selection.selectAll();
              });
            },
          });
          headerInstance.update(aggregateToHeaderState(selection.getState()));
        },
        bindCell(cellHost, rowContext) {
          const binding: RowCheckboxBinding = { instance: null, sourceIndex: rowContext.sourceIndex, generation: bindingGeneration(columnIndex) };
          const instance = rowView.create(cellHost, {
            activate(modifiers) {
              if (binding.instance === null) return;
              const current = bindingGeneration(columnIndex);
              if (current === null || current !== binding.generation) return;
              activateRow(rowContext, { shiftKey: modifiers?.shiftKey ?? false });
            },
          });
          binding.instance = instance;
          mountedByHost.set(cellHost, binding);
          instance.update({ checked: selection.isSelected(rowContext.sourceIndex) });
        },
        unbindCell(cellHost) {
          const binding = mountedByHost.get(cellHost);
          if (!binding) return;
          mountedByHost.delete(cellHost);
          releaseBinding(binding);
        },
        activateViaKeyboard(rowContext, modifiers) {
          activateRow(rowContext, modifiers);
        },
        destroy() {
          destroyed = true;
          unsubscribe();
          for (const binding of mountedByHost.values()) releaseBinding(binding);
          mountedByHost.clear();
          headerInstance?.destroy();
          headerInstance = null;
        },
      };
    },
  };
}

/** Crea una columna vinculada al modelo de selección de la grilla. */
export function createSelectionCheckboxColumn<T>(options: SelectionCheckboxColumnOptions<T> = {}): ExtensionColumnDefinition<T> {
  const rowView = options.checkboxView?.row ?? createBuiltinRowCheckboxView();
  const headerView = options.checkboxView?.header ?? createBuiltinHeaderCheckboxView();

  return {
    header: options.header ?? '',
    width: options.width ?? 40,
    minWidth: options.minWidth ?? 32,
    maxWidth: options.maxWidth,
    resizable: options.resizable ?? true,
    reorderable: options.reorderable ?? false,
    frozen: options.frozen ?? false,
    cellClassName: options.cellClassName,
    cellStyle: options.cellStyle,
    headerClassName: options.headerClassName,
    headerStyle: options.headerStyle,
    extension: createSelectionCheckboxExtension<T>(rowView, headerView),
  };
}
