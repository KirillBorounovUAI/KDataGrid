import { useMemo } from 'react';
import type { JSX } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import type { ColumnDefinition } from 'kdatagrid-react';
import { buildSpecialRows } from './specialText';
import type { SpecialRow } from './specialText';

// El mismo texto en dos columnas: una lo parte en líneas y la otra lo deja en una sola.
const columns: ColumnDefinition<SpecialRow>[] = [
  { header: 'Caso', width: 220, minWidth: 160, valueAccessor: (row) => row.label },
  { header: 'Texto partido en líneas', width: 380, minWidth: 220, wrapMode: 'word', valueAccessor: (row) => row.content },
  { header: 'Texto en una línea', width: 380, minWidth: 220, wrapMode: 'none', valueAccessor: (row) => row.content },
];

export function SpecialTextReact(): JSX.Element {
  const rows = useMemo(() => buildSpecialRows(), []);

  return (
    <div className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>Texto especial, HTML literal y escritura de derecha a izquierda</h2>
        <p>
          {rows.length} filas con HTML, saltos de línea, símbolos, cadenas largas sin espacios y texto en árabe y hebreo. La
          grilla muestra cada valor como texto: las etiquetas aparecen literales y nunca se ejecutan. Cambiá el ancho de
          las columnas para ver cómo se parte cada caso.
        </p>
      </div>
      <div className="kdg-demos-page-body">
        <div className="kdg-demos-grid-area">
          <KDataGrid dataset={rows} columns={columns} />
        </div>
      </div>
    </div>
  );
}
