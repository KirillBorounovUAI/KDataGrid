import { createGrid } from 'kdatagrid-core';
import type { ColumnDefinition, GridApi, Renderer } from 'kdatagrid-core';
import './retained-rows.css';

interface Line {
  id: number;
}

const lines: Line[] = Array.from({ length: 40 }, (_, id) => ({ id }));

/**
 * Una fila puede seguir en la página sin estar a la vista: si una fila de
 * arriba crece, empuja a las de abajo fuera del área visible, pero la grilla
 * las conserva para no destruir su contenido.
 */
export function mountRetainedRows(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const toolbar = document.createElement('div');
    toolbar.className = 'retained-toolbar';
    const gridHost = document.createElement('div');
    gridHost.className = 'retained-grid';
    const report = document.createElement('pre');
    report.className = 'retained-report';
    report.setAttribute('aria-live', 'polite');
    container.append(toolbar, gridHost, report);

    // #region renderer
    // Bloques de 24 px; la fila 1 puede crecer a 180 px sin que su celda se vuelva a crear.
    const blocks = new Map<number, HTMLElement>();
    let tall = false;
    const blockRenderer: Renderer<Line> = {
      lifetime: 'logicalCell',
      render(host, _value, context) {
        const block = document.createElement('div');
        block.className = 'retained-block';
        block.style.height = context.sourceIndex === 1 && tall ? '180px' : '24px';
        block.textContent = context.sourceIndex === 1 ? 'Esta fila puede crecer' : '';
        host.append(block);
        blocks.set(context.sourceIndex, block);
        return () => {
          blocks.delete(context.sourceIndex);
          block.remove();
        };
      },
    };
    // #endregion renderer

    const columns: ColumnDefinition<Line>[] = [
      { header: 'Fila', width: 70, wrapMode: 'none', valueAccessor: (line) => line.id },
      { header: 'Contenido', width: 260, valueAccessor: () => undefined, renderer: blockRenderer },
    ];
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Line>;
    cleanups.push(() => api?.destroy());
    api = createGrid(gridHost, { dataset: lines, columns, minRowHeight: 24 });

    // #region inspect
    const inspect = (): void => {
      const first = api.viewport.getFirstVisibleRow();
      const viewport = gridHost.querySelector('.kdg-body-viewport')?.getBoundingClientRect();
      // Sólo para ilustrar: el DOM de la grilla no es parte de su API. Se cuentan las filas que existen en la página.
      const mounted = gridHost.querySelectorAll('.kdg-row').length;
      const rows: string[] = [];
      for (let sourceIndex = first?.sourceIndex ?? 0; sourceIndex < Math.min(lines.length, (first?.sourceIndex ?? 0) + mounted); sourceIndex++) {
        const rect = api.viewport.getRowRect(sourceIndex);
        const top = rect && viewport ? Math.round(rect.top - viewport.top) : null;
        rows.push(
          `fila ${String(sourceIndex).padStart(2)}  ${api.viewport.isRowVisible(sourceIndex) ? 'a la vista   ' : 'fuera de vista'}  ${top === null ? 'sin rectángulo' : `top ${top} px`}`,
        );
      }
      report.textContent = [`Filas en la página: ${mounted}. Completas a la vista: ${api.viewport.getFullyVisibleRowCount()}.`, ...rows].join('\n');
    };
    // #endregion inspect

    const afterLayout = (): void => {
      requestAnimationFrame(() => requestAnimationFrame(inspect));
    };

    const grow = document.createElement('button');
    grow.type = 'button';
    grow.textContent = 'Hacer crecer la fila 1';
    grow.addEventListener('click', () => {
      tall = !tall;
      const block = blocks.get(1);
      if (block) block.style.height = tall ? '180px' : '24px';
      grow.textContent = tall ? 'Volver la fila 1 a 24 px' : 'Hacer crecer la fila 1';
      afterLayout();
    });
    toolbar.append(grow);
    afterLayout();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
