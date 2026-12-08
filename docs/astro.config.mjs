// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import { remarkRepoLinks } from './src/plugins/remark-repo-links.mjs';

// El sitio no envía telemetría ni consulta si hay versiones nuevas de Astro:
// construirlo o servirlo no sale del entorno local.
process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

// En `astro dev` los ejemplos importan las bibliotecas desde sus fuentes, así
// que editar `packages/*/src` se refleja sin compilarlas. `astro build` usa las
// entradas compiladas (`dist/`), las mismas que resolvería un consumidor:
// `npm run build` en la raíz compila las bibliotecas antes que este sitio.
const isDev = process.argv.includes('dev');
const library = (path) => fileURLToPath(new URL(`../packages/${path}`, import.meta.url));
const local = (path) => fileURLToPath(new URL(path, import.meta.url));
// Hojas de src/examples, salvo la del layout de la vista dedicada (shell.css).
const EXAMPLE_STYLESHEET = /[\/]src[\/]examples[\/](?!demos[\/]shell\.css).*\.css$/;

export default defineConfig({
  server: { port: 5173, open: process.env.KDG_DOCS_OPEN !== '0' },
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: {
    remarkPlugins: [remarkRepoLinks],
  },
  // Direcciones de la emisión anterior del manual que cambiaron de lugar.
  redirects: {
    '/conceptos/modelo-mental': '/guias/modelo-mental/',
    '/conceptos/estado-y-alcance': '/',
    '/guias/estilos': '/estilos/',
  },
  vite: {
    build: {
      rollupOptions: {
        output: {
          // Las hojas de estilo de los ejemplos van juntas en un solo archivo.
          // Cada ejemplo importa la suya desde su código y el visor la carga al
          // ejecutarlo: separadas son tan chicas que el build las incrustaría
          // en las páginas y quitaría el archivo que el ejemplo necesita.
          manualChunks: (id) => (EXAMPLE_STYLESHEET.test(id) ? 'ejemplos' : undefined),
        },
      },
    },
    resolve: {
      alias: {
        // Los ejemplos importan `kdatagrid-core` como cualquier aplicación. El
        // sitio lo resuelve a un envoltorio del visor (src/shell) que reexporta
        // el paquete sin cambios y publica la instancia para diagnóstico en las
        // vistas que lo declaran. `kdg-core-real` es el paquete en sí.
        'kdatagrid-core': local('./src/shell/kdatagrid-core.ts'),
        'kdg-core-real': isDev ? library('kdatagrid-core/src/index.ts') : library('kdatagrid-core/dist/index.js'),
        ...(isDev ? { 'kdatagrid-react': library('kdatagrid-react/src/index.tsx') } : {}),
      },
    },
  },
  integrations: [
    starlight({
      title: 'KDataGrid',
      description:
        'Manual, referencia y ejemplos de KDataGrid, una grilla para aplicaciones web con datos accesibles por índice, en Vanilla o con React.',
      defaultLocale: 'root',
      locales: { root: { label: 'Español', lang: 'es' } },
      customCss: ['./src/styles/site.css'],
      components: {
        Search: './src/components/overrides/Search.astro',
        PageTitle: './src/components/overrides/PageTitle.astro',
        Head: './src/components/overrides/Head.astro',
      },
      sidebar: [
        { label: 'Portada', link: '/' },
        { label: 'Empezar', autogenerate: { directory: 'inicio' } },
        { label: 'Probar la grilla', link: '/probar/' },
        { label: 'Guías', autogenerate: { directory: 'guias' } },
        { label: 'Estilos y temas', autogenerate: { directory: 'estilos' } },
        { label: 'Extensiones y recetas', autogenerate: { directory: 'extensiones' } },
        { label: 'Referencia', autogenerate: { directory: 'referencia' } },
        { label: 'Ejemplos', link: '/galeria/' },
        { label: 'Diagnóstico', autogenerate: { directory: 'diagnostico' } },
        { label: 'Usar con un asistente', link: '/asistentes/' },
      ],
      lastUpdated: false,
      pagination: true,
    }),
    react(),
  ],
});
