/**
 * Dirección de la versión en texto de una página del manual, o `null` si no
 * tiene. Sólo las páginas con cuerpo propio la tienen: las armadas con
 * StarlightPage (búsqueda, fuentes, configurador) no.
 */
export function pageMarkdownUrl(entry: { id: string; body?: string }): string | null {
  const isContentPage = entry.id !== '404' && typeof entry.body === 'string' && entry.body.length > 0;
  if (!isContentPage) return null;
  return entry.id === '' || entry.id === 'index' ? '/index.md' : `/${entry.id}.md`;
}
