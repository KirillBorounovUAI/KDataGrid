// Correspondencia entre archivos del checkout y rutas del sitio. La usan el
// plugin de enlaces (Markdown y MDX), las versiones Markdown de las páginas y
// las páginas que publican fuentes de ejemplo, para que un enlace escrito como
// ruta relativa de archivo funcione al leerlo en el repositorio y también en el
// sitio. Sólo el manual y las fuentes de ejemplo tienen ruta: los registros del
// proyecto (especificaciones, decisiones, pendientes...) no se publican.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOCS_DIR = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const REPO_DIR = path.resolve(DOCS_DIR, '..');
export const CONTENT_DIR = path.join(DOCS_DIR, 'src', 'content', 'docs');
export const EXAMPLES_DIR = path.join(DOCS_DIR, 'src', 'examples');

const toPosix = (value) => value.split(path.sep).join('/');

/** Ruta (sin barras extremas) de una página del manual (`src/content/docs`). */
export function contentRoute(absolutePath) {
  const relative = toPosix(path.relative(CONTENT_DIR, absolutePath)).replace(/\.(md|mdx)$/, '');
  if (relative === 'index') return '';
  return relative.replace(/\/index$/, '');
}

/** Ruta de la página que muestra una fuente de ejemplo. */
export function sourceRoute(absolutePath) {
  return `fuentes/${toPosix(path.relative(EXAMPLES_DIR, absolutePath))}`;
}

const isInside = (dir, file) => {
  const relative = path.relative(dir, file);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
};

export function isContentFile(absolutePath) {
  return isInside(CONTENT_DIR, absolutePath);
}

export function isExampleFile(absolutePath) {
  return isInside(EXAMPLES_DIR, absolutePath);
}

/**
 * Ruta del sitio (sin barras extremas) para un archivo del checkout, o `null`
 * si el archivo no tiene página.
 */
export function routeForFile(absolutePath) {
  if (isContentFile(absolutePath)) return contentRoute(absolutePath);
  if (isExampleFile(absolutePath)) return sourceRoute(absolutePath);
  return null;
}

/** URL de la página HTML de un archivo del checkout (`/guias/columnas/`), o `null`. */
export function htmlUrlForFile(absolutePath, hash = '') {
  const route = routeForFile(absolutePath);
  if (route === null) return null;
  return `/${route}${route === '' ? '' : '/'}${hash}`;
}

/**
 * URL de la versión Markdown de un archivo del checkout: `/guias/columnas.md`
 * para una página, `/fuentes/first-grid/products.ts.md` para una fuente.
 */
export function markdownUrlForFile(absolutePath, hash = '') {
  if (isContentFile(absolutePath)) {
    const route = contentRoute(absolutePath);
    return `/${route === '' ? 'index' : route}.md${hash}`;
  }
  if (isExampleFile(absolutePath)) return `/${sourceRoute(absolutePath)}.md${hash}`;
  return null;
}

/** Resuelve un enlace relativo escrito en `fromFile`. */
export function resolveRelativeLink(fromFile, url) {
  const hashIndex = url.indexOf('#');
  const rawPath = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : url.slice(hashIndex);
  let decoded = rawPath;
  try {
    decoded = decodeURI(rawPath);
  } catch {
    // Se conserva el texto original si no es una secuencia válida.
  }
  const target = rawPath === '' ? fromFile : path.resolve(path.dirname(fromFile), decoded);
  return { target, hash, exists: rawPath === '' || existsSync(target) };
}

/** Enlaces que no son rutas relativas de archivo (URL absolutas, anclas, rutas del sitio). */
export const NOT_A_FILE_LINK = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/)/i;
