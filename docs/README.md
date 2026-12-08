# Sitio de documentación de KDataGrid — mantenimiento

Este directorio es el workspace privado `kdatagrid-docs`: el manual para quienes usan KDataGrid, sus
ejemplos ejecutables, el configurador «Probar la grilla» y las versiones en texto para asistentes.
El [contrato del manual](../engineering/specs/16-documentation.md), la [arquitectura](../engineering/ARCHITECTURE.md) y los [recorridos de verificación](../engineering/checks/manual.md) se mantienen fuera del sitio.

## Requisitos y herramientas

- Node.js 18.20.8, 20.3 o posterior, o 22 o posterior, y npm 9 o posterior (lo pide Astro 5).
- Generador: Astro 5 con Starlight, React para los visores de ejemplos y Pagefind para la búsqueda.
  Las versiones exactas están en `package.json` y en el lockfile de la raíz.
- El sitio no envía telemetría ni consulta versiones nuevas (`astro.config.mjs`), y la barra de
  desarrollo de Astro está desactivada.

## Comandos

Desde la raíz del repositorio:

```sh
npm ci              # instala bibliotecas y sitio con el lockfile común
npm run docs        # prepara y abre el manual completo con búsqueda
npm run dev         # desarrollo con actualización en vivo desde packages/*/src
npm run typecheck   # bibliotecas, ejemplos y código del sitio
npm run build       # compila core y adaptador, construye docs/dist y corre los controles
npm run preview     # sirve docs/dist
npm run check:docs  # sólo los controles, sobre un docs/dist ya construido
npm run dist        # prepara ambos paquetes y construye el manual con esas descargas
```

Los servidores abren el navegador en http://localhost:5173/ o en el puerto disponible que indique la terminal. Definí `KDG_DOCS_OPEN=0` para evitar la apertura automática.

`npm run docs` ejecuta la compilación y, si pasa los controles, sirve `docs/dist/` con el índice de búsqueda. Para volver a abrir esa misma salida usá `npm run preview`. También podés alojarla en cualquier servidor de archivos estáticos. En desarrollo, el encabezado ofrece un acceso directo a la referencia de API.

Las guías de inicio y sus versiones Markdown muestran primero cómo instalar y actualizar desde la etiqueta de GitHub. Como alternativa, sirven los archivos de la distribución de la raíz en `/paquetes/`. Al desarrollar, los ejemplos leen el código fuente y las descargas conservan la última compilación preparada.

El [generador de comandos](../scripts/installation.mjs) define el repositorio y arma las rutas para el README y el manual. Si cambia la ubicación, actualizala ahí y regenerá la distribución. La compilación comprueba las rutas sin acceder a GitHub. Las URL empiezan a funcionar al subir la etiqueta con los paquetes. Seguí la [guía de publicación](../engineering/RELEASING.md) para verificar la entrega.

## Qué hay en `src/`

| Ruta | Contenido |
|---|---|
| `content/docs/` | Las páginas del manual (MDX): `inicio/`, `guias/`, `estilos/`, `extensiones/`, `referencia/`, `diagnostico/`, portada, ejemplos y ayuda para asistentes. |
| `examples/` | Las fuentes ejecutables. `catalog.ts` es el único registro de ejemplos; cada entrada es una variante (Vanilla o React) y las tareas compartidas se nombran entre sí con `pair`. `themes/` tiene los temas de ejemplo. |
| `components/` | `Example` (ejemplo en una guía, con selector Vanilla / React y «Ver código»), `CodeViewer`, `Source`, `Signature`, `ExampleHost` (visor) y `configurator/`. |
| `pages/` | Vista dedicada (`sandbox/[id]`), `probar`, `buscar`, fuentes y los recursos en texto: `[...slug].md`, `ejemplos/[id].md`, `fuentes/[...path].md` y `llms.txt`. |
| `lib/` | Lectura de fuentes y regiones, modelo de la API pública, conversión a Markdown, rutas, validación del catálogo y textos para agentes. |
| `shell/` | Envoltorio del sitio sobre `kdatagrid-core`: publica `window.kdgDemo.grid` en las vistas que lo declaran. |
| `scripts/check-docs.mjs` | Controles sobre el sitio construido. |

## Reglas para agregar o cambiar contenido

- **Una fuente por ejemplo e integración.** El código que se muestra se lee de `src/examples` en cada
  build: los fragmentos (`<Source file region>`), «Ver código», las páginas de fuentes y los Markdown.
  Para mostrar una parte de un archivo, marcala con `// #region nombre` y `// #endregion nombre`.
