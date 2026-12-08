import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { GridApi } from 'kdatagrid-react';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { THEMES, THRESHOLDS, createRules, rootClassName } from './rules';
import type { StylingSettings, ThemeId } from './rules';
import './styling.css';

export function StylingReact(): JSX.Element {
  const apiRef = useRef<GridApi<ProductRecord>>(null);
  const [threshold, setThreshold] = useState(30);
  const [theme, setTheme] = useState<ThemeId>('pagina');
  const products = useMemo(() => generateProductDataset(150), []);

  // #region rules
  // Las reglas leen este valor cada vez que la grilla las evalúa.
  const settings = useRef<StylingSettings>({ threshold });
  settings.current.threshold = threshold;
  const rules = useMemo(() => createRules(settings.current), []);

  // Las filas que ya están en pantalla conservan su estilo hasta que se pide
  // volver a evaluar las reglas. El tema no lo necesita: es sólo CSS.
  useEffect(() => {
    apiRef.current?.styles.refresh();
  }, [threshold]);
  // #endregion rules

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Tema, clases y reglas condicionales</h2>
        <p>
          Las filas con poco stock tienen otro fondo y su precio va en rojo; las que no tienen stock llevan una marca a
          la izquierda y la cantidad tachada. Pasá el puntero y seleccioná una de esas filas: el fondo cambia y el rojo
          del precio se conserva. El umbral y el tema cambian sin montar otra grilla.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <label>
          Poco stock: menos de
          <select value={threshold} onChange={(event) => setThreshold(Number(event.target.value))}>
            {THRESHOLDS.map((value) => (
              <option key={value} value={value}>
                {value} unidades
              </option>
            ))}
          </select>
        </label>
        <label>
          Tema:
          <select value={theme} onChange={(event) => setTheme(event.target.value as ThemeId)}>
            {THEMES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          {/* #region grid */}
          <KDataGrid
            dataset={products}
            columns={rules.columns}
            apiRef={apiRef}
            className={rootClassName(theme)}
            rowClassName={rules.rowClassName}
            rowStyle={rules.rowStyle}
          />
          {/* #endregion grid */}
        </div>
      </div>
    </div>
  );
}
