// Lectura de las fuentes de ejemplo para mostrarlas en el sitio. Las páginas
// nunca copian código: lo leen de `src/examples` en cada build (y en cada
// pedido del servidor de desarrollo), así que editar la fuente actualiza el
// fragmento, el archivo publicado y el ejemplo que se ejecuta.

const raw = import.meta.glob<string>('../examples/**/*', { query: '?raw', import: 'default', eager: true });
const PREFIX = '../examples/';

export const SOURCE_FILES: string[] = Object.keys(raw)
  .map((key) => key.slice(PREFIX.length))
  .sort();

const MARKER = /^\s*(?:\/\/|\/\*|<!--|\{\/\*)\s*#(region|endregion)\b\s*([\w-]*)/;

export function readSource(file: string, usedIn: string): string {
  const text = raw[PREFIX + file];
  if (text === undefined) throw new Error(`Fuente inexistente "${file}" referenciada en ${usedIn}.`);
  return text.replace(/\r\n/g, '\n');
}

/** Archivo completo tal como se muestra: sin los marcadores de región. */
export function displaySource(file: string, usedIn: string): string {
  return readSource(file, usedIn)
    .split('\n')
    .filter((line) => !MARKER.test(line))
    .join('\n')
    .replace(/\n+$/, '\n');
}

/** Región `#region nombre` … `#endregion` de una fuente, sin sangría común. */
export function sourceRegion(file: string, region: string, usedIn: string): string {
  const lines = readSource(file, usedIn).split('\n');
  const start = lines.findIndex((line) => {
    const match = MARKER.exec(line);
    return match !== null && match[1] === 'region' && match[2] === region;
  });
  if (start === -1) throw new Error(`Región inexistente "${region}" en ${file}, referenciada en ${usedIn}.`);
  const body: string[] = [];
  let depth = 0;
  for (let i = start + 1; i < lines.length; i++) {
    const match = MARKER.exec(lines[i]);
    if (match?.[1] === 'region') {
      depth++;
      continue;
    }
    if (match?.[1] === 'endregion') {
      if (depth === 0) return dedent(body);
      depth--;
      continue;
    }
    body.push(lines[i]);
  }
  throw new Error(`La región "${region}" de ${file} no tiene #endregion (referenciada en ${usedIn}).`);
}

function dedent(lines: string[]): string {
  const indents = lines.filter((line) => line.trim() !== '').map((line) => /^ */.exec(line)![0].length);
  const common = indents.length ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(common)).join('\n').replace(/^\n+|\n+$/g, '');
}

export function languageOf(file: string): string {
  const extension = file.slice(file.lastIndexOf('.') + 1);
  return ({ ts: 'ts', tsx: 'tsx', html: 'html', css: 'css', json: 'json', md: 'md' } as Record<string, string>)[extension] ?? 'txt';
}

export function checkoutPath(file: string): string {
  return `docs/src/examples/${file}`;
}
