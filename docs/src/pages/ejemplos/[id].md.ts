// Versión Markdown de cada ejemplo, con todos sus archivos: /ejemplos/<id>.md.
import type { APIRoute, GetStaticPaths } from 'astro';
import { EXAMPLES, getExample } from '../../examples/catalog';
import { validateCatalog } from '../../lib/catalog-check';
import { MARKDOWN_HEADERS, exampleToMarkdown } from '../../lib/markdown';

export const getStaticPaths = (() => {
  validateCatalog();
  return EXAMPLES.map((example) => ({ params: { id: example.id } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(exampleToMarkdown(getExample(String(params.id))), { headers: MARKDOWN_HEADERS });
