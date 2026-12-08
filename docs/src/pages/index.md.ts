// Versión Markdown de la portada: /index.md.
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import { DOCS_DIR } from '../lib/routes.mjs';
import { MARKDOWN_HEADERS, pageToMarkdown } from '../lib/markdown';

export const GET: APIRoute = async () => {
  const page = await getEntry('docs', 'index');
  if (!page) throw new Error('No existe la portada del manual.');
  const markdown = pageToMarkdown(page.body ?? '', path.join(DOCS_DIR, page.filePath ?? ''), page.data.title, page.data.description);
  return new Response(markdown, { headers: MARKDOWN_HEADERS });
};
