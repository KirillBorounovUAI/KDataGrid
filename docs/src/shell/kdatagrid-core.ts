/**
 * Envoltorio del visor sobre `kdatagrid-core`. Dentro del sitio, el import
 * `kdatagrid-core` de los ejemplos se resuelve a este módulo (ver el alias de
 * astro.config.mjs), que reexporta el paquete sin cambios. La única diferencia
 * es diagnóstica: en las vistas dedicadas que lo declaran
 * (`<html data-kdg-expose-grid="true">`), la grilla creada queda publicada en
 * `window.kdgDemo.grid` para los scripts de verificación y la consola, y deja de
 * estarlo al destruirse. El código que muestran los ejemplos no cambia: una
 * aplicación importa el paquete directamente.
 *
 * El adaptador de React también importa `kdatagrid-core`, así que las grillas de
 * `<KDataGrid>` pasan por el mismo punto.
 */
import { createGrid as createPackageGrid } from 'kdg-core-real';
import type { GridApi, GridOptions } from 'kdg-core-real';

export * from 'kdg-core-real';

interface DiagnosticGlobal {
  kdgDemo?: { grid: GridApi<unknown> };
}

export function createGrid<T>(container: HTMLElement, options: GridOptions<T>): GridApi<T> {
  const api = createPackageGrid(container, options);
  if (typeof document !== 'undefined' && document.documentElement.dataset.kdgExposeGrid === 'true') publish(api);
  return api;
}

function publish<T>(api: GridApi<T>): void {
  const target = window as unknown as DiagnosticGlobal;
  const exposed = api as unknown as GridApi<unknown>;
  target.kdgDemo = { grid: exposed };
  api.on('destroy', () => {
    if (target.kdgDemo?.grid === exposed) delete target.kdgDemo;
  });
}
