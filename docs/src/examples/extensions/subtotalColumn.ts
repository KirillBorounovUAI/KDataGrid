import type { ExtensionColumnDefinition } from 'kdatagrid-core';

/** Importe en unidades enteras. amountAt recibe un índice del origen, incluso después de ordenar. */
export function subtotalColumn<T>(
  amountAt: (sourceIndex: number) => number,
  format: (amount: number) => string,
): ExtensionColumnDefinition<T> {
  return {
    header: 'Subtotal',
    width: 156,
    cellStyle: { textAlign: 'right' },
    extension: {
      create({ selection }) {
        const cells = new Map<HTMLElement, number>();
        let total: HTMLElement | undefined;

        function paint(host: HTMLElement, index: number) {
          host.textContent = selection.isSelected(index) ? format(amountAt(index)) : '—';
        }

        function refresh() {
          let sum = 0;
          for (const index of selection.getSnapshot().sourceIndices()) sum += amountAt(index);
          if (total) total.textContent = format(sum);
          for (const [host, index] of cells) paint(host, index);
        }

        const unsubscribe = selection.subscribe(refresh);
        return {
          mountHeader(host) {
            total = host.ownerDocument.createElement('span');
            host.append(total);
            refresh();
          },
          bindCell(host, { sourceIndex }) {
            cells.set(host, sourceIndex);
            paint(host, sourceIndex);
          },
          unbindCell(host) {
            cells.delete(host);
            host.textContent = '';
          },
          destroy() {
            unsubscribe();
            total?.remove();
            cells.clear();
          },
        };
      },
    },
  };
}
