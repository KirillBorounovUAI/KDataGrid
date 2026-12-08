// Versión Markdown de cada fuente de ejemplo: /fuentes/first-grid/products.ts.md.
import type { APIRoute, GetStaticPaths } from 'astro';
import { SOURCE_FILES } from '../../lib/sources';
import { MARKDOWN_HEADERS, sourceToMarkdown } from '../../lib/markdown';

export const getStaticPaths = (() => SOURCE_FILES.map((file) => ({ params: { path: file } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => new Response(sourceToMarkdown(String(params.path)), { headers: MARKDOWN_HEADERS });