- **Un ejemplo nuevo** es un módulo en `src/examples` y una entrada en `catalog.ts`. `dom`: exporta
  `(container) => cleanup`. Si su montaje falla antes de devolver esa función, libera lo que ya creó:
  el visor no tiene cómo destruir una grilla que el ejemplo no le entregó. Los ejemplos anotan cada
  liberación en una lista y la recorren al desmontar o en el `catch` del montaje. La de una grilla se
  anota **antes** de crearla (`let api; cleanups.push(() => api?.destroy()); api = createGrid(...)`),
  para que no quede ningún paso entre que la grilla existe y que el ejemplo sabe destruirla; un ejemplo
  que crea varias en un bucle las guarda en una lista ya anotada, en la misma expresión que las crea.
  Lo demás se anota apenas se adquiere. `react`: exporta un componente. El primer
  archivo de `files` es el que se
  monta y el que «Ver código» abre primero. Si la tarea existe en las dos integraciones, las dos
  entradas llevan el mismo `title` y se nombran con `pair`. `files` incluye todo archivo de
  `src/examples` que el ejemplo importa, directa o indirectamente: el build se detiene si falta uno.
  Importá desde el archivo que define lo que usás, no desde un módulo que reexporta.
- **Una demo que dibuja su propia página** (`fullPage`: encabezado, controles y una grilla que ocupa
  el resto) declara `demos/page.css` en `css` y en `files`. Esa hoja tiene el layout de la página y se
  carga donde corra la demo. La altura la pone quien la aloja: la ventana en la vista dedicada, una
  altura fija del cuerpo dentro de una guía (`styles/site.css`) y en la vista apilada
  (`styles/sandbox.css`). Después de agregar un archivo a `src/examples` con el servidor de desarrollo
  abierto, reinicialo si el ejemplo dice que la hoja o el módulo no existe.
- **Claro y oscuro.** El manual y las vistas dedicadas declaran `color-scheme` según el tema elegido
  (Starlight en el manual; `styles/sandbox.css` y el script de `pages/sandbox/[id].astro` en la vista
  dedicada, con el mismo dato del navegador). La grilla sigue `color-scheme`, así que toda grilla sin
  tema propio sigue el tema del manual: un ejemplo no lleva código para esto. Los colores propios de un ejemplo
  se escriben con `light-dark(claro, oscuro)`; los de una regla `rowStyle` o `cellStyle`, con una
  variable CSS. Una clase que cambia una propiedad que la grilla ya define en esa parte nombra
  también la parte (`.kdg-cell.mi-clase`), para pesar más que la hoja de la grilla.
- **Un tema de ejemplo** es una hoja en `examples/themes/` con las variables de paleta escritas con
  `light-dark()` y una entrada en `themes/index.ts`. La lista alimenta la galería de temas y «Probar
  la grilla»; la hoja se suma además a `THEME_FILES` en `catalog.ts` y a los `import` de
  `styles/theme-gallery-vanilla.ts`, `styles/ThemeGalleryReact.tsx` y
  `components/configurator/Configurator.tsx`. Dos hojas de `themes/` sólo se muestran y el visor no
  las carga, porque sus reglas valdrían para toda la página: `claro-oscuro-por-selector.css` (la
  alternativa de la guía) y `esquema-de-color.css` (la declaración de `color-scheme` que «Probar la
  grilla» entrega con un tema).
- **El borde que se arrastra.** La grilla resalta `.kdg-resize-handle` con el color de acento
  mientras el puntero está encima o se arrastra. Un tema o un ejemplo que quita la línea vertical de
  los encabezados le pone además a esa franja una marca de fondo, centrada (`background` sobre
  `.kdg-resize-handle`); para cambiar u ocultar el resaltado declara `--kdg-current-accent-color`
  sobre la misma clase. Ningún tema ni ejemplo selecciona pseudoelementos de la franja ni supone su
  ancho. La guía que lo explica es
  `estilos/encabezados-bordes-y-densidad.mdx`.
- **Demos con muchas filas.** `examples/demos/performance/` es la demo de rendimiento: un dataset por
  índice de 100.000, 1.000.000 o 10.000.000 de filas y un panel con el tiempo de cada operación. La
  explica `guias/rendimiento.mdx`, que cita valores medidos con su entorno y su fecha: al cambiar la
  demo o el core, volvé a medir antes de tocar esos números.
- **Recursos para un agente.** `lib/agent.ts` tiene los textos que se copian en `asistentes.mdx`
  (componente `AgentPrompt`, que pone la dirección real del sitio en el navegador) y las indicaciones
  de recorrido que abren `/llms.txt`. Cada recurso en texto termina con un enlace al índice
  (`lib/markdown.ts`) y cada página lo declara con `<link rel="alternate" type="text/markdown">`
  (`components/overrides/Head.astro`). Todo recurso en texto tiene que alcanzarse desde `/llms.txt`
  siguiendo enlaces, sin pasar por una página HTML.
