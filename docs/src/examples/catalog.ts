/**
 * Catálogo de ejemplos ejecutables: el único registro que usan las guías
 * (`<Example id>`), la galería, las vistas dedicadas (`/sandbox/<id>/`), las
 * versiones Markdown y la compatibilidad con los hashes de las demos
 * anteriores. Las rutas de archivo son relativas a `docs/src/examples`.
 *
 * Cada entrada es una variante de una integración. Una tarea que existe en las
 * dos integraciones tiene dos entradas que se nombran entre sí con `pair`. El
 * build valida el catálogo (src/lib/catalog-check.ts): archivos, exports,
 * pares recíprocos y guías.
 */

export type Integration = 'vanilla' | 'react';

export type TaskId =
  | 'primeros-pasos'
  | 'columnas'
  | 'rendimiento'
  | 'seleccion'
  | 'renderers'
  | 'estilos'
  | 'extensiones'
  | 'persistencia'
  | 'navegacion'
  | 'api';

export interface ExampleEntry {
  /** Identificador estable: `/sandbox/<id>/`. Las demos históricas conservan su hash como id. */
  id: string;
  /** Título de la tarea, igual en las dos variantes de un par. */
  title: string;
  task: TaskId;
  integration: Integration;
  /** Qué muestra, en una o dos oraciones. */
  summary: string;
  /** Qué probar en esta variante: las instrucciones que acompañan a la grilla. */
  try: string;
  /** Módulo que monta el visor. */
  entry: string;
  /**
   * `dom`: el export es `(container: HTMLElement) => () => void`.
   * `react`: el export es un componente de React sin props.
   */
  host: 'dom' | 'react';
  exportName: string;
  /** Clase del contenedor que el visor entrega a un ejemplo `dom`. */
  containerClass?: string;
  /**
   * Archivo HTML cuya región `#region markup` es el marcado que recibe un
   * ejemplo `dom`: el visor lo inserta en el contenedor antes de montar.
   */
  markup?: string;
  /** Hojas de estilo que el visor carga antes de montar el ejemplo. */
  css?: string[];
  /** Fuentes del ejemplo. La primera es el archivo principal: el que «Ver código» abre primero. */
  files: string[];
  /** Id de la misma tarea en la otra integración. */
  pair?: string;
  /** Página del manual que explica el ejemplo (ruta del sitio, sin barras extremas). */
  guide?: string;
  /** El id es el hash con el que se abría la demo desde la raíz (`/#vanilla-base`). */
  legacy?: boolean;
  /** Dibuja su propia página (encabezado, controles y grilla a pantalla completa). */
  fullPage?: boolean;
  /** La vista dedicada publica `window.kdgDemo.grid` para diagnóstico (src/shell). */
  exposesGrid?: boolean;
}

export const TASKS: { id: TaskId; title: string; description: string }[] = [
  { id: 'primeros-pasos', title: 'Primeros pasos', description: 'Montar una grilla, darle altura, reaccionar a la selección y liberarla.' },
  { id: 'columnas', title: 'Columnas y catálogos grandes', description: 'Cien mil filas, otro esquema de columnas, visibilidad y tamaño.' },
  { id: 'rendimiento', title: 'Muchas filas y rendimiento', description: 'De cien mil a diez millones de filas, con el tiempo de cada operación medido en el navegador.' },
  { id: 'seleccion', title: 'Selección', description: 'Selección simple y múltiple, columna de checkbox y filas que cambian de lugar al ordenar.' },
  { id: 'renderers', title: 'Contenido de las celdas', description: 'Imágenes, enlaces, controles con estado, contenido que cambia de altura y texto especial.' },
  { id: 'estilos', title: 'Estilos y temas', description: 'Temas, densidad, reglas por fila y celda, foco, una grilla con estética Material, tema claro y oscuro y temas para copiar.' },
  { id: 'extensiones', title: 'Extensiones', description: 'Numerar filas, seleccionar con casillas, abrir fichas, marcar favoritos y sumar importes.' },
  { id: 'persistencia', title: 'Recordar selección y vista', description: 'Conservar la selección al recargar datos y guardar la disposición de las columnas.' },
  { id: 'navegacion', title: 'Área visible y alturas', description: 'Qué filas están visibles cuando una fila cambia de altura.' },
  { id: 'api', title: 'API y eventos', description: 'Una barra de herramientas propia, eventos con su causa y operaciones agrupadas.' },
];

const PRODUCTS = ['shared/productData.ts', 'shared/columns.ts', 'shared/random.ts'];
const EVENT_LOG = ['shared/eventLogData.ts', 'shared/eventLogColumns.ts'];
const DEMO_UI = 'demos/ui.ts';
// Layout de la página de una demo: lo usan las demos que dibujan su propia página.
const DEMO_PAGE = 'demos/page.css';
const STYLE_DATA = 'styles/products.ts';
const ACTION_FILES = [
  'extensions/catalogActions.ts', 'extensions/actionColumn.ts', 'extensions/subtotalColumn.ts',
  'extensions/actions.css', 'selection/catalog.ts',
];
const THEME_FILES = [
  'themes/tema-basico.css',
  'themes/tema-material.css',
  'themes/tema-moderno.css',
  'themes/tema-compacto.css',
  'themes/tema-arena.css',
  'themes/tema-contraste.css',
];

