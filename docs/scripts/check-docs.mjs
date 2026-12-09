#!/usr/bin/env node
// Controles en ../README.md. Opciones para pruebas: --dist, --core-dts y --react-dts.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadApiModel } from '../src/lib/api-model.mjs';
import { archives, installCommand } from '../../scripts/installation.mjs';

const DOCS_DIR = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const CONTENT_DIR = path.join(DOCS_DIR, 'src', 'content', 'docs');
const MIN_ENTRY_TEXT = 60;

function option(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

const distDir = path.resolve(option('--dist') ?? path.join(DOCS_DIR, 'dist'));
const errors = [];
const warnings = [];

if (!existsSync(distDir)) {
  console.error(`No existe ${distDir}. Construí el sitio con npm run build.`);
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const decodeEntities = (value) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));

const files = walk(distDir);
const routeOf = (file) => '/' + path.relative(distDir, file).split(path.sep).join('/');

const pages = new Map(); // ruta del sitio → { file, ids, links, symbols }
for (const file of files.filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const route = routeOf(file).replace(/(^|\/)index\.html$/, '$1');
  const ids = new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((match) => decodeEntities(match[1])));
  const links = [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)].map((match) => decodeEntities(match[1]));
  const symbols = [...html.matchAll(/\sdata-api-symbol="([^"]*)"/g)].map((match) => decodeEntities(match[1]));
  pages.set(route, { file, ids, links, symbols });
}

function targetFile(pathname) {
  const local = path.join(distDir, decodeURIComponent(pathname));
  if (pathname.endsWith('/')) return path.join(local, 'index.html');
  if (existsSync(local) && statSync(local).isFile()) return local;
  if (existsSync(path.join(local, 'index.html'))) return path.join(local, 'index.html');
  return local;
}

const isExternal = (href) => href === '' || /^(?:[a-z][a-z0-9+.-]*:)/i.test(href);
const pageByFile = new Map([...pages.values()].map((page) => [page.file, page]));
let checkedLinks = 0;

for (const [route, page] of pages) {
  for (const href of page.links) {
    if (isExternal(href)) continue;
    const url = new URL(href, `http://kdg.local${route}`);
    if (url.host !== 'kdg.local') continue;
    checkedLinks++;
    const file = targetFile(url.pathname);
    if (!existsSync(file)) {
      errors.push(`${route}: el enlace ${href} no lleva a ningún archivo del sitio.`);
      continue;
    }
    if (url.hash.length > 1) {
      const target = pageByFile.get(file);
      const id = decodeURIComponent(url.hash.slice(1));
      if (target && !target.ids.has(id)) errors.push(`${route}: el ancla ${href} no existe en ${url.pathname}.`);
    }
  }
}

const textFiles = files.filter((name) => name.endsWith('.md') || path.basename(name) === 'llms.txt');
let checkedTextLinks = 0;
for (const file of textFiles) {
  const route = routeOf(file);
  let fence = null;
  for (const [index, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fence !== null) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (marker) {
      fence = marker[1];
      continue;
    }
    const prose = line.replace(/`[^`]*`/g, '');
    if (/<[A-Z][A-Za-z]*[\s/>]/.test(prose)) errors.push(`${route}:${index + 1}: etiqueta sin expandir: ${line.trim()}`);
    if (/^import\s/.test(line)) errors.push(`${route}:${index + 1}: import sin expandir: ${line.trim()}`);
    for (const match of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
      const href = match[1];
      if (isExternal(href) || href.startsWith('#')) continue;
      checkedTextLinks++;
      const url = new URL(href, `http://kdg.local${route}`);
      if (!existsSync(targetFile(url.pathname))) errors.push(`${route}: el enlace ${href} no lleva a ningún archivo del sitio.`);
    }
  }
}
if (!textFiles.some((file) => path.basename(file) === 'llms.txt')) errors.push('Falta /llms.txt en la salida.');

const model = loadApiModel('dist', { core: option('--core-dts'), react: option('--react-dts') });
const documented = new Map(); // símbolo → rutas
for (const [route, page] of pages) {
  for (const symbol of page.symbols) documented.set(symbol, [...(documented.get(symbol) ?? []), route]);
}
const inventory = model.inventory();
for (const id of inventory) {
  if (!documented.has(id)) errors.push(`Referencia: "${id}" es público y no tiene entrada.`);
}
for (const [symbol, routes] of documented) {
  if (model.signature(symbol) === null) errors.push(`Referencia: ${routes.join(', ')} documenta "${symbol}", que no existe en las declaraciones.`);
  if (routes.length > 1) warnings.push(`Referencia: "${symbol}" tiene entrada en ${routes.length} lugares (${routes.join(', ')}).`);
}

