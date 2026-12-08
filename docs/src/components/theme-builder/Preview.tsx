import { useMemo } from 'react';
import { KDataGrid, createSelectionCheckboxColumn, type AnyColumnDefinition } from 'kdatagrid-react';
import { products, type Product } from '../../examples/styles/products';
import { productColumns } from '../../examples/styles/columns';
import { generate, simulation } from './css';
import { slug, type Project } from './model';

export const scenarios = ['Productos', 'Datos densos', 'Textos largos', 'Interacción', 'Sin filas'];
const rows = Array.from({ length: 96 }, (_, i) => ({ ...products[i % products.length], code: 'P-' + (101 + i) }));
const empty: Product[] = [];
const parts: [string, string][] = [
  ['.kdg-selection-checkbox', 'native'],
  ['.kdg-resize-handle', 'mark'],
  ['.kdg-sort-glyph', 'sort'],
  ['.kdg-header-cell, .kdg-header-spacer', 'header'],
  ['.kdg-vscrollbar-track', 'track'],
  ['.kdg-cell-current', 'current'],
  ['.kdg-row-selected', 'selected'],
  ['.kdg-cell', 'y'],
  ['.kdg-root', 'radius'],
];

interface Props {
  project: Project;
  base: Project;
  scheme: string;
  scenario: number;
  states: string[];
  inspect?: (key: string) => void;
  mini?: string;
}
export function Preview({ project, base, scheme, scenario, states, inspect, mini }: Props) {
  const name = mini || slug(project.name);
  const columns = useMemo(() => {
    const data = productColumns();
    const result: AnyColumnDefinition<Product>[] = [createSelectionCheckboxColumn<Product>({ width: 44 })];
    if (mini)
      return [
        { ...data[1], width: 180 },
        { ...data[3], width: 65 },
      ];
    data[0].width = 112;
    if (scenario === 1) for (const c of data) c.width = Math.round(c.width! * 0.82);
    result.push(...data);
    const description: AnyColumnDefinition<Product> = {
      header: 'Descripción',
      width: scenario === 2 ? 185 : 320,
      valueAccessor: (r) => r.description,
    };
    if (scenario === 2) result.splice(2, 0, description);
    result.push({ header: 'Categoría', width: 135, valueAccessor: (r) => r.category });
    if (scenario !== 2) result.push(description);
    return result;
  }, [scenario, mini]);
  return (
    <div
      className={mini ? 'tb-mini' : 'tb-demo'}
      style={{ colorScheme: scheme }}
      onPointerDownCapture={(e) => {
        if (inspect) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onMouseDownCapture={(e) => {
        if (inspect) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onClickCapture={(e) => {
        if (!inspect) return;
        e.preventDefault();
        e.stopPropagation();
        const target = e.target as Element;
        inspect(parts.find(([selector]) => target.closest(selector))?.[1] ?? 'bg');
      }}
    >
      <style>{generate(project, base, name) + (mini ? '' : simulation(project, states))}</style>
      <KDataGrid
        key={scenario}
        dataset={scenario === 4 ? empty : rows}
        columns={columns}
        multiSelect
        className={name}
        style={{ colorScheme: scheme }}
        onReady={({ api: grid }) => {
          if (scenario === 4) return;
          if (!mini) grid.sorting.set([{ columnIndex: 1, direction: 'asc' }]);
          grid.selection.replace([grid.view.getSourceIndex(1)]);
          if (!mini)
            grid.navigation.setCurrentCell(
              { sourceIndex: grid.view.getSourceIndex(0), columnIndex: 2 },
              { ensureVisible: false },
            );
        }}
      />
    </div>
  );
}
