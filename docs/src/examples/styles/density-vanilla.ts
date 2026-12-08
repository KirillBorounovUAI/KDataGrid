import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { products } from './products';
import type { Product } from './products';
import { productColumnsWithDescription } from './columns';
import './density.css';

export function mountDensity(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    container.innerHTML = `
      <div class="density-controls">
        <label>Densidad
          <select data-control="density">
            <option value="densidad-comoda">Cómoda</option>
            <option value="densidad-compacta">Compacta</option>
          </select>
        </label>
        <label>Ancho del contenedor
          <input data-control="width" type="range" min="360" max="900" step="20" value="900" />
          <span data-control="width-value"></span>
        </label>
        <label>Resaltado al cambiar un ancho
          <select data-control="signal">
            <option value="">Predeterminado</option>
            <option value="senal-propia">Color propio</option>
            <option value="senal-oculta">Oculto</option>
          </select>
        </label>
      </div>
      <div class="density-frame densidad-comoda"></div>`;
    const frame = container.querySelector<HTMLElement>('.density-frame')!;
    const density = container.querySelector<HTMLSelectElement>('[data-control="density"]')!;
    const width = container.querySelector<HTMLInputElement>('[data-control="width"]')!;
    const widthValue = container.querySelector<HTMLElement>('[data-control="width-value"]')!;
    const signal = container.querySelector<HTMLSelectElement>('[data-control="signal"]')!;

    // #region grid
    // La liberación se anota antes de crear la grilla: desde que `createGrid`
    // la devuelve, este montaje ya sabe destruirla.
    let api: GridApi<Product>;
    cleanups.push(() => api?.destroy());
    // `frame` es un elemento de la página: recibe la clase de densidad y el ancho.
    // La grilla se crea adentro, con su propia clase en la raíz.
    api = createGrid(frame, { dataset: products, columns: productColumnsWithDescription(), className: 'tabla-densidad' });
    // #endregion grid

    // #region controls
    const onDensity = (): void => {
      frame.classList.remove('densidad-comoda', 'densidad-compacta');
      frame.classList.add(density.value);
    };
    const onWidth = (): void => {
      // Con menos ancho, la descripción se parte en más líneas y las filas crecen.
      frame.style.width = `${width.value}px`;
      widthValue.textContent = `${width.value} px`;
    };
    // #endregion controls
    const onSignal = (): void => {
      frame.classList.remove('senal-propia', 'senal-oculta');
      if (signal.value) frame.classList.add(signal.value);
    };
    density.addEventListener('change', onDensity);
    width.addEventListener('input', onWidth);
    signal.addEventListener('change', onSignal);
    cleanups.push(() => {
      density.removeEventListener('change', onDensity);
      width.removeEventListener('input', onWidth);
      signal.removeEventListener('change', onSignal);
    });
    onWidth();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
