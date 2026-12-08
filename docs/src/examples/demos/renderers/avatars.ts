/**
 * Fotos de ejemplo para las columnas de imagen. Vienen de un servicio público
 * de avatares (testingbot.com), sin clave: la dirección sólo lleva un
 * identificador inventado del producto. El servicio devuelve fotos distintas
 * por tamaño pedido, así que el tamaño se varía según el identificador y la
 * imagen se muestra siempre con el ancho y el alto de la celda.
 *
 * Si la red no está disponible, la imagen no carga y el resto de la grilla
 * sigue funcionando.
 */
const SIZE_VARIATIONS = 500;

/** Número estable para un texto: el mismo identificador da siempre el mismo resultado. */
export function deterministicHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return hash;
}

export function avatarUrl(identifier: string, displaySize = 40): string {
  const requestedSize = displaySize + (deterministicHash(identifier) % SIZE_VARIATIONS);
  return `https://testingbot.com/free-online-tools/random-avatar/${requestedSize}?u=${encodeURIComponent(identifier)}`;
}
