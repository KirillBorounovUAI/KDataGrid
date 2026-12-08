// Versiones en texto (Markdown) del manual, para leerlas sin el sitio o
// entregarlas a un asistente. Se generan en el build desde las mismas fuentes
// que la página HTML: el MDX de la página, el catálogo de ejemplos, las fuentes
// que se ejecutan y las declaraciones de los paquetes. Los componentes del
// manual se expanden a Markdown; un componente desconocido, un import que queda
// o un enlace a un archivo que el sitio no publica detienen el build.
import path from 'node:path';
import { EXAMPLES, INTEGRATION_LABEL, TASKS, getExample, variantsOf } from '../examples/catalog';
import type { ExampleEntry } from '../examples/catalog';
import { displaySource, languageOf, sourceRegion } from './sources';
import { loadApiModel } from './api-model.mjs';
import { CONTENT_DIR, NOT_A_FILE_LINK, markdownUrlForFile, resolveRelativeLink } from './routes.mjs';
import { COLUMN_PRECEDENCE } from './diagrams';
import { HOME_ACTIONS } from './home';
import { AGENT_PROMPTS } from './agent';
import type { AgentPromptKind } from './agent';
import { installCommands, tarballNames } from './install';
import type { InstallIntegration, InstallPart } from './install';

export const MARKDOWN_HEADERS = { 'Content-Type': 'text/markdown; charset=utf-8' };

/**
 * Cierre de cada recurso en texto: quien llega a una página suelta, por una
 * dirección o por un archivo, sabe dónde está el índice de todo el manual.
 */
const INDEX_FOOTER = '\n---\n\nÍndice de toda la documentación en texto: [/llms.txt](/llms.txt)\n';

const model = () => loadApiModel(import.meta.env.DEV ? 'src' : 'dist');

const fence = (code: string, lang: string): string => {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((match) => match[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${lang}\n${code.replace(/\n+$/, '')}\n${ticks}`;
};

const exampleUrl = (entry: ExampleEntry): string => `/ejemplos/${entry.id}.md`;

const INLINE_TAG = /<([A-Za-z][\w.]*)>/g;

/** Texto del catálogo o de un encabezado de página como Markdown: un nombre entre < y > va como código. */
export const inlineText = (text: string): string => text.replace(INLINE_TAG, '`<$1>`');

function attributes(tag: string): Record<string, string | true> {
  const result: Record<string, string | true> = {};
  for (const match of tag.matchAll(/([A-Za-z]+)(?:="([^"]*)")?/g)) result[match[1]] = match[2] ?? true;
  return result;
}

/**
 * Un archivo principal más largo que esto, en caracteres, no se copia dentro de
 * la guía: se enlaza al ejemplo en texto, que lo trae completo. Así la
 * explicación de la guía no queda detrás de cientos de líneas de código para
 * quien la lee de corrido, y los ejemplos cortos siguen a la vista.
 */
const INLINE_EXAMPLE_LIMIT = 4500;

/** Bloque de un ejemplo ejecutable dentro de una página. */
export function exampleBlock(entry: ExampleEntry, only = false): string {
  const variants = only ? [entry] : variantsOf(entry);
  const lines = [`**Ejemplo ejecutable: ${entry.title}**`, ''];
  for (const variant of variants) {
    lines.push(
      `- ${INTEGRATION_LABEL[variant.integration]}: ${inlineText(variant.summary)} Qué probar: ${inlineText(variant.try)} Código completo: [${exampleUrl(variant)}](${exampleUrl(variant)}). Vista ejecutable: [/sandbox/${variant.id}/](/sandbox/${variant.id}/).`,
    );
  }
  for (const variant of variants) {
    const main = variant.files[0];
    const label = INTEGRATION_LABEL[variant.integration];
    const code = displaySource(main, exampleUrl(variant));
    if (code.length > INLINE_EXAMPLE_LIMIT) {
      const lineCount = code.replace(/\n+$/, '').split('\n').length;
      lines.push('', `El archivo principal con ${label} (\`${main}\`, ${lineCount} líneas) está, con los demás archivos del ejemplo, en [${exampleUrl(variant)}](${exampleUrl(variant)}).`);
    } else {
      lines.push('', `Archivo principal con ${label} (\`${main}\`):`, '', fence(code, languageOf(main)));
    }
  }
  return lines.join('\n');
}

