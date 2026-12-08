// Índice para asistentes (convención llms.txt): qué es KDataGrid, a qué
// versiones corresponde esta documentación y enlaces directos a las versiones
// Markdown de las guías, la referencia y los ejemplos. Se arma en el build con
// las páginas del manual y el catálogo: no hay una lista paralela.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { EXAMPLES, INTEGRATION_LABEL, variantsOf } from '../examples/catalog';
import { REPO_DIR } from '../lib/routes.mjs';
import { inlineText } from '../lib/markdown';
import { AGENT_NAVIGATION } from '../lib/agent';

const SECTIONS: { directory: string; title: string; note?: string }[] = [
  { directory: 'inicio', title: 'Empezar', note: 'Instalar el paquete en una aplicación propia y montar la primera grilla.' },
  { directory: 'guias', title: 'Guías por tarea' },
  { directory: 'estilos', title: 'Estilos y temas' },
  { directory: 'extensiones', title: 'Extensiones y recetas' },
  { directory: 'referencia', title: 'Referencia de la API', note: 'Una entrada por export y por miembro público, con su firma.' },
];

function version(packageName: string): string {
  const file = path.join(REPO_DIR, 'packages', packageName, 'package.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

function revision(): string | null {
  try {
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() !== '';
    return dirty ? `${commit}, con cambios sin confirmar` : commit;
  } catch {
    return null; // Copia sin historial de Git.
  }
}

export const GET: APIRoute = async () => {
  const pages = await getCollection('docs', (page) => page.id !== '404');
  const order = (page: (typeof pages)[number]): number => page.data.sidebar?.order ?? 1000;
  const link = (page: (typeof pages)[number]): string => {
    const url = page.id === 'index' ? '/index.md' : `/${page.id}.md`;
    return `- [${page.data.title}](${url})${page.data.description ? `: ${inlineText(page.data.description)}` : ''}`;
  };
  const coreVersion = version('kdatagrid-core');
  const reactVersion = version('kdatagrid-react');
  const repository = revision();

  const lines = [
    '# KDataGrid',
    '',
    `> Grilla para aplicaciones web que muestra datasets grandes con acceso por índice: virtualiza filas, ordena, selecciona, navega con teclado y se adapta con renderers, estilos y extensiones. Esta documentación corresponde a kdatagrid-core ${coreVersion} (Vanilla: TypeScript o JavaScript sin framework) y kdatagrid-react ${reactVersion} (componente \`<KDataGrid>\` para React 18 o posterior)${repository ? `, revisión ${repository} del repositorio` : ''}.`,
    '',
    'Elegí la integración antes de leer: con Vanilla se usa `createGrid(contenedor, opciones)` de `kdatagrid-core` y la `GridApi` que devuelve; con React se usa `<KDataGrid>` de `kdatagrid-react`, que recibe las mismas opciones como props, los eventos como props `on<Evento>` y entrega la `GridApi` con `apiRef`. Los tipos, renderers y extensiones son los mismos en las dos. Cada enlace lleva a la versión en texto de una página; la misma dirección sin `.md` (`/guias/columnas/`) es la página con ejemplos ejecutables.',
    '',
    'Cómo recorrer este manual:',
    '',
    ...AGENT_NAVIGATION.map((item) => `- ${item}`),
    '',
  ];

  for (const section of SECTIONS) {
    const items = pages
      .filter((page) => page.id.startsWith(`${section.directory}/`) || page.id === section.directory)
      .sort((a, b) => order(a) - order(b) || a.data.title.localeCompare(b.data.title, 'es'));
    if (items.length === 0) continue;
    lines.push(`## ${section.title}`, '');
    if (section.note) lines.push(section.note, '');
    lines.push(...items.map(link), '');
  }

  lines.push('## Ejemplos', '', 'Cada ejemplo incluye todos sus archivos. Las tareas que existen en las dos integraciones tienen un archivo por integración.', '');
  for (const example of EXAMPLES.filter((item) => !item.pair || item.integration === 'vanilla')) {
    const variants = variantsOf(example)
      .map((variant) => `[${INTEGRATION_LABEL[variant.integration]}](/ejemplos/${variant.id}.md)`)
      .join(' · ');
    lines.push(`- ${example.title}: ${inlineText(example.summary)} ${variants}`);
  }
  lines.push('');

  const optional = pages.filter((page) => page.id === 'index' || page.id.startsWith('diagnostico/') || page.id === 'asistentes');
  lines.push('## Optional', '', ...optional.sort((a, b) => order(a) - order(b)).map(link), '');

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
