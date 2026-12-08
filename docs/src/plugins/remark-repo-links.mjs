// Convierte los enlaces relativos a archivos del checkout en rutas del sitio.
//
// El manual se escribe con enlaces de archivo (`../guias/seleccion.mdx`,
// `../../examples/first-grid/vanilla/grid.ts`) para que funcionen al leer las
// fuentes en el repositorio. En el sitio esos archivos son páginas: este plugin
// reescribe cada enlace a su ruta. Un enlace a un archivo inexistente, o a uno
// que el sitio no publica (por ejemplo, un registro del proyecto), detiene el
// build con la página y el destino.
import { visit } from './unist-visit.mjs';
import { htmlUrlForFile, NOT_A_FILE_LINK, resolveRelativeLink } from '../lib/routes.mjs';

export function remarkRepoLinks() {
  return (tree, file) => {
    const fromFile = file.path ?? file.history?.[0];
    if (!fromFile) return;

    visit(tree, (node) => {
      if ((node.type !== 'link' && node.type !== 'definition') || typeof node.url !== 'string') return;
      if (NOT_A_FILE_LINK.test(node.url)) return;

      const { target, hash, exists } = resolveRelativeLink(fromFile, node.url);
      const url = exists ? htmlUrlForFile(target, hash) : null;
      if (url !== null) {
        node.url = url;
        return;
      }
      const reason = exists ? 'el sitio no publica ese archivo' : 'el archivo no existe';
      throw new Error(`Enlace inválido en ${file.path}: "${node.url}" (${reason}).`);
    });
  };
}
