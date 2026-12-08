import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { GridApi } from 'kdatagrid-react';
import { AMOUNT_COLUMN, SIZES, formatCount, formatRows, orderColumns, orderDefaults, ordersDataset } from './orders';
import type { Order } from './orders';
import { formatFrames, formatMs, painted, runFrames, timeUntilPainted } from './measure';
import './performance.css';

interface GridState {
  rows: number;
  mounted: number;
  first: number | null;
}

/**
 * Una grilla con hasta diez millones de filas con <KDataGrid>. Los botones
 * hacen operaciones sobre todo el dataset y el panel muestra cuánto tardó cada
 * una en este navegador y cuántas filas hay de verdad en la página.
 */
export function PerformanceReact(): JSX.Element {
  const [api, setApi] = useState<GridApi<Order> | null>(null);
  const [size, setSize] = useState<number>(SIZES[1]);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<GridState | null>(null);
  const [last, setLast] = useState('—');
  const [sweepResult, setSweepResult] = useState('—');
  const [sorted, setSorted] = useState(false);
  const [selected, setSelected] = useState(false);
  const gridArea = useRef<HTMLDivElement>(null);
  const sweep = useRef<ReturnType<typeof runFrames> | null>(null);
  const changedAt = useRef(performance.now());
  const active = useRef(true);

  // #region data
  // Un dataset por índice: la grilla pide cada fila cuando la necesita. Se
  // calcula de nuevo sólo al cambiar la cantidad: otro objeto en `dataset`
  // reemplaza los datos.
  const dataset = useMemo(() => ordersDataset(size), [size]);
  // #endregion data

  // #region state
  const showState = (grid: GridApi<Order>): void =>
    setState({
      rows: grid.view.getRowCount(),
      // Las filas que existen como elementos de la página, sea cual sea el tamaño del dataset.
      mounted: gridArea.current?.querySelectorAll('.kdg-row').length ?? 0,
      first: grid.viewport.getFirstVisibleRow()?.viewIndex ?? null,
    });
  // #endregion state

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      sweep.current?.cancel();
    };
  }, []);

  // Tiempo hasta ver los datos nuevos: desde el cambio hasta dos cuadros después del render.
  useEffect(() => {
    if (!api) return;
    const start = changedAt.current;
    void painted().then(() => {
      if (!active.current) return;
      setLast(`Mostrar ${formatRows(size)}: ${formatMs(performance.now() - start)}`);
      showState(api);
      setBusy(false);
    });
  }, [api, dataset]);

  // #region measure
  // Una operación a la vez: avisa que empezó, la ejecuta y muestra cuánto
  // tardó hasta verse en pantalla.
  const measure = async (label: string, action: (grid: GridApi<Order>) => void): Promise<void> => {
    if (!api || busy) return;
    setBusy(true);
    setLast(`${label}…`);
    const elapsed = await timeUntilPainted(() => action(api));
    if (!active.current) return;
    setLast(`${label}: ${formatMs(elapsed)}`);
    showState(api);
    setBusy(false);
  };
  // #endregion measure

  // #region operations
  const changeSize = (next: number): void => {
    setBusy(true);
    setLast(`Mostrar ${formatRows(next)}…`);
    changedAt.current = performance.now();
    setSize(next);
  };
  // Las operaciones del área visible reciben el `sourceIndex` de la fila: con
  // un orden activo, `api.view` convierte la posición en ese índice.
  const goToEnd = (): Promise<void> =>
    measure('Ir al final', (grid) => grid.viewport.ensureRowVisible(grid.view.getSourceIndex(grid.view.getRowCount() - 1)));
  const goToRandom = (): Promise<void> => {
    const viewIndex = Math.floor(Math.random() * size);
    return measure(`Ir a la fila ${formatCount(viewIndex + 1)}`, (grid) => grid.viewport.setFirstVisibleRow(grid.view.getSourceIndex(viewIndex)));
  };
  const toggleSort = (): Promise<void> =>
    sorted
      ? measure('Quitar el orden', (grid) => grid.sorting.clear())
      : measure(`Ordenar ${formatRows(size)} por importe`, (grid) => grid.sorting.set([{ columnIndex: AMOUNT_COLUMN, direction: 'desc' }]));
  const toggleSelection = (): Promise<void> =>
    selected
      ? measure('Quitar la selección', (grid) => grid.selection.clear())
      : measure(`Seleccionar ${formatRows(size)}`, (grid) => grid.selection.selectAll());
  // #endregion operations

  // #region sweep
  // De la primera fila a la última en cinco segundos: en cada cuadro la grilla
  // muestra otra parte del dataset, sin pasar por las filas intermedias.
  const runSweep = async (): Promise<void> => {
    if (!api || busy) return;
    setBusy(true);
    setSweepResult('Recorriendo…');
    const lastViewIndex = api.view.getRowCount() - 1;
    sweep.current = runFrames(5000, (progress) => api.viewport.setFirstVisibleRow(api.view.getSourceIndex(Math.round(progress * lastViewIndex))));
    const stats = await sweep.current.done;
    sweep.current = null;
    if (!active.current || stats === null) return;
    setSweepResult(formatFrames(stats));
    showState(api);
    setBusy(false);
  };
  // #endregion sweep

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Hasta diez millones de filas</h2>
        <p>
          La grilla crea elementos sólo para las filas que se ven, así que desplazarse o saltar a cualquier fila cuesta lo
          mismo con cien mil filas que con diez millones. Ordenar es distinto: lee todas las filas. Elegí una cantidad, usá
          los botones y mirá los tiempos, medidos en tu navegador.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <label>
          Filas:
          <select value={size} disabled={busy} onChange={(event) => changeSize(Number(event.target.value))}>
            {SIZES.map((value) => (
              <option key={value} value={value}>
                {formatCount(value)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={busy} onClick={goToEnd}>
          Ir al final
        </button>
        <button type="button" disabled={busy} onClick={goToRandom}>
          Ir a una fila al azar
        </button>
        <button type="button" disabled={busy} onClick={toggleSort}>
          {sorted ? 'Quitar el orden' : 'Ordenar por importe'}
        </button>
        <button type="button" disabled={busy} onClick={toggleSelection}>
          {selected ? 'Quitar la selección' : 'Seleccionar todo'}
        </button>
        <button type="button" disabled={busy} onClick={runSweep}>
          Recorrer todo en 5 segundos
        </button>
      </div>
      <dl className="performance-panel">
        <div>
          <dt>Filas del dataset</dt>
          <dd>{state ? formatCount(state.rows) : '—'}</dd>
        </div>
        <div>
          <dt>Filas en la página</dt>
          <dd>{state ? state.mounted : '—'}</dd>
        </div>
        <div>
          <dt>Primera fila visible</dt>
          <dd>{state && state.first !== null ? formatCount(state.first + 1) : '—'}</dd>
        </div>
        <div>
          <dt>Última operación, hasta verse en pantalla</dt>
          <dd aria-live="polite">{last}</dd>
        </div>
        <div>
          <dt>Recorrido de punta a punta</dt>
          <dd>{sweepResult}</dd>
        </div>
      </dl>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area" ref={gridArea}>
          {/* #region grid */}
          {/* Los rótulos siguen a la grilla: el usuario también ordena con un
              clic en un encabezado y selecciona con el puntero o el teclado. */}
          <KDataGrid
            dataset={dataset}
            columns={orderColumns}
            defaultColumn={orderDefaults}
            apiRef={setApi}
            onFirstVisibleRowChange={(event) => {
              if (sweep.current === null) showState(event.api);
            }}
            onSortChange={(event) => setSorted(event.current.length > 0)}
            onSelectionChange={(event) => setSelected(event.api.selection.getCount() > 0)}
          />
          {/* #endregion grid */}
        </div>
      </div>
    </div>
  );
}