function sourceBlock(file: string, region: string | undefined, title: string | undefined, usedIn: string): string {
  const code = region ? sourceRegion(file, region, usedIn) : displaySource(file, usedIn);
  const label = title ?? (region ? `Fragmento de \`${file}\`` : `\`${file}\``);
  return `${label} ([archivo completo](/fuentes/${file}.md)):\n\n${fence(code, languageOf(file))}`;
}

function signatureBlock(id: string, usedIn: string): string {
  const signature = model().signature(id);
  if (signature === null) throw new Error(`${usedIn} documenta "${id}", que no existe en la superficie pública.`);
  const [typeName, member] = id.split('.');
  const packages = member === undefined ? model().packagesOf(typeName) : [];
  const imported = packages.length > 0 ? `\n\nSe importa desde ${packages.map((name) => `\`${name}\``).join(' y ')}.` : '';
  return `${fence(signature, 'ts')}${imported}`;
}

/** Índice de símbolos a partir de las páginas de referencia, como ApiIndex.astro. */
function apiIndexBlock(): string {
  const pages = import.meta.glob<string>('../content/docs/referencia/*.mdx', { query: '?raw', import: 'default', eager: true });
  const rows: string[] = [];
  for (const [key, source] of Object.entries(pages)) {
    const slug = key.split('/').pop()!.replace(/\.mdx$/, '');
    if (slug === 'index') continue;
    const title = /^title:\s*(.+)$/m.exec(source)?.[1]?.trim().replace(/^['"]|['"]$/g, '') ?? slug;
    for (const match of source.matchAll(/<Signature of="([^"]+)"/g)) rows.push(`- \`${match[1]}\`: [${title}](/referencia/${slug}.md)`);
  }
  return rows.sort((a, b) => a.localeCompare(b, 'en')).join('\n');
}

