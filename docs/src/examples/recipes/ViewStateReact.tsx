import { useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { GridApi } from 'kdatagrid-react';
import { catalog, catalogColumns } from '../selection/catalog';
import type { CatalogProduct } from '../selection/catalog';
import { forgetView, localViewStore, restoreView, saveView } from './view-state';
import type { ColumnSchema, ViewResult } from './view-state';
import './recipes.css';

const SCHEMA: ColumnSchema = ['codigo', 'nombre', 'categoria', 'precio'];
const keyOf = (product: CatalogProduct): string => product.code;
const STORAGE_KEY = 'kdatagrid-docs:vista-guardada:react';
const store = localViewStore(STORAGE_KEY);
const columns = catalogColumns();

const readStored = (): string => {
  try {
    return store.read() ?? '(nada guardado)';
  } catch {
    return '(no se pudo leer)';
  }
};

/** El mismo código de captura y restauración, conectado con apiRef. */
export function ViewStateReact(): JSX.Element {
  // #region connect
  const apiRef = useRef<GridApi<CatalogProduct>>(null);
  const [instance, setInstance] = useState(0);
  const [result, setResult] = useState<ViewResult>({ ok: true, message: 'La grilla arranca con su disposición inicial.' });
  const [stored, setStored] = useState(readStored);

  const run = (action: (api: GridApi<CatalogProduct>) => ViewResult) => () => {
    if (!apiRef.current) return;
    setResult(action(apiRef.current));
    setStored(readStored());
  };
  // #endregion connect

  return (
    <div className="recipe-demo">
      <div className="recipe-controls">
        <fieldset className="recipe-group">
          <legend>Vista</legend>
          <button type="button" onClick={run((api) => saveView(api, store, SCHEMA, keyOf))}>
            Guardar vista
          </button>
          <button type="button" onClick={run((api) => restoreView(api, store, SCHEMA, keyOf))}>
            Restaurar vista
          </button>
          <button type="button" onClick={run(() => forgetView(store))}>
            Olvidar vista
          </button>
        </fieldset>
        <fieldset className="recipe-group">
          <legend>Grilla</legend>
          <button
            type="button"
            onClick={() => {
              setInstance((value) => value + 1);
              setResult({ ok: true, message: 'Grilla recreada (otra key): arranca en su estado inicial.' });
            }}
          >
            Recrear la grilla
          </button>
        </fieldset>
      </div>
      <div className="recipe-grid">
        <KDataGrid key={instance} dataset={catalog} columns={columns} apiRef={apiRef} />
      </div>
      <div className="recipe-panels">
        <section className="recipe-state">
          <p className={result.ok ? 'recipe-ok' : 'recipe-error'}>{result.message}</p>
          <p>Clave de almacenamiento: {STORAGE_KEY}</p>
          <pre>{stored}</pre>
        </section>
      </div>
    </div>
  );
}
