import { useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import { products } from './products';
import { productColumnsWithDescription } from './columns';
import './density.css';

const columns = productColumnsWithDescription();

export function DensityReact(): JSX.Element {
  const [density, setDensity] = useState('densidad-comoda');
  const [width, setWidth] = useState(900);
  const [signal, setSignal] = useState('');

  return (
    <div>
      <div className="density-controls">
        <label>
          Densidad
          <select data-control="density" value={density} onChange={(event) => setDensity(event.target.value)}>
            <option value="densidad-comoda">Cómoda</option>
            <option value="densidad-compacta">Compacta</option>
          </select>
        </label>
        <label>
          Ancho del contenedor
          <input data-control="width" type="range" min={360} max={900} step={20} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
          <span>{width} px</span>
        </label>
        <label>
          Resaltado al cambiar un ancho
          <select data-control="signal" value={signal} onChange={(event) => setSignal(event.target.value)}>
            <option value="">Predeterminado</option>
            <option value="senal-propia">Color propio</option>
            <option value="senal-oculta">Oculto</option>
          </select>
        </label>
      </div>
      {/* #region grid */}
      {/* El contenedor recibe las clases de densidad y de resaltado, y el ancho; la grilla, su propia clase. */}
      <div className={`density-frame ${density} ${signal}`} style={{ width }}>
        <KDataGrid dataset={products} columns={columns} className="tabla-densidad" />
      </div>
      {/* #endregion grid */}
    </div>
  );
}
