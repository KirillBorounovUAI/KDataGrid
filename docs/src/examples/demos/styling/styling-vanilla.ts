import { createGrid } from 'kdatagrid-core';
import type { GridApi } from 'kdatagrid-core';
import { generateProductDataset } from '../../shared/productData';
import type { ProductRecord } from '../../shared/productData';
import { THEMES, THRESHOLDS, createRules, rootClassName } from './rules';
import type { StylingSettings, ThemeId } from './rules';
import { demoPage, select } from '../ui';
import './styling.css';

export function mountStyling(container: HTMLElement): () => void {
  // Lo que este montaje va creando anota acá cómo liberarse. Se libera al
  // desmontar, y también si un paso posterior del montaje falla.
  const cleanups: Array<() => void> = [];
  const unmount = (): void => {
    while (cleanups.length > 0) cleanups.pop()!();
    container.replaceChildren();
  };
  try {
    const page = demoPage(
      container,
      'Tema, clases y reglas condicionales',
      'Las filas con poco stock tienen otro fondo y su precio va en rojo; las que no tienen stock llevan una marca a la izquierda y la cantidad tachada. Pasá el puntero y seleccioná una de esas filas: el fondo cambia y el rojo del precio se conserva. Cambiá el umbral para ver cómo se vuelven a aplicar las reglas.',
    );
    const products = generateProductDataset(150);
    const settings: StylingSettings = { threshold: 30 };
    const rules = createRules(settings);
    let theme: ThemeId = 'pagina';
    let api: GridApi<ProductRecord>;
    cleanups.push(() => api?.destroy());

    // #region create
    const create = (): void => {
      api = createGrid(page.gridArea, {
        dataset: products,
        columns: rules.columns,
        className: rootClassName(theme),
        rowClassName: rules.rowClassName,
        rowStyle: rules.rowStyle,
      });
    };
    // #endregion create

    // #region refresh
    const thresholdSelect = select(
      'Poco stock: menos de',
      THRESHOLDS.map((value) => ({ value: String(value), label: `${value} unidades` })),
      String(settings.threshold),
      (value) => {
        settings.threshold = Number(value);
        // El dato cambió fuera de la grilla: se le pide que vuelva a evaluar las reglas.
        api.styles.refresh();
      },
    );
    // #endregion refresh

    const themeSelect = select<ThemeId>('Tema (crea la grilla de nuevo):', THEMES, theme, (value) => {
      theme = value;
      // `className` se lee al crear la grilla: otro tema es otra grilla.
      api.destroy();
      create();
    });

    page.controls.append(thresholdSelect.label, themeSelect.label);
    create();
  } catch (error) {
    unmount();
    throw error;
  }
  return unmount;
}
