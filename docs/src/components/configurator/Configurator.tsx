// Comportamiento y pruebas en ../../../../engineering/specs/16-documentation.md y ../../../../engineering/checks/manual.md.

import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { KDataGrid } from 'kdatagrid-react';
import { products } from '../../examples/styles/products';
import type { Product } from '../../examples/styles/products';
import {
  COLUMN_LABEL,
  SCHEME_FILE,
  THEMES,
  buildColumns,
  columnIndexOf,
  definedKeys,
  generateCode,
  initialConfig,
  isOnScale,
  mainFileName,
  orderAsIndices,
  sortAsModel,
  themeOf,
  widthRange,
} from './config';
import type { ColumnKey, Config, Integration, ThemeId, WidthLimits, WidthScale } from './config';
import './configurator.css';

const PREFERENCE_KEY = 'kdg-docs:integracion';

void import('../../examples/themes/tema-basico.css');
void import('../../examples/themes/tema-material.css');
void import('../../examples/themes/tema-moderno.css');
void import('../../examples/themes/tema-compacto.css');
void import('../../examples/themes/tema-arena.css');
void import('../../examples/themes/tema-contraste.css');

interface ConfiguratorProps {
  dataSource: string;
  themeCss: Record<string, string>;
  schemeCss: string;
}

function savedIntegration(): Integration {
  try {
    return localStorage.getItem(PREFERENCE_KEY) === 'react' ? 'react' : 'vanilla';
  } catch {
    return 'vanilla';
  }
}

function applyOperations(api: GridApi<Product>, config: Config): void {
  const order = orderAsIndices(config);
  const sort = sortAsModel(config);
  if (!order && sort.length === 0) return;
  api.batch(() => {
    if (order) api.columns.setOrder(order);
    if (sort.length > 0) api.sorting.set(sort);
  });
}

interface WidthControlProps {
  label: string;
  width: number;
  limits: WidthLimits | undefined;
  onWidth: (width: number) => void;
}

interface HeldScale extends WidthScale {
  pointerId: number;
  pointerType: string;
}

// Capturar la escala antes del primer cambio nativo, incluso al presionar directamente la pista.
function WidthControl({ label, width, limits, onWidth }: WidthControlProps): JSX.Element {
  const [held, setHeld] = useState<HeldScale | null>(null);
  const resting = widthRange(width, limits);
  const scale = held && isOnScale(held, width) ? held : resting;

  useEffect(() => {
    if (!held) return undefined;
    const end = (event: PointerEvent): void => {
      if (event.pointerId !== held.pointerId) return;
      if (event.type === 'pointermove' && event.buttons !== 0) return;
      setHeld(null);
    };
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
    window.addEventListener('pointermove', end, true);
    return () => {
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
      window.removeEventListener('pointermove', end, true);
    };
  }, [held]);

  return (
    <label className="kdg-configurator-width">
      <span className="sr-only">Ancho de {label}</span>
      <input
        type="range"
        min={scale.min}
        max={scale.max}
        step={scale.step}
        value={width}
        onPointerDown={(event) => {
          const { pointerId, pointerType } = event;
          setHeld((current) => (current && current.pointerType !== pointerType ? current : { ...resting, pointerId, pointerType }));
        }}
        onChange={(event) => onWidth(Number(event.target.value))}
      />
      <span>{width} px</span>
    </label>
  );
}

