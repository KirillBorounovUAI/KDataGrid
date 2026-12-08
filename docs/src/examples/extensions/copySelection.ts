import type { GridApi } from 'kdatagrid-core';

type CellText<T> = (row: T, columnIndex: number, display: unknown) => string;

function field(text: string): string {
  return /["\r\n\t]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

/** Conectá el evento al contenedor de una sola grilla. La función devuelta lo desconecta. */
export function enableCopy<T>(
  host: HTMLElement,
  api: GridApi<T>,
  text: CellText<T> = (_row, _column, display) => String(display ?? ''),
): () => void {
  function copy(event: ClipboardEvent) {
    const target = event.target;
    if (event.defaultPrevented || !event.clipboardData || host.ownerDocument.getSelection()?.toString()) return;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return;

    const selection = api.selection.getSnapshot();
    const columns = api.columns.getVisibleOrder().filter(i => api.columns.get(i).kind === 'data');
    if (!selection.count || !columns.length) return;

    const indices = Array.from(selection.sourceIndices());
    if (api.sorting.get().length) indices.sort((a, b) => api.view.getViewIndex(a)! - api.view.getViewIndex(b)!);
    const lines = [columns.map(i => field(api.columns.get(i).header)).join('\t')];
    for (const sourceIndex of indices) {
      const row = api.data.getRow(sourceIndex);
      lines.push(columns.map(columnIndex => {
        const display = api.data.getDisplayValue({ sourceIndex, columnIndex });
        return field(text(row, columnIndex, display));
      }).join('\t'));
    }
    event.clipboardData.setData('text/plain', lines.join('\r\n'));
    event.preventDefault();
  }
  host.addEventListener('copy', copy);
  return () => host.removeEventListener('copy', copy);
}
