import { useMemo, useState } from 'react';
import { KDataGrid } from 'kdatagrid-react';
import { catalog } from '../selection/catalog';
import { actionColumns, describe } from './catalogActions';
import './actions.css';

export function ActionsReact() {
  const [detail, setDetail] = useState('Elegí «Ver detalle» para consultar una ficha.');
  const columns = useMemo(() => actionColumns(product => setDetail(describe(product))), []);
  return (
    <>
      <p aria-live="polite">{detail}</p>
      <div className="catalog-actions">
        <KDataGrid dataset={catalog} columns={columns} />
      </div>
    </>
  );
}
