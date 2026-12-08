import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, createSelectionCheckboxColumn, reactRenderer } from 'kdatagrid-react';
import type { AnyColumnDefinition, GridApi, GridEventMap, GridEventName, GridPointerTarget, SelectionSnapshot } from 'kdatagrid-react';
import { generateProductDataset } from '../../shared/productData';
import { productColumns } from '../../shared/columns';
import type { ProductRecord } from '../../shared/productData';
import { describeEvent } from './eventLog';
import { captureLayout, describeStatus, goToRow, menuItems, restoreLayout, scrambleLayout, selectEveryThird, setAllVisible } from './actions';
import type { SavedLayout } from './actions';
import './toolbar.css';

const MAX_LOG_ENTRIES = 200;

/** Un componente con estado dentro de una celda: usar la barra no lo reinicia. */
function ClickCounter(): JSX.Element {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {count} clics
    </button>
  );
}

const columns: AnyColumnDefinition<ProductRecord>[] = [
  createSelectionCheckboxColumn<ProductRecord>(),
  ...productColumns.slice(0, 5),
  { header: 'Contador', width: 110, sortable: false, valueAccessor: (product) => product.id, renderer: reactRenderer(() => <ClickCounter />) },
  ...productColumns.slice(5),
];

interface LogEntry {
  id: number;
  name: string;
  detail: string;
}