function galleryBlock(): string {
  const lines: string[] = [];
  for (const task of TASKS) {
    const items = EXAMPLES.filter((example) => example.task === task.id && (!example.pair || example.integration === 'vanilla'));
    if (items.length === 0) continue;
    lines.push(`### ${task.title}`, '', task.description, '');
    for (const item of items) {
      const variants = variantsOf(item).map((variant) => `[${INTEGRATION_LABEL[variant.integration]}](${exampleUrl(variant)})`);
      lines.push(`- ${item.title}: ${inlineText(item.summary)} ${variants.join(' · ')}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

function precedenceBlock(): string {
  const { caption, columns, rows, conclusion } = COLUMN_PRECEDENCE;
  const header = `| ${columns.join(' | ')} |\n|${columns.map(() => '---').join('|')}|`;
  const body = rows.map((row) => `| ${row.join(' | ')} |`).join('\n');
  return `${caption}\n\n${header}\n${body}\n\n${conclusion}`;
}

function expandComponent(tag: string, usedIn: string): string {
  const name = /^<([A-Z][A-Za-z]*)/.exec(tag)![1];
  const attrs = attributes(tag.slice(name.length + 1));
  switch (name) {
    case 'Example':
      return exampleBlock(getExample(String(attrs.id), usedIn), attrs.only === true);
    case 'Source':
      return sourceBlock(String(attrs.file), attrs.region as string | undefined, attrs.title as string | undefined, usedIn);
    case 'Signature':
      return signatureBlock(String(attrs.of), usedIn);
    case 'ApiIndex':
      return apiIndexBlock();
    case 'Gallery':
      return galleryBlock();
    case 'ColumnPrecedence':
      return precedenceBlock();
    case 'InstallCommands': {
      const integration = attrs.integration as InstallIntegration;
      const part = attrs.part as InstallPart;
      if (part === 'download') return tarballNames(integration).map(file => `- [Descargar ${file}](/paquetes/${file})`).join('\n');
      return fence(installCommands(integration, part), 'sh');
    }
    case 'HomeActions':
      return HOME_ACTIONS.map((action) => `- [${action.title}](${action.markdown}): ${action.text.replace(/<(\w+)>/g, '`<$1>`')}`).join('\n');
    case 'AgentPrompt': {
      const prompt = AGENT_PROMPTS[attrs.kind as AgentPromptKind];
      if (!prompt) throw new Error(`${usedIn}: <AgentPrompt> no tiene un texto "${String(attrs.kind)}".`);
      return `${prompt.title}:\n\n${fence(prompt.text, 'text')}`;
    }
    case 'LegacyHashRedirect':
      return '';
    default:
      throw new Error(`${usedIn}: el componente <${name}> no tiene versión Markdown.`);
  }
}

function rewriteLinks(line: string, absoluteFile: string, usedIn: string): string {
  return line.replace(/\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g, (whole, url: string, title: string) => {
    if (NOT_A_FILE_LINK.test(url)) return whole;
    const { target, hash, exists } = resolveRelativeLink(absoluteFile, url);
    const markdownUrl = exists ? markdownUrlForFile(target, hash) : null;
    if (markdownUrl === null) throw new Error(`Enlace inválido en ${usedIn}: "${url}".`);
    return `](${markdownUrl}${title})`;
  });
}

/**
 * Markdown de una página del manual a partir de su cuerpo MDX (sin
 * frontmatter). `absoluteFile` resuelve los enlaces relativos.
 */
export function pageToMarkdown(body: string, absoluteFile: string, title: string, description?: string): string {
  const usedIn = path.relative(CONTENT_DIR, absoluteFile).split(path.sep).join('/');
  const output: string[] = [`# ${title}`, ''];
  if (description) output.push(`> ${inlineText(description)}`, '');
  let fenceMarker: string | null = null;
  for (const line of body.replace(/\r\n/g, '\n').split('\n')) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMarker !== null) {
      output.push(line);
      if (fenceMatch && fenceMatch[1][0] === fenceMarker[0] && fenceMatch[1].length >= fenceMarker.length) fenceMarker = null;
      continue;
    }
    if (fenceMatch) {
      fenceMarker = fenceMatch[1];
      output.push(line);
      continue;
    }
    if (/^import\s.+\sfrom\s.+;?\s*$/.test(line)) continue;
    if (/^\s*<\/?details>\s*$/.test(line)) continue;
    const summary = /^\s*<summary>([^<]+)<\/summary>\s*$/.exec(line);
    if (summary) {
      output.push(`**${summary[1]}**`);
      continue;
    }
    const component = /^\s*(<[A-Z][A-Za-z]*\b[^>]*\/>)\s*$/.exec(line);
    if (component) {
      output.push(expandComponent(component[1], usedIn));
      continue;
    }
    const withoutComments = line.replace(/\{\/\*.*?\*\/\}/g, '');
    if (/<[A-Z][A-Za-z]*[\s/>]/.test(withoutComments.replace(/`[^`]*`/g, ''))) {
      throw new Error(`${usedIn}: queda una etiqueta MDX sin expandir: ${line.trim()}`);
    }
    output.push(rewriteLinks(withoutComments, absoluteFile, usedIn));
  }
  return `${output.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n${INDEX_FOOTER}`;
}

/** Markdown de un ejemplo: todos sus archivos, con el principal primero. */
export function exampleToMarkdown(entry: ExampleEntry): string {
  const label = INTEGRATION_LABEL[entry.integration];
  const pair = entry.pair ? getExample(entry.pair) : undefined;
  const lines = [`# ${entry.title} (${label})`, '', `> ${inlineText(entry.summary)}`, ''];
  lines.push(`Ejemplo de KDataGrid con ${label}. Vista ejecutable: [/sandbox/${entry.id}/](/sandbox/${entry.id}/).`);
  if (pair) lines.push(`La misma tarea con ${INTEGRATION_LABEL[pair.integration]}: [${exampleUrl(pair)}](${exampleUrl(pair)}).`);
  if (entry.guide) lines.push(`Guía que lo explica: [/${entry.guide}.md](/${entry.guide}.md).`);
  lines.push('', `Qué probar: ${inlineText(entry.try)}`, '', '## Archivos', '');
  entry.files.forEach((file, index) => {
    lines.push(`### \`${file}\`${index === 0 ? ' (principal)' : ''}`, '', `Este archivo solo: [/fuentes/${file}.md](/fuentes/${file}.md)`, '', fence(displaySource(file, exampleUrl(entry)), languageOf(file)), '');
  });
  return `${lines.join('\n').trim()}\n${INDEX_FOOTER}`;
}

/** Markdown de una fuente de ejemplo. */
export function sourceToMarkdown(file: string): string {
  const users = EXAMPLES.filter((example) => example.files.includes(file));
  const lines = [`# ${file}`, ''];
  if (users.length > 0) {
    lines.push(`Fuente de ejemplo de KDataGrid. La usan: ${users.map((user) => `[${user.title} (${INTEGRATION_LABEL[user.integration]})](${exampleUrl(user)})`).join(', ')}.`, '');
  }
  lines.push(fence(displaySource(file, `/fuentes/${file}.md`), languageOf(file)));
  return `${lines.join('\n')}\n${INDEX_FOOTER}`;
}
