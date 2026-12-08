# Publicar una versión de KDataGrid

**TL;DR** — Elegí un número nuevo, ejecutá `npm run dist -- X.Y.Z`, verificá los paquetes y subí el commit y su etiqueta `vX.Y.Z` a GitHub. El proceso local termina con los archivos preparados. La publicación ocurre al compartirlos en el repositorio.

## 1. Elegir la versión

El motor y el adaptador se entregan juntos. Aun si cambia uno solo, ambos reciben el mismo número. El adaptador requiere exactamente esa versión del motor. La [versión de trabajo](../package.json) y la última etiqueta publicada pueden diferir mientras preparás una entrega.

| Cambio de mayor impacto incluido | Durante 0.x | Desde 1.0.0 |
|---|---|---|
| Corrección compatible, mejora interna o de rendimiento | 0.1.0 → 0.1.1 | 1.2.3 → 1.2.4 |
| Funcionalidad compatible | 0.1.1 → 0.2.0 | 1.2.3 → 1.3.0 |
| Cambio incompatible de API, comportamiento, tipos o estilos públicos | 0.1.1 → 0.2.0 y explicar la migración | 1.2.3 → 2.0.0 y explicar la migración |

Reservá `1.0.0` para la decisión explícita de estabilizar el contrato público. Un cambio exclusivamente editorial puede compartirse sin otra versión de las bibliotecas. Cada entrega publicada identifica un contenido fijo. Para corregirla, prepará otra versión. Así los proyectos que fijaron un archivo y su integridad pueden seguir instalándolo.

## 2. Preparar los archivos

Desde la raíz del repositorio, con los [requisitos de mantenimiento](../docs/README.md#requisitos-y-herramientas), revisá el árbol y las etiquetas disponibles. El ejemplo supone que vas a entregar `0.1.1`. Sustituí ese número en todos los pasos.

```sh
git status --short
git tag --list "v*"
npm ci
npm run dist -- 0.1.1
```

Para la primera entrega, si el árbol ya contiene `0.1.0` y sus archivos, podés pasar directamente a la verificación y usar `v0.1.0`. Para reconstruir la versión de trabajo antes de publicarla, usá `npm run dist`. El comando admite números explícitos de tres componentes.

El [comando de distribución](../scripts/dist.mjs) realiza estas tareas.

1. Sincroniza la versión de la raíz y ambas bibliotecas, la dependencia del adaptador, el lockfile y los comandos y descargas del README. El workspace privado del manual tiene su propia versión interna.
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

## 4. Compartir en GitHub

Incluí las fuentes y documentación de la entrega junto con sus artefactos. El siguiente ejemplo prepara los archivos de distribución. Agregá también los demás cambios que correspondan y revisá el conjunto antes del commit.

```sh
git add -- package.json package-lock.json packages/kdatagrid-core/package.json packages/kdatagrid-react/package.json README.md dist
git diff --cached --stat
git commit -m "KDataGrid 0.1.1"
```

Integrá ese commit siguiendo el flujo habitual del equipo. Si usás una PR, esperá a que se integre y ubicá el checkout en el commit final de la rama de distribución. Así la etiqueta también identifica el resultado de un posible squash.

Verificá con `git remote -v` que el destino sea el repositorio del [generador de comandos](../scripts/installation.mjs). Si todavía no hay remoto, vinculalo con `git remote add origin URL_DEL_REPOSITORIO`. Si ya existe con otro nombre, usá ese nombre en los comandos. El ejemplo supone que estás sobre la rama que querés compartir.

```sh
git log -1 --oneline
git tag -a v0.1.1 -m "KDataGrid 0.1.1"
git push origin HEAD
git push origin v0.1.1
```

Si la rama ya está publicada, alcanza con subir la etiqueta. Las versiones anteriores quedan accesibles seleccionando su etiqueta y abriendo `dist/`.

## 5. Verificar la instalación publicada

Una vez disponible la etiqueta, copiá los [comandos por URL](../README.md#instalar-y-actualizar) del README de esa entrega. Antes de anunciarla, comprobá lo siguiente.

1. Instalá en aplicaciones limpias de Vanilla y React. Verificá también los enlaces de descarga manual.
2. Si hay una entrega anterior, actualizá desde ella repitiendo los comandos nuevos. Revisá que `package.json` y `package-lock.json` apunten a la nueva etiqueta.
3. Ejecutá `npm ci` y comprobá la versión con `npm ls kdatagrid-core kdatagrid-react`. En React, verificá que el adaptador use el mismo motor que la aplicación.

Los paquetes conservan `private: true`. La distribución actual usa el repositorio y no requiere `npm publish`, un registro privado ni crear una GitHub Release. Si alojás el manual en un servidor separado, desplegá el contenido completo de `docs/dist/` generado para esa misma entrega.