const referenceDir = path.join(CONTENT_DIR, 'referencia');
for (const name of readdirSync(referenceDir).filter((file) => file.endsWith('.mdx'))) {
  const lines = readFileSync(path.join(referenceDir, name), 'utf8').replace(/\r\n/g, '\n').split('\n');
  let current = null;
  let text = '';
  let inFence = false;
  const close = () => {
    if (current !== null && text.replace(/\s+/g, ' ').trim().length < MIN_ENTRY_TEXT) {
      errors.push(`Referencia: la entrada "${current}" (referencia/${name}) no explica su firma.`);
    }
  };
  for (const line of lines) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const signature = /<Signature of="([^"]+)"/.exec(line);
    if (signature || /^#{1,6}\s/.test(line)) {
      close();
      current = signature ? signature[1] : null;
      text = '';
      continue;
    }
    if (current !== null) text += ` ${line}`;
  }
  close();
}

const packageVersion = (name) => JSON.parse(readFileSync(path.join(DOCS_DIR, '..', 'packages', name, 'package.json'), 'utf8')).version;
const versions = { 'kdatagrid-core': packageVersion('kdatagrid-core'), 'kdatagrid-react': packageVersion('kdatagrid-react') };
const packagesDir = process.env.KDG_PACKAGES_DIR ?? path.join(DOCS_DIR, '..', 'dist');
const version = versions['kdatagrid-core'];
if (versions['kdatagrid-react'] !== version) errors.push('El motor y el adaptador deben compartir versión.');
const readme = readFileSync(path.join(DOCS_DIR, '..', 'README.md'), 'utf8');
for (const integration of ['vanilla', 'react']) {
  const route = `/inicio/${integration}`;
  const markdown = readFileSync(targetFile(route + '.md'), 'utf8');
  const html = readFileSync(targetFile(route + '/'), 'utf8');
  const code = [...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g)]
    .map(match => decodeEntities(match[1].replace(/<[^>]+>/g, '')));
  const registry = installCommand(integration, version, 'npm');
  const remote = installCommand(integration, version, 'github');
  const local = installCommand(integration, version, 'local');
  const name = integration === 'react' ? 'kdatagrid-react' : 'kdatagrid-core';
  const guide = readFileSync(path.join(DOCS_DIR, '..', 'packages', name, 'README.md'), 'utf8');
  if (!guide.split(/\r?\n/).includes(registry)) errors.push(`Revisá la instalación de ${name} en su README.`);
  for (const [label, lines] of [['README.md', readme.split(/\r?\n/)], [route + '.md', markdown.split(/\r?\n/)], [route, code]]) {
    if (!lines.includes(registry) || lines.indexOf(remote) <= lines.indexOf(registry) || lines.indexOf(local) <= lines.indexOf(remote)) {
      errors.push(`${label}: revisá los comandos de ${integration} para v${version}. Deben aparecer en orden npm, GitHub y descarga local.`);
    }
  }
  for (const file of archives(integration, version)) {
    const download = '/paquetes/' + file;
    if (!readme.includes(`(dist/${file}?raw=1)`) || !markdown.includes(`(${download})`) || !pages.get(route + '/').links.includes(download)) {
      errors.push(`${route}: revisá los enlaces de descarga de ${file} en el README y las guías.`);
    }
  }
}
for (const [name, version] of Object.entries(versions)) {
  const file = `${name}-${version}.tgz`;
  const source = path.join(packagesDir, file);
  const download = path.join(distDir, 'paquetes', file);
  if (!existsSync(source) || !existsSync(download) || !readFileSync(source).equals(readFileSync(download))) {
    errors.push(`La descarga de ${file} falta o difiere del paquete de distribución.`);
  }
}
if (!existsSync(path.join(distDir, 'pagefind', 'pagefind.js')) || !existsSync(path.join(distDir, 'pagefind', 'pagefind-entry.json'))) {
  errors.push('Falta el índice de búsqueda de Pagefind. Revisá el resultado de la compilación.');
}
for (const file of walk(CONTENT_DIR).filter((name) => /\.mdx?$/.test(name))) {
  const relative = path.relative(CONTENT_DIR, file).split(path.sep).join('/');
  for (const [index, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    if (/§|\bKDG-[A-Z]+-\d/.test(line)) errors.push(`${relative}:${index + 1}: cita un registro del proyecto: ${line.trim().slice(0, 120)}`);
    for (const match of line.matchAll(/\b(kdatagrid-(?:core|react))-(\d+\.\d+\.\d+)\.tgz/g)) {
      if (versions[match[1]] !== match[2]) errors.push(`${relative}:${index + 1}: nombra ${match[0]}, pero ${match[1]} está en la versión ${versions[match[1]]}.`);
    }
  }
}

console.log(
  `check-docs: ${pages.size} páginas, ${checkedLinks} enlaces internos, ${textFiles.length} archivos de texto (${checkedTextLinks} enlaces), ${inventory.length} símbolos públicos (${model.exports.size} exports).`,
);
if (warnings.length > 0) {
  console.log(`\n${warnings.length} aviso(s):`);
  for (const warning of warnings.slice(0, 40)) console.log(`  aviso: ${warning}`);
  if (warnings.length > 40) console.log(`  ... y ${warnings.length - 40} más.`);
}
if (errors.length > 0) {
  console.error(`\n${errors.length} error(es):`);
  for (const error of errors.slice(0, 200)) console.error(`  error: ${error}`);
  if (errors.length > 200) console.error(`  ... y ${errors.length - 200} más.`);
  process.exit(1);
}
console.log('check-docs: sin errores.');
