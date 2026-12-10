# KDataGrid

Grilla de datos para aplicaciones web. Funciona con TypeScript y el DOM directamente o mediante un componente React. Ambas integraciones comparten el mismo motor, las operaciones sobre datos y los temas.

[Motor en npm](https://www.npmjs.com/package/kdatagrid-core) · [React en npm](https://www.npmjs.com/package/kdatagrid-react) · [Licencia MIT](LICENSE)

**Versión experimental.** Durante la serie `0.x`, la API puede cambiar de forma incompatible. Fijá la versión que usás y revisá los cambios antes de actualizar.

[Abrir la documentación](#abrir-la-documentación) · [Instalar y actualizar](#instalar-y-actualizar) · [Publicar una versión](#publicar-una-versión)

![Grilla de proyectos con filas de altura variable y orden por equipo y progreso. Predomina el tema Moderno claro a la izquierda, con una transición diagonal al modo oscuro a la derecha.](engineering/assets/kdatagrid.png)

[Probar esta grilla en el manual local](http://localhost:5173/sandbox/proyectos-react/) · [Ver el ejemplo React](docs/src/examples/styles/ProjectsReact.tsx)

## Qué ofrece

- **Filas virtualizadas con altura variable.** La primera fila queda alineada arriba y las demás se ajustan al contenido, incluso cuando cambia después del montaje.
- **Columnas configurables.** Ordenamiento por varios criterios, cambio de orden, visibilidad y ajuste de anchos. Podés [congelar columnas a la izquierda](docs/src/content/docs/guias/ancho-orden-autosize.mdx#congelar-columnas), incluida la de selección.
- **Selección y navegación.** Selección simple o múltiple, rangos, casillas y navegación por teclado.
- **Contenido y apariencia.** Texto, imágenes, enlaces, componentes React, reglas por fila o celda y temas claros y oscuros mediante CSS.
- **Integración con la aplicación.** API tipada, eventos, operaciones agrupadas y extensiones de columna.

Podés pasar un array o proporcionar la cantidad de filas y una función síncrona para obtener cada una por índice. La grilla monta una ventana de filas. Operaciones como ordenar todos los registros sí pueden recorrer el conjunto completo.

## Abrir la documentación

El manual incluye guías, referencia de API, ejemplos con código y una grilla que podés configurar en vivo.

1. Descargá o cloná el repositorio. Necesitás Node.js y npm. El proyecto se verificó con Node.js 24. Consultá los [requisitos del manual](docs/README.md#requisitos-y-herramientas) para otras versiones.
2. Abrí una terminal en la raíz de KDataGrid, donde está este README, y ejecutá estos comandos.

   ```sh
   npm ci
   npm run docs
   ```

3. Esperá a que se abra el navegador y dejá la terminal abierta. Si no se abre, entrá a **[http://localhost:5173/](http://localhost:5173/)**. Si la terminal indica otro puerto, usá la dirección que muestra.

`npm run docs` prepara y abre el manual completo con búsqueda. Para detenerlo, presioná Ctrl+C. Si ya lo preparaste y no hubo cambios, podés volver a abrirlo más rápido con `npm run preview`. Repetí `npm ci` cuando cambien las dependencias.

| En el manual local | Para qué sirve |
|---|---|
| [Probar la grilla](http://localhost:5173/probar/) | Cambiar opciones en vivo y copiar el código para Vanilla o React. |
| [Empezar con Vanilla](http://localhost:5173/inicio/vanilla/) · [Empezar con React](http://localhost:5173/inicio/react/) | Integrar una primera grilla paso a paso. |
| [Manual](http://localhost:5173/) | Consultar guías, ejemplos con código fuente, estilos y referencia de API. |
| [Índice para asistentes](http://localhost:5173/llms.txt) | Elegir páginas en Markdown para dar contexto a un asistente. Si no tiene acceso a tu servidor local, adjuntá los archivos o copiá el texto. |

También podés leer los ejemplos completos de [Vanilla](docs/src/examples/first-grid/vanilla/src/) y [React](docs/src/examples/first-grid/react/src/) directamente en GitHub.

## Instalar y actualizar

Desde la raíz de tu aplicación, instalá la versión de esta guía desde el registro de npm.

**Vanilla** usa sólo el motor.

```sh
npm install --save-exact kdatagrid-core@0.7.0
```

**React** requiere React y React DOM 18 o posteriores. npm instala el motor junto con el adaptador.

```sh
npm install --save-exact kdatagrid-react@0.7.0
```

### Actualizar o pasar de GitHub a npm

Repetí el comando de la versión que quieras usar. `--save-exact` fija esa versión en `package.json`.
Si tu aplicación React ya declara los dos paquetes o importa directamente desde `kdatagrid-core`,
actualizá ambos juntos para usar una sola copia del motor.

```sh
npm install --save-exact kdatagrid-core@0.7.0 kdatagrid-react@0.7.0
```

Guardá `package.json` y `package-lock.json` en el control de versiones. En otro equipo, `npm ci` reproduce la instalación.

### Alternativa por URL de GitHub

Cada etiqueta contiene los mismos paquetes compilados. Para actualizar, repetí el comando con las URL de la nueva etiqueta.

**Vanilla**

```sh
npm install https://raw.githubusercontent.com/KirillBorounovUAI/KDataGrid/v0.7.0/dist/kdatagrid-core-0.7.0.tgz
```

**React** requiere las dos URL para obtener ambos paquetes desde GitHub.

```sh
npm install https://raw.githubusercontent.com/KirillBorounovUAI/KDataGrid/v0.7.0/dist/kdatagrid-core-0.7.0.tgz https://raw.githubusercontent.com/KirillBorounovUAI/KDataGrid/v0.7.0/dist/kdatagrid-react-0.7.0.tgz
```

### Alternativa por descarga manual

Si preferís instalar desde archivos locales o la etiqueta todavía no está publicada, descargá los paquetes de [dist/](dist/) o desde las guías de inicio del manual.

| Descarga | Cuándo instalarla |
|---|---|
| [kdatagrid-core-0.7.0.tgz](dist/kdatagrid-core-0.7.0.tgz?raw=1) | Siempre |
| [kdatagrid-react-0.7.0.tgz](dist/kdatagrid-react-0.7.0.tgz?raw=1) | Si usás React, junto con el motor de la misma versión |

Guardá los archivos sin descomprimir junto al `package.json` de tu aplicación. Si usás otra carpeta, ajustá las rutas. Conservá los archivos en el proyecto para que `npm ci` pueda resolver las referencias locales.

Para Vanilla ejecutá

```sh
npm install ./kdatagrid-core-0.7.0.tgz
```

Para React ejecutá

```sh
npm install ./kdatagrid-core-0.7.0.tgz ./kdatagrid-react-0.7.0.tgz
```

## Primeros ejemplos

### Vanilla

En una página con `<div id="productos" style="height: 320px"></div>`, montá la grilla cuando el contenedor esté disponible.

```ts
import { createGrid } from 'kdatagrid-core';

const productos = [
  { nombre: 'Teclado', stock: 18 },
  { nombre: 'Monitor', stock: 7 },
];

const grid = createGrid(document.querySelector<HTMLElement>('#productos')!, {
  dataset: productos,
  columns: [
    { header: 'Producto', width: 200, valueAccessor: p => p.nombre },
    { header: 'Stock', valueAccessor: p => p.stock },
  ],
});
```

Cuando retires la vista, llamá a `grid.destroy()`.

### React

```tsx
import { KDataGrid, type ColumnDefinition } from 'kdatagrid-react';

const productos = [
  { nombre: 'Teclado', stock: 18 },
  { nombre: 'Monitor', stock: 7 },
];

const columnas: ColumnDefinition<(typeof productos)[number]>[] = [
  { header: 'Producto', width: 200, valueAccessor: p => p.nombre },
  { header: 'Stock', valueAccessor: p => p.stock },
];

export function Inventario() {
  return (
    <div style={{ height: 320 }}>
      <KDataGrid dataset={productos} columns={columnas} />
    </div>
  );
}
```

React libera la instancia al desmontar el componente. En ambas integraciones, el contenedor necesita una altura disponible y el esquema de columnas se fija al montar. Para alternar qué columnas se ven, usá la API de visibilidad.

## Publicar una versión

El motor y el adaptador React se entregan juntos con la misma versión. Mientras estemos en `0.x`, incrementá el último número para correcciones compatibles y el segundo para funcionalidades nuevas o cambios incompatibles. Indicá expresamente cualquier migración necesaria.

1. En la raíz, ejecutá `npm ci` y elegí una versión nueva. Usá `npm run dist -- X.Y.Z` reemplazando `X.Y.Z` por ese número. Sin argumento, `npm run dist` reconstruye la versión de trabajo.
2. Revisá el resultado y probá los paquetes. El comando actualiza las versiones, valida y compila el proyecto, prepara las descargas del manual y deja ambos archivos en `dist/`.
3. Incluí los cambios y ambos paquetes en el mismo commit. Integralo en la rama de distribución, etiquetalo como `vX.Y.Z` y subí la rama y la etiqueta a GitHub. Usá siempre otro número para cambiar una entrega ya publicada.
4. Publicá en npm los mismos archivos de `dist/`, primero el motor y después el adaptador. Consultá la **[guía de publicación](engineering/RELEASING.md)** para probar y publicar la entrega.

## Trabajar en el repositorio

[Motor](packages/kdatagrid-core/) · [Adaptador React](packages/kdatagrid-react/) · [Mantenimiento del manual](docs/README.md) · [Ingeniería](engineering/README.md)

Para desarrollar, usá `npm run dev`. Refleja los cambios al editar y permite consultar la referencia de API. Para buscar en todo el manual, usá `npm run docs`.

`npm run typecheck` comprueba los tipos. `npm run build` compila los paquetes y construye y valida el manual.
