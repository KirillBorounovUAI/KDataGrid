import { useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
import { KDataGrid, reactRenderer } from 'kdatagrid-react';
import type { ColumnDefinition } from 'kdatagrid-react';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { avatarUrl, deterministicHash } from '../renderers/avatars';
import './dynamic.css';

const ROW_COUNT = 100_000;

type DynamicMode = 'static' | 'autoGrow' | 'shrink' | 'cssPulse' | 'asyncSimulated' | 'asyncLoad' | 'variableImageSize' | 'conditionalBoldWrap';

const MODE_LABELS: Record<DynamicMode, string> = {
  static: 'Sin cambios',
  autoGrow: 'Crece por pasos cada 1,5 s',
  shrink: 'Empieza alto y se achica',
  cssPulse: 'Animación CSS de altura',
  asyncSimulated: 'Contenido que llega después',
  asyncLoad: 'Imagen que carga por red',
  variableImageSize: 'Imágenes de distinto tamaño',
  conditionalBoldWrap: 'Negrita según la valoración',
};

function StaticBox(): JSX.Element {
  return <div style={{ fontSize: 12, color: 'light-dark(#475467, #a0a8b4)' }}>contenido estático</div>;
}

/** Cambia de altura con estado de React, cada 1,5 s. */
function AutoGrowBox(): JSX.Element {
  const [height, setHeight] = useState(20);
  useEffect(() => {
    const id = window.setInterval(() => {
      setHeight((h) => (h >= 110 ? 20 : h + 30));
    }, 1500);
    return () => window.clearInterval(id);
  }, []);
  return <div style={{ height, width: '100%', background: '#eef4ff', borderRadius: 4, transition: 'height 0.25s ease-out' }} />;
}

/** Empieza alto y se achica una sola vez: las filas de abajo vuelven a entrar en el área visible. */
function ShrinkBox(): JSX.Element {
  const [height, setHeight] = useState(120);
  useEffect(() => {
    const id = window.setTimeout(() => setHeight(20), 1200);
    return () => window.clearTimeout(id);
  }, []);
  return <div style={{ height, width: '100%', background: '#f4ebff', borderRadius: 4, transition: 'height 0.25s ease-out' }} />;
}

/** Cambia de altura sólo con CSS (dynamic.css): React no interviene en el cambio. */
function CssPulseBox(): JSX.Element {
  return <div style={{ width: '100%', borderRadius: 4, background: '#fef0e6', animation: 'kdg-demo-pulse 3s ease-in-out infinite' }} />;
}

/** Un bloque que reemplaza a su marcador de carga después de una espera al azar. */
function SimulatedAsyncBox(): JSX.Element {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setLoaded(true), 400 + Math.random() * 1600);
    return () => window.clearTimeout(id);
  }, []);
  return loaded ? (
    <div style={{ height: 90, background: '#ecfdf3', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#067647' }}>
      contenido cargado
    </div>
  ) : (
    <div style={{ height: 18, background: '#f2f4f7', borderRadius: 4, fontSize: 11, color: '#98a2b3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      cargando…
    </div>
  );
}

/** Una imagen que llega por red: la fila crece recién cuando termina de cargar. */
function AsyncLoadBox({ seed }: { seed: string }): JSX.Element {
  const [loaded, setLoaded] = useState(false);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 18 }}>
      {!loaded && <span style={{ fontSize: 11, color: '#98a2b3' }}>cargando imagen…</span>}
      <img
        src={avatarUrl(seed, 90)}
        alt=""
        onLoad={() => setLoaded(true)}
        style={{ display: loaded ? 'block' : 'none', width: 90, height: 90, borderRadius: 6, objectFit: 'cover' }}
      />
    </div>
  );
}

/** Una imagen de entre 24 y 113 px según la fila: cada fila queda con otra altura. */
function VariableSizeAvatarBox({ seed }: { seed: string }): JSX.Element {
  const size = 24 + (deterministicHash(seed) % 90);
  return <img src={avatarUrl(seed, size)} alt="" width={size} height={size} style={{ borderRadius: 6, display: 'block' }} />;
}

function DynamicCell({ mode, seed }: { mode: DynamicMode; seed: string }): JSX.Element {
  switch (mode) {
    case 'autoGrow':
      return <AutoGrowBox />;
    case 'shrink':
      return <ShrinkBox />;
    case 'cssPulse':
      return <CssPulseBox />;
    case 'asyncSimulated':
      return <SimulatedAsyncBox />;
    case 'asyncLoad':
      return <AsyncLoadBox seed={seed} />;
    case 'variableImageSize':
      return <VariableSizeAvatarBox seed={seed} />;
    case 'static':
    default:
      return <StaticBox />;
  }
}

const currencyFormatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

export function DynamicContentReact(): JSX.Element {
  const [mode, setMode] = useState<DynamicMode>('static');
  const rows = useMemo(() => generateProductDataset(ROW_COUNT), []);

  // Cada modo usa otras columnas (otro contenido, otro encabezado, otro
  // estilo de celda), y las columnas se fijan al montar la grilla: elegir un
  // modo monta otra, con `key={mode}`.
  const columns = useMemo<ColumnDefinition<ProductRecord>[]>(() => {
    const dynamicRenderer = reactRenderer<ProductRecord>((displayValue) => <DynamicCell mode={mode} seed={String(displayValue)} />);
    return [
      { header: 'ID', width: 70, minWidth: 56, wrapMode: 'none', valueAccessor: (row) => row.id, displayFormatter: (value) => String(value) },
      { header: 'Nombre', width: 220, minWidth: 140, wrapMode: 'word', valueAccessor: (row) => row.name },
      { header: 'Precio', width: 110, minWidth: 80, wrapMode: 'none', valueAccessor: (row) => row.price, displayFormatter: (value) => currencyFormatter.format(value as number) },
      { header: `Contenido: ${MODE_LABELS[mode]}`, width: 260, minWidth: 200, wrapMode: 'none', valueAccessor: (row) => row.sku, renderer: dynamicRenderer },
      {
        header: 'Descripción',
        width: 340,
        minWidth: 200,
        wrapMode: 'word',
        valueAccessor: (row) => row.description,
        // El texto en negrita ocupa más ancho, así que el mismo texto puede
        // partirse en más líneas y hacer más alta la fila.
        cellStyle: mode === 'conditionalBoldWrap' ? (row) => (row.rating >= 4 ? { fontWeight: 'bold' } : undefined) : undefined,
      },
    ];
  }, [mode]);

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Contenido que cambia de altura</h2>
        <p>
          100.000 filas con una columna cuyo contenido cambia de altura después de aparecer. Elegí un modo y desplazá: la
          grilla acomoda las filas a la altura que van tomando sin cambiar la primera fila del área visible. Con Ctrl+Fin
          vas al final de la lista mientras las filas siguen cambiando. El último modo no toca esa columna: pone en
          negrita la Descripción de los productos mejor valorados, y esas filas crecen porque el texto se parte en más
          líneas.
        </p>
      </div>
      <div className="kdg-demos-controls">
        <strong>Contenido:</strong>
        {(Object.keys(MODE_LABELS) as DynamicMode[]).map((m) => (
          <label key={m}>
            <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />
            {MODE_LABELS[m]}
          </label>
        ))}
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          <KDataGrid key={mode} dataset={rows} columns={columns} />
        </div>
      </div>
    </div>
  );
}
