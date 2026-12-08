import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { catalog, catalogColumns } from '../selection/catalog';
import type { CatalogProduct } from '../selection/catalog';
import { forgetView, localViewStore, restoreView, saveView } from './view-state';
import type { ColumnSchema, ViewResult, ViewStore } from './view-state';
import { button, element, group } from './recipe-ui';
import './recipes.css';

// #region schema
/** Un id por columnIndex, en el orden de catalogColumns(). */
const SCHEMA: ColumnSchema = ['codigo', 'nombre', 'categoria', 'precio'];
const keyOf = (product: CatalogProduct): string => product.code;
const STORAGE_KEY = 'kdatagrid-docs:vista-guardada:vanilla';
// #endregion schema

export function mountViewState(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const controls = element('div', 'recipe-controls');
    const gridHost = element('div', 'recipe-grid');
    const panels = element('div', 'recipe-panels');
    const state = element('section', 'recipe-state');
    panels.append(state);
    container.append(controls, gridHost, panels);

    const realStore = localViewStore(STORAGE_KEY);
    const unavailable = element('input');
    unavailable.type = 'checkbox';
    // Simula un almacenamiento bloqueado: cada operación lanza.
    const store: ViewStore = {
      read: () => (unavailable.checked ? fail() : realStore.read()),
      write: (text) => (unavailable.checked ? fail() : realStore.write(text)),
      remove: () => (unavailable.checked ? fail() : realStore.remove()),
    };
    function fail(): never {
      throw new Error('almacenamiento no disponible (simulado)');
    }

    let api: GridApi<CatalogProduct>;
    cleanups.push(() => api?.destroy());
    create(catalog);
    let message: ViewResult = { ok: true, message: 'La grilla arranca con su disposición inicial. Cambiala y guardala.' };
    const visibility = element('span', 'recipe-visibility');

    function create(rows: readonly CatalogProduct[]): void {
      api = createGrid(gridHost, { dataset: rows, columns: catalogColumns() });
      api.on('columnVisibilityChange', () => renderVisibility());
    }

    // #region visibility
    // Un selector de columnas mínimo: una casilla por columna.
    function renderVisibility(): void {
      visibility.replaceChildren(
        ...SCHEMA.map((_id, columnIndex) => {
          const label = element('label');
          const box = element('input');
          box.type = 'checkbox';
          box.checked = api.columns.isVisible(columnIndex);
          box.addEventListener('change', () => api.columns.setVisible(columnIndex, box.checked));
          label.append(box, ` ${api.columns.get(columnIndex).header}`);
          return label;
        }),
      );
    }
    // #endregion visibility

    function show(): void {
      let stored: string;
      try {
        stored = realStore.read() ?? '(nada guardado)';
      } catch {
        stored = '(no se pudo leer)';
      }
      state.replaceChildren(
        element('p', message.ok ? 'recipe-ok' : 'recipe-error', message.message),
        element('p', undefined, `Clave de almacenamiento: ${STORAGE_KEY}`),
        element('pre', undefined, stored),
      );
    }

    const act = (run: () => ViewResult) => () => {
      message = run();
      show();
    };

    const recreate = (rows: readonly CatalogProduct[]): ViewResult => {
      api.destroy();
      create(rows);
      renderVisibility();
      return { ok: true, message: `Grilla recreada con ${rows.length} filas, en su estado inicial.` };
    };

    const savedFirstRow = (): string | null => {
      try {
        const parsed = JSON.parse(realStore.read() ?? 'null') as { firstRow?: unknown } | null;
        return typeof parsed?.firstRow === 'string' ? parsed.firstRow : null;
      } catch {
        return null;
      }
    };

    const unavailableLabel = element('label');
    unavailableLabel.append(unavailable, ' Simular almacenamiento no disponible');

    controls.append(
      group(
        'Vista',
        button('Guardar vista', act(() => saveView(api, store, SCHEMA, keyOf))),
        button('Restaurar vista', act(() => restoreView(api, store, SCHEMA, keyOf))),
        button('Olvidar vista', act(() => forgetView(store))),
      ),
      group(
        'Grilla',
        button('Ir a la fila SKU-110', act(() => {
          api.viewport.setFirstVisibleRow(catalog.findIndex((product) => product.code === 'SKU-110'));
          return { ok: true, message: 'SKU-110 pasó a ser la primera fila a la vista.' };
        })),
        button('Recrear la grilla', act(() => recreate(catalog))),
        button('Recrear sin la fila guardada', act(() => {
          const missing = savedFirstRow();
          if (missing === null) return { ok: false, message: 'No hay una fila guardada para quitar.' };
          return recreate(catalog.filter((product) => product.code !== missing));
        })),
      ),
      group('Columnas visibles', visibility),
      group(
        'Fallas',
        button('Guardar contenido corrupto', act(() => {
          realStore.write('{"format": "kdatagrid-docs/vista-guardada", ');
          return { ok: true, message: 'Se guardó un contenido corrupto. Probá «Restaurar vista».' };
        })),
        button('Guardar una vista de otras columnas', act(() => {
          realStore.write(JSON.stringify({ format: 'kdatagrid-docs/vista-guardada', version: 1, schema: ['id', 'titulo'], order: ['id', 'titulo'], columns: {}, sort: [], firstRow: null }));
          return { ok: true, message: 'Se guardó una vista hecha para otras columnas. Probá «Restaurar vista».' };
        })),
        unavailableLabel,
      ),
    );

    renderVisibility();
    show();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
