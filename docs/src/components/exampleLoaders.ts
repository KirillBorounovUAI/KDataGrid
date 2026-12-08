import type { ComponentType } from 'react';
import type { ExampleEntry } from '../examples/catalog';

// Cada módulo de ejemplo queda en su propio chunk y se descarga recién cuando
// el lector ejecuta el ejemplo: una página de texto no crea datasets ni timers.
// Las entradas `main.ts(x)` son para copiar el ejemplo fuera del sitio y no se
// cargan acá.
const modules = import.meta.glob<Record<string, unknown>>([
  '../examples/**/*.ts',
  '../examples/**/*.tsx',
  '!../examples/**/main.ts',
  '!../examples/**/main.tsx',
  '!../examples/catalog.ts',
]);

// shell.css es el layout de la vista dedicada: lo carga esa página, no un ejemplo.
// La página de una demo (demos/page.css) sí es de cada demo: la declara en el
// catálogo y se carga donde corra, también dentro de una guía.
// Las hojas de los temas de ejemplo (themes/) se cargan igual, con el ejemplo que las declara.
// Dos hojas de themes/ sólo se muestran y no se cargan, porque sus reglas valdrían para toda la
// página: claro-oscuro-por-selector.css (alternativa de la guía) y esquema-de-color.css (la que
// «Probar la grilla» entrega con un tema).
const stylesheets = import.meta.glob([
  '../examples/**/*.css',
  '!../examples/demos/shell.css',
  '!../examples/themes/claro-oscuro-por-selector.css',
  '!../examples/themes/esquema-de-color.css',
]);

export type MountFunction = (container: HTMLElement) => () => void;

export type LoadedExample =
  | { kind: 'dom'; mount: MountFunction }
  | { kind: 'react'; Component: ComponentType };

export async function loadExample(entry: ExampleEntry): Promise<LoadedExample> {
  const key = `../examples/${entry.entry}`;
  const load = modules[key];
  if (!load) throw new Error(`El ejemplo "${entry.id}" apunta a ${entry.entry}, que no existe.`);
  for (const file of entry.css ?? []) {
    const loadCss = stylesheets[`../examples/${file}`];
    if (!loadCss) throw new Error(`El ejemplo "${entry.id}" declara la hoja ${file}, que no existe.`);
    await loadCss();
  }
  const module = await load();
  const value = module[entry.exportName];
  if (typeof value !== 'function') {
    throw new Error(`${entry.entry} no exporta "${entry.exportName}" como función o componente.`);
  }
  return entry.host === 'dom'
    ? { kind: 'dom', mount: value as MountFunction }
    : { kind: 'react', Component: value as ComponentType };
}
