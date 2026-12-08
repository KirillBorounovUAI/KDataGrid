// Recorrido mínimo de un árbol unist (mdast), sin depender de paquetes
// transitivos del generador. El visitante puede devolver `[SKIP, índice]`
// para continuar desde `índice` sin descender en el nodo reemplazado.
export const SKIP = Symbol('skip');

export function visit(tree, visitor) {
  const walk = (node, index, parent) => {
    const result = visitor(node, index, parent);
    if (Array.isArray(result) && result[0] === SKIP) return result[1];
    if (Array.isArray(node.children)) {
      let i = 0;
      while (i < node.children.length) {
        const next = walk(node.children[i], i, node);
        i = typeof next === 'number' ? next : i + 1;
      }
    }
    return undefined;
  };
  walk(tree, undefined, undefined);
}
