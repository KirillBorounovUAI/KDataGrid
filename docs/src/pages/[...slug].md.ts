// Versión Markdown de cada página del manual: /guias/columnas.md.
import path from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { DOCS_DIR } from '../lib/routes.mjs';
import { MARKDOWN_HEADERS, pageToMarkdown } from '../lib/markdown';

export const getStaticPaths = (async () => {
  const pages = await getCollection('docs', (page) => page.id !== 'index' && page.id !== '404');
  return pages.map((page) => ({
    params: { slug: page.id },
    props: { body: page.body ?? '', file: path.join(DOCS_DIR, page.filePath ?? ''), title: page.data.title, description: page.data.description },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(pageToMarkdown(props.body, props.file, props.title, props.description), { headers: MARKDOWN_HEADERS });