export default function Configurator({ dataSource, themeCss, schemeCss }: ConfiguratorProps): JSX.Element {
  const [config, setConfig] = useState<Config>(() => initialConfig(savedIntegration()));
  const [resets, setResets] = useState(0);
  const [selected, setSelected] = useState(0);
  const [limits, setLimits] = useState<Partial<Record<ColumnKey, WidthLimits>>>({});
  const [lifecycle, setLifecycle] = useState({ created: 0, destroyed: 0 });
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState('');
  const apiRef = useRef<GridApi<Product> | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const structuralKey = [config.integration, config.multiSelect, config.checkboxColumn, config.integration === 'vanilla' ? config.theme : '', resets].join('|');

  const handlers = (keys: ColumnKey[]) => ({
    width: (columnIndex: number, width: number) => setConfig((value) => ({ ...value, width: { ...value.width, [keys[columnIndex]]: width } })),
    visibility: (columnIndex: number, visible: boolean) => setConfig((value) => ({ ...value, visible: { ...value.visible, [keys[columnIndex]]: visible } })),
    order: (order: readonly number[]) => setConfig((value) => ({ ...value, order: order.map((columnIndex) => keys[columnIndex]) })),
    sort: (model: readonly { columnIndex: number; direction: 'asc' | 'desc' }[]) =>
      setConfig((value) => ({ ...value, sort: model.map((item) => ({ key: keys[item.columnIndex], direction: item.direction })) })),
  });
  const created = (api: GridApi<Product>, keys: ColumnKey[]): void => {
    setSelected(0);
    setLimits(
      Object.fromEntries(
        keys.map((key, columnIndex) => {
          const { minWidth, maxWidth } = api.columns.get(columnIndex);
          return [key, { minWidth, maxWidth }];
        }),
      ),
    );
    setLifecycle((value) => ({ ...value, created: value.created + 1 }));
  };
  const destroyed = (): void => setLifecycle((value) => ({ ...value, destroyed: value.destroyed + 1 }));

  useEffect(() => {
    const current = configRef.current;
    if (current.integration !== 'vanilla' || !hostRef.current) return undefined;
    const api = createGrid<Product>(hostRef.current, {
      dataset: products,
      columns: buildColumns(current),
      className: themeOf(current.theme).className,
      multiSelect: current.multiSelect,
    });
    applyOperations(api, current);
    const on = handlers(definedKeys(current));
    api.on('columnWidthChange', (event) => on.width(event.columnIndex, event.current));
    api.on('columnVisibilityChange', (event) => on.visibility(event.columnIndex, event.current));
    api.on('columnOrderChange', (event) => on.order(event.current));
    api.on('sortChange', (event) => on.sort(event.current));
    api.on('selectionChange', (event) => setSelected(event.current.count));
    api.on('destroy', destroyed);
    apiRef.current = api;
    created(api, definedKeys(current));
    return () => {
      api.destroy();
      if (apiRef.current === api) apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structuralKey]);

  const withApi = (action: (api: GridApi<Product>) => void): void => {
    if (apiRef.current) action(apiRef.current);
  };
  const index = (key: ColumnKey): number => columnIndexOf(config, key);

  const restart = (next: Config, what: string): void => {
    setConfig(next);
    setNotice(`${what} La grilla se creó de nuevo: se reiniciaron la selección, la celda actual y la posición.`);
  };
  const changeTheme = (theme: ThemeId): void => {
    if (config.integration === 'vanilla') restart({ ...config, theme }, 'Tema cambiado.');
    else {
      setConfig({ ...config, theme });
      setNotice('Tema cambiado sin crear otra grilla.');
    }
  };
  const changeIntegration = (integration: Integration): void => {
    try {
      localStorage.setItem(PREFERENCE_KEY, integration);
    } catch {
    }
    restart({ ...config, integration }, `Ahora la grilla y el código son de ${integration === 'vanilla' ? 'Vanilla' : 'React'}.`);
  };
  const toggleCheckboxColumn = (checkboxColumn: boolean): void => {
    const order = checkboxColumn ? (['check', ...config.order] as ColumnKey[]) : config.order.filter((key) => key !== 'check');
    restart({ ...config, checkboxColumn, order, sort: config.sort }, checkboxColumn ? 'Columna de casillas agregada.' : 'Columna de casillas quitada.');
  };
  const move = (key: ColumnKey, delta: number): void => {
    const position = config.order.indexOf(key);
    const target = position + delta;
    if (target < 0 || target >= config.order.length) return;
    const order = config.order.slice();
    [order[position], order[target]] = [order[target], order[position]];
    withApi((api) => api.columns.setOrder(order.map((item) => index(item))));
  };
  const reset = (): void => {
    setConfig(initialConfig(config.integration));
    setResets((value) => value + 1);
    setNotice('Configuración restablecida. La grilla se creó de nuevo en su estado inicial.');
  };

  const theme = themeOf(config.theme);
  const files = [
    { name: mainFileName(config.integration), text: generateCode(config) },
    { name: 'products.ts', text: dataSource },
    ...(theme.cssFile
      ? [
          { name: theme.cssFile, text: themeCss[config.theme] ?? '' },
          { name: SCHEME_FILE, text: schemeCss },
        ]
      : []),
  ];
  const activeTab = Math.min(tab, files.length - 1);

  const copy = async (): Promise<void> => {
    const { name, text } = files[activeTab];
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`Se copió ${name}.`);
    } catch {
      setCopied('No se pudo copiar automáticamente: seleccioná el texto y copialo.');
    }
  };

  const sortableKeys = config.order.filter((key) => key !== 'check');
  const firstSort = config.sort[0];
  const keys = definedKeys(config);
  const on = handlers(keys);

  return (
    <div className="kdg-configurator not-content" data-created={lifecycle.created} data-destroyed={lifecycle.destroyed}>
      <div className="kdg-configurator-controls">
        <fieldset>
          <legend>Integración</legend>
          <div className="kdg-integration-switch" role="group" aria-label="Integración">
            {(['vanilla', 'react'] as const).map((integration) => (
              <button key={integration} type="button" aria-pressed={config.integration === integration} onClick={() => changeIntegration(integration)}>
                {integration === 'vanilla' ? 'Vanilla' : 'React'}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Tema</legend>
          <label>
            Tema de la grilla
            <select value={config.theme} onChange={(event) => changeTheme(event.target.value as ThemeId)}>
              {THEMES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <a href={`/constructor/?tema=${config.theme}`}>Personalizar este tema</a>
          <p className="kdg-configurator-hint">
            {config.integration === 'vanilla'
              ? 'Con Vanilla, el tema se lee al crear la grilla: cambiarlo la crea de nuevo y se pierden la selección, la celda actual y la posición.'
              : 'Con React, el tema cambia sin crear otra grilla.'}
          </p>
          <p className="kdg-configurator-hint">
            La grilla usa colores claros u oscuros según el tema del manual, que se elige arriba a la derecha. En tu aplicación sigue la
            propiedad <code>color-scheme</code> de la página. Con un tema, el código de abajo la declara con <code>{SCHEME_FILE}</code>,
            que sigue al sistema operativo. Para un selector de tema propio, seguí <a href="/estilos/tema-claro-y-oscuro/">Tema claro y tema oscuro</a>.
          </p>
        </fieldset>

        <fieldset>
          <legend>Columnas</legend>
          <ol className="kdg-configurator-columns">
            {config.order.map((key, position) => (
              <li key={key} data-column={key}>
                <label className="kdg-configurator-column-name">
                  <input type="checkbox" checked={config.visible[key]} onChange={(event) => withApi((api) => api.columns.setVisible(index(key), event.target.checked))} />
                  {COLUMN_LABEL[key]}
                </label>
                <WidthControl
                  label={COLUMN_LABEL[key]}
                  width={config.width[key]}
                  limits={limits[key]}
                  onWidth={(width) => withApi((api) => api.columns.setWidth(index(key), width))}
                />
                <span className="kdg-configurator-move">
                  <button type="button" disabled={position === 0} onClick={() => move(key, -1)} aria-label={`Mover ${COLUMN_LABEL[key]} antes`}>
                    Antes
                  </button>
                  <button type="button" disabled={position === config.order.length - 1} onClick={() => move(key, 1)} aria-label={`Mover ${COLUMN_LABEL[key]} después`}>
                    Después
                  </button>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => withApi((api) => api.batch(() => keys.forEach((_, columnIndex) => api.columns.setVisible(columnIndex, true))))}>
            Mostrar todas
          </button>
          <p className="kdg-configurator-hint">Las columnas están en el orden en que se ven. También podés arrastrar un encabezado o su borde en la grilla.</p>
        </fieldset>

        <fieldset>
          <legend>Orden de las filas</legend>
          <label>
            Ordenar por
            <select
              value={firstSort?.key ?? ''}
              onChange={(event) =>
                withApi((api) => {
                  if (event.target.value === '') api.sorting.clear();
                  else api.sorting.set([{ columnIndex: index(event.target.value as ColumnKey), direction: firstSort?.direction ?? 'asc' }]);
                })
              }
            >
              <option value="">Sin orden</option>
              {sortableKeys.map((key) => (
                <option key={key} value={key}>
                  {COLUMN_LABEL[key]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Dirección
            <select
              value={firstSort?.direction ?? 'asc'}
              disabled={!firstSort}
              onChange={(event) => firstSort && withApi((api) => api.sorting.set([{ columnIndex: index(firstSort.key), direction: event.target.value as 'asc' | 'desc' }]))}
            >
              <option value="asc">De menor a mayor</option>
              <option value="desc">De mayor a menor</option>
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>Selección</legend>
          <label>
            <input type="checkbox" checked={config.multiSelect} onChange={(event) => restart({ ...config, multiSelect: event.target.checked }, 'Selección cambiada.')} />
            Selección múltiple
          </label>
          <label>
            <input type="checkbox" checked={config.checkboxColumn} onChange={(event) => toggleCheckboxColumn(event.target.checked)} />
            Columna de casillas
          </label>
          <p className="kdg-configurator-hint">
            Estas dos opciones se leen al crear la grilla: cambiarlas la crea de nuevo y se pierden la selección, la celda actual y la posición. Se
            conservan el tema, las columnas y el orden.
          </p>
        </fieldset>

        <button type="button" className="kdg-configurator-reset" onClick={reset}>
          Restablecer
        </button>
      </div>

      <div className="kdg-configurator-result">
        <p className="kdg-configurator-status" role="status">
          {selected === 0 ? 'Sin filas seleccionadas.' : `${selected} fila(s) seleccionada(s).`} {notice}
        </p>
        <div className="kdg-configurator-grid">
          {config.integration === 'vanilla' ? (
            <div ref={hostRef} className="kdg-configurator-host" />
          ) : (
            <KDataGrid
              key={structuralKey}
              dataset={products}
              columns={buildColumns(config)}
              className={theme.className}
              multiSelect={config.multiSelect}
              apiRef={apiRef}
              onReady={(event) => {
                applyOperations(event.api, configRef.current);
                created(event.api, definedKeys(configRef.current));
              }}
              onDestroy={destroyed}
              onColumnWidthChange={(event) => on.width(event.columnIndex, event.current)}
              onColumnVisibilityChange={(event) => on.visibility(event.columnIndex, event.current)}
              onColumnOrderChange={(event) => on.order(event.current)}
              onSortChange={(event) => on.sort(event.current)}
              onSelectionChange={(event) => setSelected(event.current.count)}
            />
          )}
        </div>

        <section className="kdg-configurator-code" aria-label="Código de esta configuración">
          <div className="kdg-configurator-code-header">
            <div className="kdg-code-tabs" role="tablist" aria-label="Archivos">
              {files.map((file, position) => (
                <button
                  key={file.name}
                  type="button"
                  role="tab"
                  id={`kdg-configurator-tab-${position}`}
                  aria-controls="kdg-configurator-panel"
                  aria-selected={position === activeTab}
                  onClick={() => {
                    setTab(position);
                    setCopied('');
                  }}
                >
                  {file.name}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void copy()}>
              Copiar
            </button>
          </div>
          <pre id="kdg-configurator-panel" role="tabpanel" aria-labelledby={`kdg-configurator-tab-${activeTab}`} tabIndex={0}>
            <code>{files[activeTab].text}</code>
          </pre>
          <p className="kdg-configurator-hint" role="status">
            {copied}
          </p>
        </section>
      </div>
    </div>
  );
}
