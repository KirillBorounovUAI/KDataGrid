// Validación del catálogo de ejemplos en el build. La invocan las rutas que
// generan las vistas dedicadas y las versiones Markdown: un error detiene el
// build con la entrada y el motivo.
import { EXAMPLES, findExample } from '../examples/catalog';
import { SOURCE_FILES, readSource } from './sources';

let checked = false;

// `import ... from './x'`, `export ... from './x'`, `import './x.css'` e
// `import('./x')`, con rutas relativas. Los paquetes (`kdatagrid-core`,
// `react`) no son fuentes de ejemplo.
const RELATIVE_IMPORT = /(?:\bfrom\s+|\bimport\s+|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\1/g;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?(['"])(\.{1,2}\/[^'"]+)\1/g;
const MODULE_SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function resolveFrom(file: string, specifier: string): string {
  const parts = file.split('/').slice(0, -1);
  for (const part of specifier.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

/** Fuentes de ejemplo que `file` importa con una ruta relativa. `target` es `null` si la ruta no lleva a ninguna. */
function localImports(file: string, usedIn: string): { specifier: string; target: string | null }[] {
  const isStylesheet = file.endsWith('.css');
  if (!isStylesheet && !/\.tsx?$/.test(file)) return [];
  // Sin comentarios: un ejemplo puede nombrar un import dentro de uno.
  const text = readSource(file, usedIn).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const found: { specifier: string; target: string | null }[] = [];
  for (const match of text.matchAll(isStylesheet ? CSS_IMPORT : RELATIVE_IMPORT)) {
    const base = resolveFrom(file, match[2]);
    const target = (isStylesheet ? [''] : MODULE_SUFFIXES).map((suffix) => base + suffix).find((candidate) => SOURCE_FILES.includes(candidate)) ?? null;
    found.push({ specifier: match[2], target });
  }
  return found;
}

export function validateCatalog(): void {
  if (checked) return;
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const entry of EXAMPLES) {
    const where = `ejemplo "${entry.id}"`;
    if (ids.has(entry.id)) problems.push(`${where}: id repetido.`);
    ids.add(entry.id);
    if (entry.files[0] !== entry.entry) problems.push(`${where}: el archivo principal (files[0]) debe ser el módulo que se monta (${entry.entry}).`);
    for (const file of [...entry.files, ...(entry.css ?? []), ...(entry.markup ? [entry.markup] : [])]) {
      if (!SOURCE_FILES.includes(file)) problems.push(`${where}: no existe la fuente ${file}.`);
    }
    for (const file of entry.css ?? []) {
      if (!entry.files.includes(file)) problems.push(`${where}: la hoja ${file} se carga pero no figura entre sus archivos.`);
    }
    // Quien copia los archivos de un ejemplo tiene que poder ejecutarlo: todo
    // archivo de `src/examples` que uno de ellos importa figura también.
    for (const file of entry.files) {
      if (!SOURCE_FILES.includes(file)) continue;
      for (const { specifier, target } of localImports(file, where)) {
        if (target === null) problems.push(`${where}: ${file} importa "${specifier}", que no existe entre las fuentes de ejemplo.`);
        else if (!entry.files.includes(target)) problems.push(`${where}: ${file} importa ${target}, que no figura entre sus archivos.`);
      }
    }
    if (SOURCE_FILES.includes(entry.entry)) {
      const text = readSource(entry.entry, where);
      const exported = new RegExp(`export\\s+(?:function|const|class)\\s+${entry.exportName}\\b`).test(text);
      if (!exported) problems.push(`${where}: ${entry.entry} no exporta "${entry.exportName}".`);
    }
    if (entry.pair !== undefined) {
      const pair = findExample(entry.pair);
      if (!pair) problems.push(`${where}: su variante "${entry.pair}" no tiene entrada.`);
      else {
        if (pair.pair !== entry.id) problems.push(`${where}: "${entry.pair}" no la nombra como su par.`);
        if (pair.integration === entry.integration) problems.push(`${where}: su par "${entry.pair}" es de la misma integración.`);
        if (pair.title !== entry.title) problems.push(`${where}: su par "${entry.pair}" tiene otro título.`);
      }
    }
  }
  if (problems.length > 0) throw new Error(`Catálogo de ejemplos inválido:\n  ${problems.join('\n  ')}`);
  checked = true;
}
