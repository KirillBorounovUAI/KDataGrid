import { createGrid, createSelectionCheckboxColumn } from 'kdatagrid-core';
import type { AnyColumnDefinition, GridApi } from 'kdatagrid-core';
import { sourceIndexColumn } from './index-columns';
import { replaceKeepingSelection, restoreOnDatasetChange } from './selection-by-code';
import type { KeyRestore } from './selection-by-code';
import { ORIGIN, START, TARGETS, codeOf } from './items';
import type { Item } from './items';
import { button, createLog, element, group } from './recipe-ui';
import './recipes.css';

export function mountSelectionByCode(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const columns: AnyColumnDefinition<Item>[] = [
      createSelectionCheckboxColumn<Item>(),
      sourceIndexColumn<Item>(),
      { header: 'Código', width: 80, wrapMode: 'none', valueAccessor: (row) => row.code || '(sin código)' },
      { header: 'Nombre', width: 260, valueAccessor: (row) => row.name },
    ];

    const controls = element('div', 'recipe-controls');
    const gridHost = element('div', 'recipe-grid');
    const panels = element('div', 'recipe-panels');
    const state = element('section', 'recipe-state');
    const log = createLog('Eventos');
    panels.append(state, log.root);
    container.append(controls, gridHost, panels);

    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Item>;
    cleanups.push(() => api?.destroy());
    api = createGrid(gridHost, { dataset: ORIGIN, columns });
    api.selection.replace(START);

    const viaEvent = element('input');
    viaEvent.type = 'checkbox';
    const viaEventLabel = element('label');
    viaEventLabel.append(viaEvent, ' Restaurar al recibir datasetChange');
    const listener = restoreOnDatasetChange(api, codeOf, (result) => report(result));

    let lastResult = 'Datos [A, B, C] con A y C seleccionados. Elegí un reemplazo.';
    const selection = (): string =>
      Array.from(api.selection.getSnapshot().sourceIndices(), (index) => `${api.data.getRow(index).code || '—'} (sourceIndex ${index})`).join(', ') ||
      'vacía';
    const show = (): void => {
      const rows = Array.from({ length: api.data.getRowCount() }, (_, index) => api.data.getRow(index).code || '—');
      state.replaceChildren(
        element('p', undefined, `Datos actuales: [${rows.join(', ')}]`),
        element('p', undefined, `Selección: ${selection()}`),
        element('p', 'recipe-result', lastResult),
      );
    };
    const report = (result: KeyRestore): void => {
      lastResult =
        `Seleccionados: ${result.selected.length ? result.selected.join(', ') : 'ninguno'}. ` +
        `Códigos que ya no están: ${result.missing.length ? result.missing.join(', ') : 'ninguno'}. ` +
        `Códigos repetidos, sin seleccionar: ${result.ambiguous.length ? result.ambiguous.join(', ') : 'ninguno'}.`;
    };

    const stopSelection = api.on('selectionChange', (event) => {
      log.write(`selectionChange ${event.previous.count} → ${event.current.count} (reason: ${event.reason})`);
      show();
    });

    const resetToOrigin = (): void => {
      api.batch(() => {
        api.data.setDataset(ORIGIN);
        api.selection.replace(START);
      });
    };

    controls.append(
      group(
        'Reemplazar los datos, con A y C seleccionados',
        ...TARGETS.map((target) =>
          button(target.label, () => {
            resetToOrigin();
            log.write(`— Reemplazar por ${target.label}`);
            if (viaEvent.checked) {
              listener.captureNow();
              api.data.setDataset(target.rows);
            } else {
              report(replaceKeepingSelection(api, target.rows, codeOf));
            }
            show();
          }),
        ),
        viaEventLabel,
      ),
      group('Datos de partida', button('Volver a [A, B, C]', () => {
        log.write('— Volver a [A, B, C]');
        resetToOrigin();
        lastResult = 'Datos [A, B, C] con A y C seleccionados.';
        show();
      })),
    );

    cleanups.push(() => {
      stopSelection();
      listener.dispose();
    });
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