export function ToolbarReact(): JSX.Element {
  const [api, setApi] = useState<GridApi<ProductRecord> | null>(null);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [menu, setMenu] = useState<{ x: number; y: number; target: GridPointerTarget } | null>(null);
  const [cancelRowClick, setCancelRowClick] = useState(false);
  const [savedLayout, setSavedLayout] = useState<SavedLayout | null>(null);
  const [savedSelection, setSavedSelection] = useState<SelectionSnapshot | null>(null);
  const [row, setRow] = useState('5000');
  const [, setVersion] = useState(0);
  const nextId = useRef(1);
  const products = useMemo(() => generateProductDataset(20000), []);

  const log = (name: string, detail: string): void => {
    const entry = { id: nextId.current++, name, detail };
    setEntries((previous) => [entry, ...previous].slice(0, MAX_LOG_ENTRIES));
  };
  // #region events
  // Cada evento de la grilla es un prop on<Evento>, con el mismo dato que recibe api.on.
  const record =
    <K extends GridEventName>(name: K) =>
    (event: GridEventMap<ProductRecord>[K]): void => {
      log(name, describeEvent(name, event));
      // La barra no guarda una copia del estado: se vuelve a dibujar y lo lee de la grilla.
      setVersion((value) => value + 1);
    };
  // #endregion events

  useEffect(() => {
    if (!menu) return undefined;
    const close = (): void => setMenu(null);
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [menu]);

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Barra de herramientas y eventos</h2>
        <p>
          Los controles de abajo usan la API de la grilla, que llega con <code>apiRef</code>: mostrar y ocultar columnas,
          guardar y restaurar su disposición, guardar la selección e ir a una fila. El panel «Eventos» registra cada
          evento con su causa. Sumá clics en la columna Contador y después usá la barra: el contador no se reinicia.
          Probá también el clic derecho sobre una celda o un encabezado, Supr y Esc.
        </p>
      </div>
      {api && (
        <div className="kdg-demo-api-toolbar">
          <fieldset>
            <legend>Columnas</legend>
            {api.columns.getOrder().map((columnIndex) => {
              const column = api.columns.get(columnIndex);
              return (
                <label key={columnIndex}>
                  <input type="checkbox" checked={column.visible} onChange={(event) => api.columns.setVisible(columnIndex, event.target.checked)} />
                  {column.header || 'Casilla'}
                </label>
              );
            })}
            <button type="button" onClick={() => setAllVisible(api, false)}>
              Ocultar todas
            </button>
            <button type="button" onClick={() => setAllVisible(api, true)}>
              Mostrar todas
            </button>
          </fieldset>
          <fieldset>
            <legend>Disposición</legend>
            <button
              type="button"
              onClick={() => {
                const layout = captureLayout(api);
                setSavedLayout(layout);
                log('disposición guardada', `${layout.order.length} columnas`);
              }}
            >
              Guardar
            </button>
            <button type="button" disabled={!savedLayout} onClick={() => savedLayout && restoreLayout(api, savedLayout)}>
              Restaurar
            </button>
            <button type="button" onClick={() => scrambleLayout(api)}>
              Desordenar
            </button>
            <button type="button" onClick={() => api.columns.autoSizeAll('displayedCells')}>
              Ajustar anchos
            </button>
          </fieldset>
          <fieldset>
            <legend>Selección</legend>
            <button type="button" onClick={() => selectEveryThird(api, log)}>
              Una de cada tres
            </button>
            <button type="button" onClick={() => setSavedSelection(api.selection.getSnapshot())}>
              Guardar
            </button>
            <button type="button" disabled={!savedSelection} onClick={() => savedSelection && api.selection.replace(savedSelection)}>
              {savedSelection ? `Restaurar (${savedSelection.count})` : 'Restaurar'}
            </button>
            <button type="button" onClick={() => api.selection.clear()}>
              Limpiar
            </button>
          </fieldset>
          <fieldset>
            <legend>Ir a</legend>
            <input type="number" value={row} onChange={(event) => setRow(event.target.value)} aria-label="Fila de los datos" />
            <button type="button" onClick={() => goToRow(api, row, log)}>
              Ir a la fila
            </button>
            <button type="button" onClick={() => api.viewport.scrollPage('up')}>
              Página anterior
            </button>
            <button type="button" onClick={() => api.viewport.scrollPage('down')}>
              Página siguiente
            </button>
          </fieldset>
          <label>
            <input type="checkbox" checked={cancelRowClick} onChange={(event) => setCancelRowClick(event.target.checked)} />
            Cancelar el clic sobre las filas
          </label>
          <div className="kdg-demo-api-status">{describeStatus(api)}</div>
        </div>
      )}
      <div className="kdg-demos-page-body kdg-demo-api-body">
        <div className="kdg-demos-grid-area">
          {/* #region grid */}
          <KDataGrid
            dataset={products}
            columns={columns}
            defaultColumn={{ minWidth: 48, maxAutoSizeWidth: 420 }}
            apiRef={setApi}
            onClick={(event) => {
              const cancel = cancelRowClick && (event.target.kind === 'cell' || event.target.kind === 'row');
              if (cancel) event.preventGridDefault();
              log('click', describeEvent('click', event) + (cancel ? ' · cancelado con preventGridDefault()' : ''));
            }}
            onContextMenu={(event) => {
              event.nativeEvent.preventDefault(); // sin el menú del navegador
              setMenu({ x: event.nativeEvent.clientX, y: event.nativeEvent.clientY, target: event.target });
              log('contextMenu', describeEvent('contextMenu', event));
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.key === 'Delete') {
                event.preventGridDefault();
                log('atajo propio', `Supr: acá se borrarían ${event.api.selection.getCount()} fila(s) seleccionada(s)`);
              } else if (event.nativeEvent.key === 'Escape') {
                event.preventGridDefault();
                event.api.selection.clear();
              }
            }}
            onDoubleClick={record('doubleClick')}
            onSelectionChange={record('selectionChange')}
            onCurrentCellChange={record('currentCellChange')}
            onSortChange={record('sortChange')}
            onFirstVisibleRowChange={record('firstVisibleRowChange')}
            onColumnWidthChange={record('columnWidthChange')}
            onColumnResizeEnd={record('columnResizeEnd')}
            onColumnOrderChange={record('columnOrderChange')}
            onColumnVisibilityChange={record('columnVisibilityChange')}
            onDatasetChange={record('datasetChange')}
          />
          {/* #endregion grid */}
        </div>
        <div className="kdg-demo-api-log">
          <div className="kdg-demo-api-log-title">
            <span>Eventos ({entries.length})</span>
            <button type="button" onClick={() => setEntries([])}>
              Limpiar
            </button>
          </div>
          <div className="kdg-demo-api-log-entries">
            {entries.map((entry) => (
              <div key={entry.id} className="kdg-demo-api-log-entry">
                <strong>{entry.name}</strong> {entry.detail}
              </div>
            ))}
          </div>
        </div>
      </div>
      {menu && api && (
        <div className="kdg-demo-api-menu" style={{ left: menu.x, top: menu.y }} onPointerDown={(event) => event.stopPropagation()}>
          {menuItems(api, menu.target, log).map(([label, action]) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                action();
                setMenu(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
