import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { GridApi } from 'kdatagrid-react';
import { SCHEMAS, SIZES, columnsFor, rowsFor, sizeLabel } from './datasets';
import type { SchemaId } from './datasets';

/**
 * Un catálogo de 100.000 productos con <KDataGrid>. Los controles muestran
 * tres cambios distintos: otra cantidad de filas (otro arreglo en `dataset`),
 * otra visibilidad de columnas (la API, con `apiRef`) y otro esquema (otra
 * `key`, que monta otra grilla).
 */
export function CatalogReact(): JSX.Element {
  const [api, setApi] = useState<GridApi<any> | null>(null);
  const [size, setSize] = useState<number>(SIZES[0]);
  const [schema, setSchema] = useState<SchemaId>('products');
  const [visible, setVisible] = useState<boolean[]>(() => columnsFor('products').map(() => true));
  const [elapsed, setElapsed] = useState<number | null>(null);
  const changeStart = useRef(performance.now());

  // #region data
  // Otro arreglo en `dataset` reemplaza los datos y conserva ancho, orden y
  // visibilidad. El arreglo se recalcula sólo cuando cambia lo que lo define.
  const rows = useMemo(() => rowsFor(schema, size), [schema, size]);
  const columns = columnsFor(schema);
  // #endregion data

  // Tiempo hasta que el cambio se ve en pantalla: dos cuadros después del render.
  useEffect(() => {
    const start = changeStart.current;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setElapsed(performance.now() - start)));
    return () => cancelAnimationFrame(frame);
  }, [rows]);

  const change = (apply: () => void): void => {
    changeStart.current = performance.now();
    apply();
  };

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Catálogo de 100.000 productos</h2>
        <p>
          Desplazá con la rueda, la barra o el teclado. Hacé clic en un encabezado para ordenar, arrastrá su borde para
          cambiar el ancho (doble clic lo ajusta al contenido) y arrastrá el encabezado para reordenar. Los controles
          cambian la cantidad de filas, las columnas visibles y el tipo de registro.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <label>
          Filas:
          <select value={size} onChange={(event) => change(() => setSize(Number(event.target.value)))}>
            {SIZES.map((value) => (
              <option key={value} value={value}>
                {sizeLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Registro:
          <select
            value={schema}
            onChange={(event) =>
              change(() => {
                const next = event.target.value as SchemaId;
                setSchema(next);
                setVisible(columnsFor(next).map(() => true));
              })
            }
          >
            {SCHEMAS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="kdg-demos-control-group">
          <span className="kdg-demos-control-label">Columnas:</span>
          {columns.map((column, columnIndex) => (
            <label key={column.header}>
              <input
                type="checkbox"
                checked={visible[columnIndex]}
                onChange={(event) => api?.columns.setVisible(columnIndex, event.target.checked)}
              />
              {column.header}
            </label>
          ))}
        </div>
        {elapsed !== null && <span className="kdg-demos-status">Último cambio: {elapsed.toFixed(1)} ms</span>}
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          {/* #region grid */}
          <KDataGrid
            key={schema}
            dataset={rows}
            columns={columns}
            apiRef={setApi}
            onColumnVisibilityChange={(event) =>
              setVisible((previous) => previous.map((value, index) => (index === event.columnIndex ? event.current : value)))
            }
          />
          {/* #endregion grid */}
        </div>
      </div>
    </div>
  );
}