- **Una página** usa sólo los componentes que la conversión a Markdown conoce (`src/lib/markdown.ts`):
  `Example`, `Source`, `Signature`, `ApiIndex`, `Gallery`, `ColumnPrecedence`, `InstallCommands`,
  `HomeActions`, `AgentPrompt`. Un componente desconocido detiene el build.
- **Enlaces** entre páginas y a fuentes: rutas relativas de archivo (`../guias/columnas.mdx`), que
  funcionan al leer el repositorio y se convierten en rutas del sitio. Un enlace a un archivo que el
  sitio no publica, como un registro del proyecto, detiene el build.
- **Referencia.** Cada export y cada miembro público necesita un `<Signature of="...">` seguido de su
  explicación. La firma sale de las declaraciones; el control falla si falta una entrada, si una
  entrada nombra algo que no existe o si no tiene explicación.
- **Redacción.** El manual es para quien usa la biblioteca: sin secciones de especificación, pendientes
  ni nombres de las herramientas del sitio. `check-docs` rechaza `§` e identificadores `KDG-` en el
  contenido.

## Captura de la portada

Después de `npm run build`, ejecutá `node docs/scripts/capture-projects.mjs` desde la raíz para renovar
la imagen del README. Requiere Playwright y Chromium en el entorno de prueba. Podés elegir Chrome
con `CHROME_CHANNEL=chrome`. Para revisar una candidata, pasale como argumento otra ruta de salida PNG.

El script abre el ejemplo de proyectos del manual compilado, comprueba que haya filas de distintas
alturas y verifica que las vistas clara y oscura compartan la geometría, el orden y la selección.
Después las superpone con un corte diagonal. Si cambiás
los datos, las columnas o el tema, revisá que los textos sigan legibles y que las barras y etiquetas
coincidan a ambos lados de la diagonal.

## Constructor de temas

La herramienta vive en `src/pages/constructor.astro` y `src/components/theme-builder/`.
Su [guía de uso](src/content/docs/estilos/constructor.mdx) se publica con el manual.
La página recibe las mismas hojas del catálogo que «Probar la grilla». El lector de
plantillas en `presets.ts` reconoce las reglas de esas hojas. Si agregás una técnica de
CSS a un ejemplo, comprobá que el modelo editable pueda representarla. La importación
del usuario sólo admite proyectos JSON validados.

La vista previa y la descarga usan el mismo generador. Las simulaciones de interacción
y la elección del esquema de prueba se aplican aparte. Al cambiar la presentación del
paquete revisá los valores iniciales de `model.ts` y las reglas de dibujo señaladas en
`css.ts`. Si cambia el formato de proyecto, revisá la lectura de borradores guardados.

Con el manual servido, ejecutá `node scripts/check-theme-builder.mjs http://localhost:5173`
desde esta carpeta. Para esta comprobación opcional necesitás Playwright y Chromium en el
entorno de prueba. Podés indicar Chrome instalado con `CHROME_CHANNEL=chrome`. La prueba
compara estilos calculados en los dos esquemas y recorre edición, historial y exportación.

## Qué controla `npm run build`

1. Enlaces internos y anclas de todas las páginas.
2. Recursos en texto (`*.md`, `llms.txt`): sin componentes ni imports sin expandir y con enlaces que
   resuelven.
3. Inventario de la API contra `packages/*/dist/index.d.ts` y explicación de cada entrada.
4. Catálogo de ejemplos: archivos, exports, pares y que cada ejemplo liste los archivos que importa.
5. Comandos de instalación y enlaces de descarga del README, HTML y Markdown para la misma entrega. Igualdad binaria de las descargas con la distribución.
6. Contenido sin referencias a registros del proyecto y presencia de los archivos de entrada de Pagefind.

## Demos anteriores y verificación

Los doce accesos `/#vanilla-base`, `/#react-dynamic-content`... redirigen a `/sandbox/<id>/`. Las
vistas con `exposesGrid` en el catálogo publican la grilla en `window.kdgDemo.grid` para los scripts de
verificación. El catálogo de ejemplos y las redirecciones del sitio identifican cada destino.

`/sandbox/react-dynamic-content/` es el escenario de referencia de rendimiento: 100.000 productos,
cuarto modo (animación CSS de altura) y Ctrl+End. La medición de referencia usa 477 px de área útil y
seis filas montadas; esta vista los da con la ventana a 1366 × 705 (a 1366 × 768 da 540 px y siete
filas). Las condiciones completas, los recorridos de verificación y sus resultados están en el
[catálogo de verificación](../engineering/TESTING.md).