export const EXAMPLES: ExampleEntry[] = [
  // Primeros pasos -----------------------------------------------------------
  {
    id: 'primera-grilla-vanilla',
    title: 'Primera grilla',
    task: 'primeros-pasos',
    integration: 'vanilla',
    summary: 'Una grilla de productos creada con createGrid en un contenedor con altura, que informa la selección y se libera con destroy().',
    try: 'Hacé clic en una fila y después en otra con Ctrl o Cmd: el texto de abajo cuenta las filas seleccionadas. Ordená con un clic en un encabezado.',
    entry: 'first-grid/vanilla/src/grid.ts',
    host: 'dom',
    exportName: 'mountFirstGrid',
    markup: 'first-grid/vanilla/index.html',
    css: ['first-grid/vanilla/src/styles.css'],
    files: [
      'first-grid/vanilla/src/grid.ts',
      'first-grid/vanilla/src/main.ts',
      'first-grid/vanilla/index.html',
      'first-grid/vanilla/src/styles.css',
      'first-grid/vanilla/src/products.ts',
    ],
    pair: 'primera-grilla-react',
    guide: 'inicio/vanilla',
  },
  {
    id: 'primera-grilla-react',
    title: 'Primera grilla',
    task: 'primeros-pasos',
    integration: 'react',
    summary: 'El componente <KDataGrid> con datos tipados, un callback de selección y la API a mano con apiRef.',
    try: 'Seleccioná filas con clic, Ctrl o Shift: el texto cuenta las filas. «Ir al primero sin stock» usa la API para seleccionar una fila y llevarla al área visible.',
    entry: 'first-grid/react/src/App.tsx',
    host: 'react',
    exportName: 'App',
    css: ['first-grid/react/src/styles.css'],
    files: ['first-grid/react/src/App.tsx', 'first-grid/react/src/main.tsx', 'first-grid/react/src/styles.css', 'first-grid/react/src/products.ts'],
    pair: 'primera-grilla-vanilla',
    guide: 'inicio/react',
  },

  // Selección ----------------------------------------------------------------
  {
    id: 'seguir-filas-vanilla',
    title: 'Seguir productos seleccionados al ordenar',
    task: 'seleccion',
    integration: 'vanilla',
    summary: 'Dos productos seleccionados siguen seleccionados al ordenar por nombre, aunque cambien de posición.',
    try: 'Tildá dos productos, pulsá «Ordenar por nombre» y mirá la tabla de abajo: siguen seleccionados y su índice de vista cambió.',
    entry: 'selection/follow-rows-vanilla.ts',
    host: 'dom',
    exportName: 'mountFollowRows',
    containerClass: 'follow-rows',
    css: ['selection/follow-rows.css'],
    files: ['selection/follow-rows-vanilla.ts', 'selection/identity.ts', 'selection/catalog.ts', 'selection/follow-rows.css'],
    pair: 'seguir-filas-react',
    guide: 'guias/seguir-filas-al-ordenar',
  },
  {
    id: 'seguir-filas-react',
    title: 'Seguir productos seleccionados al ordenar',
    task: 'seleccion',
    integration: 'react',
    summary: 'La misma tarea con <KDataGrid> y onSelectionChange.',
    try: 'Tildá dos productos, pulsá «Ordenar por nombre» y mirá la tabla de abajo: siguen seleccionados y su índice de vista cambió.',
    entry: 'selection/FollowRowsReact.tsx',
    host: 'react',
    exportName: 'FollowRowsReact',
    css: ['selection/follow-rows.css'],
    files: ['selection/FollowRowsReact.tsx', 'selection/identity.ts', 'selection/catalog.ts', 'selection/follow-rows.css'],
    pair: 'seguir-filas-vanilla',
    guide: 'guias/seguir-filas-al-ordenar',
  },

  // Área visible ---------------------------------------------------------------
  {
    id: 'filas-retenidas',
    title: 'Una fila montada que ya no está a la vista',
    task: 'navegacion',
    integration: 'vanilla',
    summary: 'Cuando una fila crece, empuja a las de abajo: la última sigue montada pero isRowVisible responde false.',
    try: 'Pulsá «Hacer crecer la fila 1» y mirá el informe: la cantidad de filas en la página casi no cambia, pero varias pasan a estar fuera de vista.',
    entry: 'navigation/retained-rows.ts',
    host: 'dom',
    exportName: 'mountRetainedRows',
    css: ['navigation/retained-rows.css'],
    files: ['navigation/retained-rows.ts', 'navigation/retained-rows.css'],
    guide: 'guias/navegacion-y-geometria',
  },

  // Estilos y temas ------------------------------------------------------------
  {
    id: 'alcance-del-tema-vanilla',
    title: 'Un tema para una sola grilla',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Dos grillas en la misma página: la que recibe la clase tema-arena cambia colores, tipografía y superficie; la otra conserva el aspecto predeterminado.',
    try: 'Pasá el puntero, seleccioná y navegá con el teclado en las dos grillas: los estados usan los colores de cada una.',
    entry: 'styles/theme-scope-vanilla.ts',
    host: 'dom',
    exportName: 'mountThemeScope',
    css: ['themes/tema-arena.css', 'styles/theme-scope.css'],
    files: ['styles/theme-scope-vanilla.ts', 'themes/tema-arena.css', 'styles/theme-scope.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'alcance-del-tema-react',
    guide: 'estilos',
  },
  {
    id: 'alcance-del-tema-react',
    title: 'Un tema para una sola grilla',
    task: 'estilos',
    integration: 'react',
    summary: 'Las mismas dos grillas con <KDataGrid>: className="tema-arena" en una de ellas.',
    try: 'Pasá el puntero, seleccioná y navegá con el teclado en las dos grillas: los estados usan los colores de cada una.',
    entry: 'styles/ThemeScopeReact.tsx',
    host: 'react',
    exportName: 'ThemeScopeReact',
    css: ['themes/tema-arena.css', 'styles/theme-scope.css'],
    files: ['styles/ThemeScopeReact.tsx', 'themes/tema-arena.css', 'styles/theme-scope.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'alcance-del-tema-vanilla',
    guide: 'estilos',
  },
  {
    id: 'densidad-vanilla',
    title: 'Encabezados, bordes y densidad',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Encabezados en mayúsculas, separación entre filas sin líneas verticales y dos densidades. El ancho del contenedor cambia cómo se parte el texto largo.',
    try: 'Cambiá entre «Cómoda» y «Compacta» y achicá el ancho: las descripciones largas pasan a ocupar más líneas y las filas crecen.',
    entry: 'styles/density-vanilla.ts',
    host: 'dom',
    exportName: 'mountDensity',
    css: ['styles/density.css'],
    files: ['styles/density-vanilla.ts', 'styles/density.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'densidad-react',
    guide: 'estilos/encabezados-bordes-y-densidad',
  },
  {
    id: 'densidad-react',
    title: 'Encabezados, bordes y densidad',
    task: 'estilos',
    integration: 'react',
    summary: 'La misma hoja de estilos con <KDataGrid>; la densidad es una clase del contenedor.',
    try: 'Cambiá entre «Cómoda» y «Compacta» y achicá el ancho: las descripciones largas pasan a ocupar más líneas y las filas crecen.',
    entry: 'styles/DensityReact.tsx',
    host: 'react',
    exportName: 'DensityReact',
    css: ['styles/density.css'],
    files: ['styles/DensityReact.tsx', 'styles/density.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'densidad-vanilla',
    guide: 'estilos/encabezados-bordes-y-densidad',
  },
  {
    id: 'foco-exterior-vanilla',
    title: 'Selección, celda actual y foco de la grilla',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Dos grillas iguales: la de la derecha usa la clase foco-personalizado, que quita el contorno exterior de foco y conserva la celda actual y la selección.',
    try: 'Llegá con Tab a la primera grilla: aparece el contorno. Con Ctrl+Fin y Tab pasás a la segunda, que no lo dibuja; las flechas siguen moviendo la celda actual en las dos.',
    entry: 'styles/focus-vanilla.ts',
    host: 'dom',
    exportName: 'mountFocusRecipe',
    css: ['styles/focus.css'],
    files: ['styles/focus-vanilla.ts', 'styles/focus.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'foco-exterior-react',
    guide: 'estilos/seleccion-celda-actual-y-foco',
  },
  {
    id: 'foco-exterior-react',
    title: 'Selección, celda actual y foco de la grilla',
    task: 'estilos',
    integration: 'react',
    summary: 'Las mismas dos grillas con <KDataGrid>: className="foco-personalizado" en la de la derecha.',
    try: 'Llegá con Tab a la primera grilla: aparece el contorno. Con Ctrl+Fin y Tab pasás a la segunda, que no lo dibuja; las flechas siguen moviendo la celda actual en las dos.',
    entry: 'styles/FocusReact.tsx',
    host: 'react',
    exportName: 'FocusReact',
    css: ['styles/focus.css'],
    files: ['styles/FocusReact.tsx', 'styles/focus.css', 'styles/columns.ts', STYLE_DATA],
    pair: 'foco-exterior-vanilla',
    guide: 'estilos/seleccion-celda-actual-y-foco',
  },
  {
    id: 'proyectos-react',
    title: 'Proyectos con componentes React en claro y oscuro',
    task: 'estilos',
    integration: 'react',
    summary: 'Cada fila se ajusta a la descripción del proyecto. Las demás columnas muestran responsables, barras de progreso, estados e importes.',
    try: 'Arrastrá el borde derecho de Proyecto para ver cómo cambia la altura de cada fila. Seleccioná otra fila y alterná entre claro y oscuro.',
    entry: 'styles/ProjectsReact.tsx',
    host: 'react',
    exportName: 'ProjectsReact',
    css: ['themes/tema-moderno.css', 'styles/projects.css'],
    files: ['styles/ProjectsReact.tsx', 'styles/projects.css', 'themes/tema-moderno.css'],
    guide: 'estilos/temas-de-ejemplo',
  },
  {
    id: 'tema-material-vanilla',
    title: 'Grilla con estética Material',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Superficie elevada, tipografía, encabezados, filas separadas, densidad y estados de interacción de un tema Material, con un indicador de foco propio.',
    try: 'Ordená por Precio, seleccioná varias filas con Ctrl o Shift y recorré las celdas con las flechas después de llegar con Tab.',
    entry: 'styles/material-vanilla.ts',
    host: 'dom',
    exportName: 'mountMaterialGrid',
    css: ['themes/tema-material.css', 'styles/material.css'],
    files: ['styles/material-vanilla.ts', 'themes/tema-material.css', 'styles/material.css', 'styles/material-columns.ts', STYLE_DATA],
    pair: 'tema-material-react',
    guide: 'estilos/tema-material',
  },
  {
    id: 'tema-material-react',
    title: 'Grilla con estética Material',
    task: 'estilos',
    integration: 'react',
    summary: 'El mismo tema con <KDataGrid>: la clase tema-material va en className.',
    try: 'Ordená por Precio, seleccioná varias filas con Ctrl o Shift y recorré las celdas con las flechas después de llegar con Tab.',
    entry: 'styles/MaterialReact.tsx',
    host: 'react',
    exportName: 'MaterialReact',
    css: ['themes/tema-material.css', 'styles/material.css'],
    files: ['styles/MaterialReact.tsx', 'themes/tema-material.css', 'styles/material.css', 'styles/material-columns.ts', STYLE_DATA],
    pair: 'tema-material-vanilla',
    guide: 'estilos/tema-material',
  },
  {
    id: 'claro-oscuro-vanilla',
    title: 'Tema claro y tema oscuro de la aplicación',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Una aplicación con su propio selector de tema y dos grillas que lo siguen: una sin clase de tema y otra con los colores de la aplicación. El selector cambia un atributo; nadie llama a las grillas.',
    try: 'Seleccioná filas en las dos grillas y cambiá el tema de la aplicación: cambian los colores, el aviso de los productos sin stock y las casillas, y la selección se conserva.',
    entry: 'styles/color-scheme-vanilla.ts',
    host: 'dom',
    exportName: 'mountColorScheme',
    css: ['styles/color-scheme.css'],
    files: ['styles/color-scheme-vanilla.ts', 'styles/color-scheme.css', 'styles/color-scheme-columns.ts', STYLE_DATA],
    pair: 'claro-oscuro-react',
    guide: 'estilos/tema-claro-y-oscuro',
  },
  {
    id: 'claro-oscuro-react',
    title: 'Tema claro y tema oscuro de la aplicación',
    task: 'estilos',
    integration: 'react',
    summary: 'La misma aplicación con <KDataGrid>: el selector guarda la elección en el estado y la escribe en un atributo; las grillas no reciben ningún prop por el tema.',
    try: 'Seleccioná filas en las dos grillas y cambiá el tema de la aplicación: cambian los colores, el aviso de los productos sin stock y las casillas, y la selección se conserva.',
    entry: 'styles/ColorSchemeReact.tsx',
    host: 'react',
    exportName: 'ColorSchemeReact',
    css: ['styles/color-scheme.css'],
    files: ['styles/ColorSchemeReact.tsx', 'styles/color-scheme.css', 'styles/color-scheme-columns.ts', STYLE_DATA],
    pair: 'claro-oscuro-vanilla',
    guide: 'estilos/tema-claro-y-oscuro',
  },
  {
    id: 'temas-de-ejemplo-vanilla',
    title: 'Temas de ejemplo en claro y en oscuro',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Seis temas listos para copiar (Básico, Material, Moderno, Compacto, Arena y Alto contraste), cada uno a la vez en una región clara y en una oscura de la misma página.',
    try: 'Elegí un tema y compará las dos grillas: filas seleccionadas, celda actual, puntero y casillas. Con Vanilla, cambiar de tema crea las grillas de nuevo.',
    entry: 'styles/theme-gallery-vanilla.ts',
    host: 'dom',
    exportName: 'mountThemeGallery',
    css: [...THEME_FILES, 'styles/theme-gallery.css'],
    files: ['styles/theme-gallery-vanilla.ts', 'styles/theme-gallery.css', 'themes/index.ts', ...THEME_FILES, 'styles/columns.ts', STYLE_DATA],
    pair: 'temas-de-ejemplo-react',
    guide: 'estilos/temas-de-ejemplo',
  },
  {
    id: 'temas-de-ejemplo-react',
    title: 'Temas de ejemplo en claro y en oscuro',
    task: 'estilos',
    integration: 'react',
    summary: 'Los mismos seis temas con <KDataGrid>: cambiar de tema es cambiar el prop className en las mismas grillas.',
    try: 'Elegí un tema y compará las dos grillas: filas seleccionadas, celda actual, puntero y casillas. Con React, las grillas no se montan de nuevo.',
    entry: 'styles/ThemeGalleryReact.tsx',
    host: 'react',
    exportName: 'ThemeGalleryReact',
    css: [...THEME_FILES, 'styles/theme-gallery.css'],
    files: ['styles/ThemeGalleryReact.tsx', 'styles/theme-gallery.css', 'themes/index.ts', ...THEME_FILES, 'styles/columns.ts', STYLE_DATA],
    pair: 'temas-de-ejemplo-vanilla',
    guide: 'estilos/temas-de-ejemplo',
  },

  // Extensiones --------------------------------------------------------------
  {
    id: 'acciones-vanilla',
    title: 'Ficha, favoritos y subtotal de la selección',
    task: 'extensiones',
    integration: 'vanilla',
    summary: 'Tres columnas funcionales para consultar un registro, marcarlo por código y sumar los importes seleccionados.',
    try: 'Seleccioná dos productos, marcá otro como favorito y ordená por precio. Abrí una ficha sin perder la selección.',
    entry: 'extensions/actions-vanilla.ts',
    host: 'dom',
    exportName: 'mountActions',
    css: ['extensions/actions.css'],
    files: ['extensions/actions-vanilla.ts', ...ACTION_FILES],
    pair: 'acciones-react',
    guide: 'extensiones/acciones-y-subtotal',
  },
  {
    id: 'acciones-react',
    title: 'Ficha, favoritos y subtotal de la selección',
    task: 'extensiones',
    integration: 'react',
    summary: 'Las mismas columnas en React. El componente muestra la ficha y conserva las definiciones al actualizarla.',
    try: 'Seleccioná dos productos, marcá otro como favorito y ordená por precio. Abrí una ficha sin perder la selección.',
    entry: 'extensions/ActionsReact.tsx',
    host: 'react',
    exportName: 'ActionsReact',
    css: ['extensions/actions.css'],
    files: ['extensions/ActionsReact.tsx', ...ACTION_FILES],
    pair: 'acciones-vanilla',
    guide: 'extensiones/acciones-y-subtotal',
  },
  {
    id: 'numero-de-fila-vanilla',
    title: 'Columna «#» con el número de fila',
    task: 'extensiones',
    integration: 'vanilla',
    summary: 'Una columna que muestra la posición de cada fila en la vista, construida con una definición de extensión.',
    try: 'Ordená por nombre y desplazá la grilla: los números siguen la posición. Ocultá la columna, volvé a mostrarla y desmontá la grilla mirando los contadores.',
    entry: 'extensions/row-number-vanilla.ts',
    host: 'dom',
    exportName: 'mountRowNumbers',
    containerClass: 'row-number-demo',
    css: ['extensions/row-number.css'],
    files: ['extensions/row-number-vanilla.ts', 'extensions/rowNumberColumn.ts', 'extensions/lifecycleCounters.ts', 'extensions/row-number.css', 'selection/catalog.ts', 'selection/identity.ts'],
    pair: 'numero-de-fila-react',
    guide: 'extensiones/crear-una-extension',
  },
  {
    id: 'numero-de-fila-react',
    title: 'Columna «#» con el número de fila',
    task: 'extensiones',
    integration: 'react',
    summary: 'La misma definición compartida en las columnas de <KDataGrid>.',
    try: 'Ordená por nombre y desplazá la grilla: los números siguen la posición. Ocultá la columna, volvé a mostrarla y desmontá la grilla mirando los contadores.',
    entry: 'extensions/RowNumbersReact.tsx',
    host: 'react',
    exportName: 'RowNumbersReact',
    css: ['extensions/row-number.css'],
    files: ['extensions/RowNumbersReact.tsx', 'extensions/rowNumberColumn.ts', 'extensions/lifecycleCounters.ts', 'extensions/row-number.css', 'selection/catalog.ts', 'selection/identity.ts'],
    pair: 'numero-de-fila-vanilla',
    guide: 'extensiones/crear-una-extension',
  },

  // Recordar selección y vista ------------------------------------------------
  {
    id: 'seleccion-sin-codigo',
    title: 'Restaurar una selección sin códigos de producto',
    task: 'persistencia',
    integration: 'vanilla',
    summary: 'Guardar la selección en memoria y restaurarla mientras los datos son los mismos; al reemplazarlos, recuperar posiciones si se conoce su correspondencia.',
    try: 'Seleccioná filas, guardá, cambiá la selección y restaurá. Después recargá los datos: la selección guardada deja de valer y la variante por posiciones la recupera.',
    entry: 'recipes/selection-without-code-demo.ts',
    host: 'dom',
    exportName: 'mountSelectionWithoutCode',
    containerClass: 'recipe-demo',
    css: ['recipes/recipes.css'],
    files: ['recipes/selection-without-code-demo.ts', 'recipes/selection-without-code.ts', 'recipes/readings.ts', 'recipes/index-columns.ts', 'extensions/rowNumberColumn.ts', 'recipes/recipe-ui.ts', 'recipes/recipes.css'],
    pair: 'seleccion-sin-codigo-react',
    guide: 'extensiones/seleccion-sin-codigo',
  },
  {
    id: 'seleccion-sin-codigo-react',
    title: 'Restaurar una selección sin códigos de producto',
    task: 'persistencia',
    integration: 'react',
    summary: 'Las mismas funciones de captura y restauración conectadas con apiRef.',
    try: 'Seleccioná filas, guardá, cambiá la selección y restaurá. Después recargá los datos: la selección guardada deja de valer y la variante por posiciones la recupera.',
    entry: 'recipes/SelectionWithoutCodeReact.tsx',
    host: 'react',
    exportName: 'SelectionWithoutCodeReact',
    css: ['recipes/recipes.css'],
    files: ['recipes/SelectionWithoutCodeReact.tsx', 'recipes/selection-without-code.ts', 'recipes/readings.ts', 'recipes/index-columns.ts', 'recipes/recipes.css'],
    pair: 'seleccion-sin-codigo',
    guide: 'extensiones/seleccion-sin-codigo',
  },
  {
    id: 'seleccion-por-codigo',
    title: 'Conservar la selección por código de producto',
    task: 'persistencia',
    integration: 'vanilla',
    summary: 'Antes de reemplazar los datos se guardan los códigos seleccionados; después se buscan en los datos nuevos y se seleccionan con una sola operación.',
    try: 'Seleccioná algunos productos y elegí un reemplazo: reordenado, con productos menos, con un código repetido o vacío. El informe dice qué se recuperó y qué no.',
    entry: 'recipes/selection-by-code-demo.ts',
    host: 'dom',
    exportName: 'mountSelectionByCode',
    containerClass: 'recipe-demo',
    css: ['recipes/recipes.css'],
    files: ['recipes/selection-by-code-demo.ts', 'recipes/selection-by-code.ts', 'recipes/items.ts', 'recipes/index-columns.ts', 'recipes/recipe-ui.ts', 'recipes/recipes.css'],
    pair: 'seleccion-por-codigo-react',
    guide: 'extensiones/seleccion-por-codigo',
  },
  {
    id: 'seleccion-por-codigo-react',
    title: 'Conservar la selección por código de producto',
    task: 'persistencia',
    integration: 'react',
    summary: 'La misma receta con <KDataGrid>: los códigos se capturan antes de cambiar el prop dataset y se restauran en onDatasetChange.',
    try: 'Seleccioná algunos productos y elegí un reemplazo: reordenado, con productos menos, con un código repetido o vacío. El informe dice qué se recuperó y qué no.',
    entry: 'recipes/SelectionByCodeReact.tsx',
    host: 'react',
    exportName: 'SelectionByCodeReact',
    css: ['recipes/recipes.css'],
    files: ['recipes/SelectionByCodeReact.tsx', 'recipes/selection-by-code.ts', 'recipes/items.ts', 'recipes/index-columns.ts', 'recipes/recipes.css'],
    pair: 'seleccion-por-codigo',
    guide: 'extensiones/seleccion-por-codigo',
  },
  {
    id: 'vista-guardada-vanilla',
    title: 'Guardar y restaurar la vista',
    task: 'persistencia',
    integration: 'vanilla',
    summary: 'Ancho, orden y visibilidad de columnas, orden de filas y producto de arriba guardados en el navegador, con validación antes de aplicarlos.',
    try: 'Cambiá anchos, orden y visibilidad, ordená por una columna y desplazá. Guardá, recargá la página y restaurá. «Olvidar» borra lo guardado.',
    entry: 'recipes/view-state-demo.ts',
    host: 'dom',
    exportName: 'mountViewState',
    containerClass: 'recipe-demo',
    css: ['recipes/recipes.css'],
    files: ['recipes/view-state-demo.ts', 'recipes/view-state.ts', 'recipes/recipe-ui.ts', 'recipes/recipes.css', 'selection/catalog.ts'],
    pair: 'vista-guardada-react',
    guide: 'extensiones/guardar-y-restaurar-la-vista',
  },
  {
    id: 'vista-guardada-react',
    title: 'Guardar y restaurar la vista',
    task: 'persistencia',
    integration: 'react',
    summary: 'El mismo código de captura y restauración conectado con apiRef.',
    try: 'Cambiá anchos, orden y visibilidad, ordená por una columna y desplazá. Guardá, recargá la página y restaurá. «Olvidar» borra lo guardado.',
    entry: 'recipes/ViewStateReact.tsx',
    host: 'react',
    exportName: 'ViewStateReact',
    css: ['recipes/recipes.css'],
    files: ['recipes/ViewStateReact.tsx', 'recipes/view-state.ts', 'recipes/recipes.css', 'selection/catalog.ts'],
    pair: 'vista-guardada-vanilla',
    guide: 'extensiones/guardar-y-restaurar-la-vista',
  },

  // Rendimiento ----------------------------------------------------------------
  {
    id: 'rendimiento-vanilla',
    title: 'Hasta diez millones de filas',
    task: 'rendimiento',
    integration: 'vanilla',
    summary: 'Un dataset por índice de cien mil, un millón o diez millones de filas, con el tiempo de cada operación y la cantidad de filas que hay en la página.',
    try: 'Elegí diez millones de filas, andá al final y a una fila al azar, seleccioná todo y recorré el dataset de punta a punta: los tiempos no cambian con la cantidad. Ordená por importe: ese tiempo sí crece con las filas.',
    entry: 'demos/performance/performance-vanilla.ts',
    host: 'dom',
    exportName: 'mountPerformance',
    css: [DEMO_PAGE, 'demos/performance/performance.css'],
    files: ['demos/performance/performance-vanilla.ts', 'demos/performance/orders.ts', 'demos/performance/measure.ts', 'demos/performance/performance.css', DEMO_PAGE, DEMO_UI],
    pair: 'rendimiento-react',
    guide: 'guias/rendimiento',
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'rendimiento-react',
    title: 'Hasta diez millones de filas',
    task: 'rendimiento',
    integration: 'react',
    summary: 'El mismo dataset por índice en el prop dataset, con las operaciones por apiRef y los rótulos al día con los eventos de la grilla.',
    try: 'Elegí diez millones de filas, andá al final y a una fila al azar, seleccioná todo y recorré el dataset de punta a punta: los tiempos no cambian con la cantidad. Ordená por importe: ese tiempo sí crece con las filas.',
    entry: 'demos/performance/PerformanceReact.tsx',
    host: 'react',
    exportName: 'PerformanceReact',
    css: [DEMO_PAGE, 'demos/performance/performance.css'],
    files: ['demos/performance/PerformanceReact.tsx', 'demos/performance/orders.ts', 'demos/performance/measure.ts', 'demos/performance/performance.css', DEMO_PAGE],
    pair: 'rendimiento-vanilla',
    guide: 'guias/rendimiento',
    fullPage: true,
    exposesGrid: true,
  },

  // Demos de las versiones anteriores: cada id es el hash con el que se abrían -
  {
    id: 'vanilla-base',
    title: 'Catálogo de 100.000 productos',
    task: 'columnas',
    integration: 'vanilla',
    summary: 'Cambiar la cantidad de filas (incluso a cero), pasar a otro esquema de columnas y mostrar u ocultar columnas en la misma grilla.',
    try: 'Desplazá con la rueda o la barra, ordená, redimensioná y arrastrá encabezados. Cambiá la cantidad de filas y ocultá columnas: se conservan anchos y orden. Otro esquema crea una grilla nueva.',
    entry: 'demos/catalog/catalog-vanilla.ts',
    host: 'dom',
    exportName: 'mountCatalog',
    css: [DEMO_PAGE],
    files: ['demos/catalog/catalog-vanilla.ts', 'demos/catalog/datasets.ts', DEMO_PAGE, DEMO_UI, ...PRODUCTS, ...EVENT_LOG],
    pair: 'react-base',
    guide: 'guias/columnas',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-base',
    title: 'Catálogo de 100.000 productos',
    task: 'columnas',
    integration: 'react',
    summary: 'El prop dataset reemplaza los datos, otra key monta otro esquema y la visibilidad se cambia con apiRef.',
    try: 'Desplazá con la rueda o la barra, ordená, redimensioná y arrastrá encabezados. Cambiá la cantidad de filas y ocultá columnas: se conservan anchos y orden. Otro esquema monta otra grilla.',
    entry: 'demos/catalog/CatalogReact.tsx',
    host: 'react',
    exportName: 'CatalogReact',
    css: [DEMO_PAGE],
    files: ['demos/catalog/CatalogReact.tsx', 'demos/catalog/datasets.ts', DEMO_PAGE, ...PRODUCTS, ...EVENT_LOG],
    pair: 'vanilla-base',
    guide: 'guias/columnas',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'vanilla-showcase',
    title: 'Imágenes, enlaces y controles en las celdas',
    task: 'renderers',
    integration: 'vanilla',
    summary: 'Renderers incorporados de imagen y enlace, renderers propios para precio, stock y valoración, y un botón que conserva su cuenta mientras la fila sigue en la página.',
    try: 'Sumá clics en algunos contadores y desplazá un poco, cambiá un ancho u ocultá Stock: el valor se conserva mientras la fila siga en la página. Probá Enter con la celda actual en SKU.',
    entry: 'demos/renderers/renderers-vanilla.ts',
    host: 'dom',
    exportName: 'mountRenderers',
    css: [DEMO_PAGE],
    files: ['demos/renderers/renderers-vanilla.ts', 'demos/renderers/renderers.ts', 'demos/renderers/avatars.ts', DEMO_PAGE, DEMO_UI, ...PRODUCTS],
    pair: 'react-showcase',
    guide: 'guias/renderers',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-showcase',
    title: 'Imágenes, enlaces y controles en las celdas',
    task: 'renderers',
    integration: 'react',
    summary: 'Los mismos renderers incorporados y componentes de React con estado local, montados con reactRenderer.',
    try: 'Marcá algunos favoritos y desplazá un poco, cambiá un ancho u ocultá Stock: el estado se conserva mientras la fila siga en la página. Probá Enter con la celda actual en SKU.',
    entry: 'demos/renderers/RenderersReact.tsx',
    host: 'react',
    exportName: 'RenderersReact',
    css: [DEMO_PAGE],
    files: ['demos/renderers/RenderersReact.tsx', 'demos/renderers/renderers.ts', 'demos/renderers/avatars.ts', DEMO_PAGE, ...PRODUCTS],
    pair: 'vanilla-showcase',
    guide: 'guias/renderers',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'vanilla-styling',
    title: 'Tema, clases y reglas condicionales',
    task: 'estilos',
    integration: 'vanilla',
    summary: 'Un tema de la aplicación, una regla de fila para el stock bajo, estilos de celda fijos y calculados, encabezados con estilo propio y un umbral que cambia sin recrear la grilla.',
    try: 'Subí el umbral de stock: las filas que cumplen la regla cambian al llamar a api.styles.refresh(). Seleccioná una fila marcada y pasá el puntero: gana la selección. Cambiar el tema crea la grilla de nuevo.',
    entry: 'demos/styling/styling-vanilla.ts',
    host: 'dom',
    exportName: 'mountStyling',
    css: [DEMO_PAGE, 'demos/styling/styling.css'],
    files: ['demos/styling/styling-vanilla.ts', 'demos/styling/rules.ts', 'demos/styling/styling.css', DEMO_PAGE, DEMO_UI, ...PRODUCTS],
    pair: 'react-styling',
    guide: 'estilos/reglas-condicionales',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-styling',
    title: 'Tema, clases y reglas condicionales',
    task: 'estilos',
    integration: 'react',
    summary: 'Las mismas reglas con <KDataGrid>: className, style y rowClassName cambian sin montar otra grilla.',
    try: 'Subí el umbral de stock: la regla nueva se aplica al llamar a api.styles.refresh(). Cambiá el tema: el prop className se actualiza en la misma grilla.',
    entry: 'demos/styling/StylingReact.tsx',
    host: 'react',
    exportName: 'StylingReact',
    css: [DEMO_PAGE, 'demos/styling/styling.css'],
    files: ['demos/styling/StylingReact.tsx', 'demos/styling/rules.ts', 'demos/styling/styling.css', DEMO_PAGE, ...PRODUCTS],
    pair: 'vanilla-styling',
    guide: 'estilos/reglas-condicionales',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'vanilla-selection',
    title: 'Selección y columna de checkbox',
    task: 'seleccion',
    integration: 'vanilla',
    summary: 'Columna de checkbox con casilla de encabezado, columna «#», selección simple o múltiple y una vista de checkbox propia.',
    try: 'Usá clic, Ctrl y Shift, y Space o Shift+Space con la celda actual en la columna de checkbox. Cambiá a selección simple o a la vista con interruptores: la grilla se crea de nuevo.',
    entry: 'demos/selection/selection-vanilla.ts',
    host: 'dom',
    exportName: 'mountSelection',
    css: [DEMO_PAGE, 'demos/selection/selection.css'],
    files: ['demos/selection/selection-vanilla.ts', 'demos/selection/switchView.ts', 'demos/selection/selection.css', 'extensions/rowNumberColumn.ts', DEMO_PAGE, DEMO_UI, ...PRODUCTS],
    pair: 'react-selection',
    guide: 'extensiones/columna-de-checkbox',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-selection',
    title: 'Selección y columna de checkbox',
    task: 'seleccion',
    integration: 'react',
    summary: 'La misma configuración con <KDataGrid>; las opciones que se leen al crear la grilla cambian su key.',
    try: 'Usá clic, Ctrl y Shift, y Space o Shift+Space con la celda actual en la columna de checkbox. Cambiá a selección simple o a la vista con interruptores: se monta otra grilla.',
    entry: 'demos/selection/SelectionReact.tsx',
    host: 'react',
    exportName: 'SelectionReact',
    css: [DEMO_PAGE, 'demos/selection/selection.css'],
    files: ['demos/selection/SelectionReact.tsx', 'demos/selection/switchView.ts', 'demos/selection/selection.css', 'extensions/rowNumberColumn.ts', DEMO_PAGE, ...PRODUCTS],
    pair: 'vanilla-selection',
    guide: 'extensiones/columna-de-checkbox',
    legacy: true,
    fullPage: true,
  },
  {
    id: 'vanilla-api',
    title: 'Barra de herramientas y eventos',
    task: 'api',
    integration: 'vanilla',
    summary: 'Una barra propia que usa GridApi, un registro de eventos con su causa, un menú contextual para ocultar columnas y operaciones agrupadas con batch.',
    try: 'Usá la barra y la grilla y mirá el registro: cada evento dice si lo causó el puntero, el teclado o la API. Con clic derecho en un encabezado se oculta su columna.',
    entry: 'demos/api/toolbar-vanilla.ts',
    host: 'dom',
    exportName: 'mountToolbar',
    css: [DEMO_PAGE, 'demos/api/toolbar.css'],
    files: ['demos/api/toolbar-vanilla.ts', 'demos/api/actions.ts', 'demos/api/eventLog.ts', 'demos/api/toolbar.css', DEMO_PAGE, DEMO_UI, ...PRODUCTS],
    pair: 'react-api',
    guide: 'guias/api-y-eventos',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-api',
    title: 'Barra de herramientas y eventos',
    task: 'api',
    integration: 'react',
    summary: 'Los eventos como props on<Evento>, apiRef para la barra y una celda con estado que no se vuelve a montar al usar la barra.',
    try: 'Usá la barra y la grilla y mirá el registro: cada evento dice si lo causó el puntero, el teclado o la API. Con clic derecho en un encabezado se oculta su columna.',
    entry: 'demos/api/ToolbarReact.tsx',
    host: 'react',
    exportName: 'ToolbarReact',
    css: [DEMO_PAGE, 'demos/api/toolbar.css'],
    files: ['demos/api/ToolbarReact.tsx', 'demos/api/actions.ts', 'demos/api/eventLog.ts', 'demos/api/toolbar.css', DEMO_PAGE, ...PRODUCTS],
    pair: 'vanilla-api',
    guide: 'guias/api-y-eventos',
    legacy: true,
    fullPage: true,
    exposesGrid: true,
  },
  {
    id: 'react-dynamic-content',
    title: 'Contenido que cambia de altura',
    task: 'renderers',
    integration: 'react',
    summary: 'Componentes de React que crecen con temporizadores, una animación CSS de altura, carga asíncrona e imágenes remotas de tamaño variable.',
    try: 'Elegí un modo y desplazá: la grilla acomoda las filas a la altura que van tomando. Con Ctrl+Fin vas al final de la lista mientras las filas siguen cambiando.',
    entry: 'demos/dynamic/DynamicContentReact.tsx',
    host: 'react',
    exportName: 'DynamicContentReact',
    css: [DEMO_PAGE, 'demos/dynamic/dynamic.css'],
    files: ['demos/dynamic/DynamicContentReact.tsx', 'demos/dynamic/dynamic.css', 'demos/renderers/avatars.ts', DEMO_PAGE, ...PRODUCTS],
    guide: 'guias/navegacion-y-geometria',
    legacy: true,
    fullPage: true,
  },
  {
    id: 'react-weird-data',
    title: 'Texto especial, HTML literal y escritura de derecha a izquierda',
    task: 'renderers',
    integration: 'react',
    summary: 'Treinta filas con HTML que se muestra como texto, símbolos, saltos de línea y escritura de derecha a izquierda.',
    try: 'Leé la columna de texto: el HTML aparece literal, sin ejecutarse. Redimensioná la columna para ver cómo se parten las líneas.',
    entry: 'demos/special-text/SpecialTextReact.tsx',
    host: 'react',
    exportName: 'SpecialTextReact',
    css: [DEMO_PAGE],
    files: ['demos/special-text/SpecialTextReact.tsx', 'demos/special-text/specialText.ts', DEMO_PAGE],
    guide: 'guias/renderers',
    legacy: true,
    fullPage: true,
  },
];

/** Hashes de la raíz que abren una demo (compatibilidad con las rutas anteriores). */
export const LEGACY_HASHES: readonly string[] = EXAMPLES.filter((example) => example.legacy).map((example) => example.id);

export function findExample(id: string): ExampleEntry | undefined {
  return EXAMPLES.find((example) => example.id === id);
}

export function getExample(id: string, usedIn = 'el sitio'): ExampleEntry {
  const example = findExample(id);
  if (!example) throw new Error(`Ejemplo inexistente "${id}" referenciado en ${usedIn}.`);
  return example;
}

/** Las variantes de una tarea: la entrada y, si existe, su par, con Vanilla primero. */
export function variantsOf(entry: ExampleEntry): ExampleEntry[] {
  const pair = entry.pair ? findExample(entry.pair) : undefined;
  const variants = pair ? [entry, pair] : [entry];
  return variants.sort((a, b) => (a.integration === b.integration ? 0 : a.integration === 'vanilla' ? -1 : 1));
}

export const INTEGRATION_LABEL: Record<Integration, string> = { vanilla: 'Vanilla', react: 'React' };
