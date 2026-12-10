# Publicar una versión de KDataGrid

**TL;DR** — Elegí una versión, ejecutá `npm run dist -- X.Y.Z` y probá los paquetes. Subí el commit y su etiqueta a GitHub. Publicá esos mismos archivos en npm, primero el motor y después React.

## 1. Elegir la versión

El motor y el adaptador se entregan juntos. Aun si cambia uno solo, ambos reciben el mismo número. El adaptador requiere exactamente esa versión del motor. La [versión de trabajo](../package.json) y la última etiqueta publicada pueden diferir mientras preparás una entrega. La distribución por npm comienza en 0.6.1. Las versiones anteriores siguen disponibles en GitHub.

| Cambio de mayor impacto incluido | Durante 0.x | Desde 1.0.0 |
|---|---|---|
| Corrección compatible, mejora interna o de rendimiento | 0.1.0 → 0.1.1 | 1.2.3 → 1.2.4 |
| Funcionalidad compatible | 0.1.1 → 0.2.0 | 1.2.3 → 1.3.0 |
| Cambio incompatible de API, comportamiento, tipos o estilos públicos | 0.1.1 → 0.2.0 y explicar la migración | 1.2.3 → 2.0.0 y explicar la migración |

Reservá `1.0.0` para la decisión explícita de estabilizar el contrato público. Un cambio exclusivamente editorial puede compartirse sin otra versión de las bibliotecas. Cada entrega publicada identifica un contenido fijo. Para corregirla, prepará otra versión. Así los proyectos que fijaron un archivo y su integridad pueden seguir instalándolo.

## 2. Preparar los archivos

Desde la raíz del repositorio, con los [requisitos de mantenimiento](../docs/README.md#requisitos-y-herramientas), revisá el árbol y las etiquetas disponibles. Sustituí `0.7.0` por la nueva versión en todos los pasos.

```sh
git status --short
git tag --list "v*"
npm ci
npm run dist -- 0.7.0
```

Para reconstruir la versión de trabajo antes de publicarla, usá `npm run dist`.

El [comando de distribución](../scripts/dist.mjs) realiza estas tareas.

1. Sincroniza la versión de la raíz y ambas bibliotecas, la dependencia del adaptador, el lockfile y los tres README. Copia la licencia de la raíz en cada paquete. El workspace privado del manual tiene su propia versión interna.
2. Comprueba tipos y compila primero el motor y después el adaptador.
3. Empaqueta las dos bibliotecas con npm y comprueba las entradas ESM, CommonJS y las declaraciones TypeScript.
4. Construye el manual con las descargas candidatas. Valida enlaces, API, recursos en texto, archivos descargables y presencia del índice de búsqueda.
5. Deja los dos archivos de esa versión en [dist/](../dist/) y retira los dos nombres de la versión sustituida cuando cambia el número.

Si falla una comprobación, corregí la causa y repetí el comando. El script intenta restablecer los metadatos y paquetes anteriores ante un error. Después de una interrupción, revisá también `git status`. Los directorios de compilación internos pueden necesitar reconstrucción.

`npm run build` y `npm run dev` mantienen intacta la distribución. Mientras desarrollás, las demos pueden mostrar cambios posteriores a los archivos descargables. Prepará la nueva entrega antes de compartir el sitio actualizado junto con los paquetes.

## 3. Verificar la entrega

- Revisá `git diff` y `git status --short`. En la carpeta raíz `dist/` deben quedar sólo los dos archivos correspondientes. Las salidas `packages/*/dist/` y `docs/dist/` siguen ignoradas.
- Ejecutá `npm run preview`, abrí la dirección indicada y probá búsqueda, descargas de ambas guías de inicio y configurador.
- Antes de publicar la etiqueta, probá la [instalación local](../README.md#alternativa-por-descarga-manual). Comprobá Vanilla sin React y React con ambos paquetes juntos. Probá tipos, montaje, selección y desmontaje. En React, `npm ls kdatagrid-core kdatagrid-react` debe mostrar versiones coincidentes.
- Ejecutá las [regresiones pertinentes](TESTING.md). Si cambió el comportamiento, revisá el contrato y actualizá los [pendientes](BACKLOG.md) afectados. Prepará una descripción breve de novedades, correcciones y pasos de migración.
- Simulá ambas publicaciones. Comprobá nombres, versión, registro y contenido, incluidos README, licencia, código compilado, mapas y tipos.

```sh
npm publish ./dist/kdatagrid-core-0.7.0.tgz --dry-run --access public
npm publish ./dist/kdatagrid-react-0.7.0.tgz --dry-run --access public
```

## 4. Compartir en GitHub

Incluí las fuentes y documentación de la entrega junto con sus artefactos. El siguiente ejemplo prepara los archivos de distribución. Agregá también los demás cambios que correspondan y revisá el conjunto antes del commit.

```sh
git add -- package.json package-lock.json packages/kdatagrid-core packages/kdatagrid-react README.md LICENSE dist
git diff --cached --stat
git commit -m "KDataGrid 0.7.0"
```

Integrá ese commit siguiendo el flujo habitual del equipo. Si usás una PR, esperá a que se integre y ubicá el checkout en el commit final de la rama de distribución. Así la etiqueta también identifica el resultado de un posible squash.

Verificá con `git remote -v` que el destino sea el repositorio del [generador de comandos](../scripts/installation.mjs). Si todavía no hay remoto, vinculalo con `git remote add origin URL_DEL_REPOSITORIO`. Si ya existe con otro nombre, usá ese nombre en los comandos. El ejemplo supone que estás sobre la rama que querés compartir.

```sh
git log -1 --oneline
git tag -a v0.7.0 -m "KDataGrid 0.7.0"
git push --atomic origin HEAD refs/tags/v0.7.0
```

Si la rama ya está publicada, alcanza con subir la etiqueta. Las versiones anteriores quedan accesibles seleccionando su etiqueta y abriendo `dist/`.

## 5. Publicar en npm

Usá una cuenta con permiso sobre ambos paquetes, correo verificado y segundo factor activo.
Ejecutá `npm login` si hace falta. Confirmá cada publicación cuando npm lo solicite.

```sh
npm whoami
npm publish ./dist/kdatagrid-core-0.7.0.tgz --access public
npm view kdatagrid-core@0.7.0 version
npm publish ./dist/kdatagrid-react-0.7.0.tgz --access public
```

Esperá a que el motor figure en el registro antes de publicar React. Si una publicación se interrumpe,
consultá `npm view` para saber qué llegó a publicarse. Reintentá sólo el archivo pendiente de la
misma etiqueta. Para cambiar un paquete publicado hace falta otra versión.

La raíz y el manual conservan `private: true`. El proceso es manual y usa los archivos ya probados
en `dist/`. Así GitHub y npm distribuyen exactamente los mismos bytes.

## 6. Verificar la entrega publicada

1. Instalá en aplicaciones limpias los comandos del [README](../README.md#instalar-y-actualizar), primero desde npm y luego por URL en instalaciones separadas. Probá también la actualización desde una entrega anterior.
2. Ejecutá `npm ci` y comprobá la versión con `npm ls kdatagrid-core kdatagrid-react`. Con React verificá que haya una sola copia del motor.
3. Compará `dist.integrity` de cada versión en npm con la integridad de su archivo en GitHub. Revisá el README, la captura y los enlaces de [core](https://www.npmjs.com/package/kdatagrid-core) y [React](https://www.npmjs.com/package/kdatagrid-react).
4. Si alojás el manual por separado, desplegá el contenido de `docs/dist/` de esa misma entrega.
