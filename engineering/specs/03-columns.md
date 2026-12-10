# Columnas, visibilidad y tamaño

**TL;DR** — El esquema se fija al crear la instancia. Orden, ancho y visibilidad cambian en ejecución. Alterar la estructura requiere otra instancia. Distinguir siempre la identidad de columna de su posición.

## Configuración

Una definición describe una columna de datos o una [extensión](11-extensions.md). No admite ambas formas a la vez. Cada propiedad configurable se resuelve por separado, de menor a mayor prioridad: valor incorporado → `defaultColumn` → definición de columna. Omitir o dejar `undefined` hereda. Un `false` explícito prevalece. Sólo se heredan las propiedades declaradas por `DefaultColumnOptions`. El esquema conserva la definición resuelta aunque el consumidor modifique después su array.

| Propiedad de datos | Valor de partida en la distribución actual |
|---|---|
| `width`, `minWidth` | 120 y 40 px |
| `maxWidth`, `maxAutoSizeWidth` | Sin tope adicional por defecto |
| `visible`, `sortable`, `reorderable`, `resizable` | `true` |
| `wrapMode` | `word` |
| `autoSizeMode` | `allCellsExceptHeader` |
| `fillWeight` | 1 por columna |

El encabezado y los accessors pertenecen a la columna. Estilos de celdas y encabezado se resuelven según [estilos](10-styling.md). Una extensión mantiene sus invariantes aunque los defaults indiquen otra cosa. Ver [definiciones y campos](../../docs/src/content/docs/referencia/columndefinition.mdx).

## Orden e identidad

La opción de esquema `frozen` vale `false` por defecto y se aplica por columna de datos o extensión, incluida la de selección. Las congeladas preceden a las demás en el orden inicial y en `setOrder`. Conservar el orden relativo solicitado en cada grupo, reservando a cada congelada no reordenable su posición de declaración dentro del grupo. Validar la permutación completa antes de normalizarla. Informar sólo el cambio efectivo. El arrastre y `move` no cruzan la frontera ni desplazan esas posiciones reservadas.

Resolver anchos y fill sobre el área completa. Cuando hay desbordamiento, mantener fijo el mayor prefijo de congeladas visibles que deja al menos 40 px para desplazarse. Si ninguna cabe, todas se desplazan. Recalcular al cambiar la geometría sin alterar el modelo, el orden o la visibilidad. `ColumnModel.frozen` informa la configuración. Una columna oculta no ocupa espacio.

El índice de declaración es estable y no depende del orden visual. El orden completo es una permutación de **todas** las columnas. `move` usa un destino dentro de ese orden. `setOrder` exige una permutación válida sin duplicados, omisiones ni índices extraños. Validar antes de mutar. La proyección visible conserva el orden relativo.

Ocultar B en A, B, C deja A, C. Si se establece C, B, A antes de mostrar B, ésta reaparece entre C y A. El índice de B sigue siendo 1. Mover una columna conserva ancho, configuración, sorting, selección, identidad de la celda actual y estado de los componentes comunes. No remontar contenido para cambiar su posición. La alineación de filas y encabezado procede de una misma distribución de anchos, aunque el orden de nodos difiera del visual.

Los permisos de interacción restringen gestos del usuario. Se permite ordenar por API una columna de datos no ordenable por clic, cambiar un ancho aunque no haya separador y mover columnas no arrastrables dentro de las restricciones del congelado. Las restricciones estructurales de la extensión y los límites dimensionales sí se aplican a la API.

## Visibilidad

`columns.setVisible` cambia sólo la participación en la presentación. Una columna oculta conserva identidad, posición completa, ancho lógico, semántica de datos y criterios de sorting. Se puede consultar su valor y cambiar su configuración imperativa admitida. No interviene en reparto, medición del contenido mostrado, recorrido de teclado ni hit testing. No se revela implícitamente al pedir una celda.

Al retirarla se desmontan encabezado y celdas, se hacen los cleanups, se liberan las instancias de extensión correspondientes y se preservan las vinculaciones que siguen vigentes. Al mostrarla se crea su presentación con el estado actual. Si se oculta durante un gesto, aplicar [cierre de interacción](09-interactions.md) incluso dentro de batch. Un cambio intermedio que se revierte antes de presentar puede evitar trabajo físico, pero sus efectos lógicos se aplican en orden.

Si se oculta la columna actual, conservar la fila y elegir la siguiente visible hacia la derecha. Si no existe, usar la anterior visible más próxima. Sin alternativa, la celda actual pasa a `null`. Mostrar una columna nunca restaura una celda anterior. La geometría horizontal se ajusta al rango válido y se reconcilian las alturas y el límite vertical.

### Sin columnas visibles

Liberar toda la presentación de filas, pool, headers y extensiones. No mostrar pistas navegables de datos ni dejar controles interactivos colgantes. Conservar datos, vista, sorting, selección, ancla, orden, anchos y posición vertical lógica. La API sigue operativa y se pueden procesar comandos externos.

| Consulta | Resultado |
|---|---|
| `view.getRowCount()` | Cantidad real de filas navegables |
| `viewport.getFirstVisibleRow()` | `null` |
| `viewport.getFullyVisibleRowCount()` | `0` |
| `viewport.isRowVisible()` | `false` |
| `viewport.isCellVisible()` | `false` |
| `viewport.getRowRect()` | `null` |
| `viewport.getCellRect()` | `null` |
| `viewport.ensureRowVisible()` | `false` |
| `viewport.ensureCellVisible()` | `false` |
| `navigation.getCurrentCell()` | `null` |

La posición absoluta se puede preparar con `setFirstVisibleRow`. Al volver a mostrar columnas, resolver la ventana desde esa posición, limitada por la vista y la geometría real. La celda actual sigue vacía hasta una interacción u operación explícita. Probar ocultar todo y volver a mostrar dentro de un mismo batch, también después de ordenar y cambiar la selección.

## Ancho lógico, ancho presentado y reparto

El ancho lógico es el valor consultable y persistible. El ancho presentado puede depender del espacio disponible. Usar unidades CSS, admitir fracciones y aplicar `minWidth` y `maxWidth` a los cambios. Entregar límites compatibles. En la implementación actual un mínimo negativo se limita a cero y el mínimo prevalece ante máximos incompatibles.

Una columna ordinaria usa su ancho limitado. Si sobran píxeles y no hay columnas `fill`, queda espacio libre. Para `fill`, restar primero las columnas visibles de ancho fijo y repartir el remanente no negativo entre las de relleno según sus pesos positivos. Respetar límites. Cuando los mínimos exceden el espacio, permitir desplazamiento horizontal. La implementación actual limita cada cuota individualmente. No prometer redistribución iterativa del sobrante ni semántica adicional de pesos inválidos.

Una modificación persistente de ancho se distingue de una redistribución física por resize del host. `getWidth` consulta el ancho lógico. El ajuste por contenido y el arrastre tienen reglas propias. Ver [API de columnas](../../docs/src/content/docs/referencia/columns.mdx) y [gestos](09-interactions.md).

## Autosize como operación puntual

El modo de la columna indica cómo calcular el ancho al solicitarlo. Un override de API vale sólo para esa operación. No cambiar el modo persistente ni volver a calcular por cada scroll, imagen cargada, dato o cambio de tema. El doble clic sobre el separador usa la modalidad correspondiente.

| Modo | Candidatos |
|---|---|
| `none` | Sin ajuste por contenido |
| `columnHeader` | Sólo encabezado |
| `displayedCellsExceptHeader` | Filas con intersección vertical positiva en el momento de medir y muestra opcional |
| `displayedCells` | Las mismas y el encabezado |
| `allCellsExceptHeader` | Todas las filas de la vista |
| `allCells` | Todas y el encabezado |
| `fill` | Distribución geométrica, sin medición por contenido |

`notSet` forma parte del tipo admitido. El core actual no mide al recibirlo como modo efectivo. Para heredar, omitir el valor. Una columna oculta, de extensión o configurada como `fill` no participa en el autosize por contenido, incluso con override. El ajuste de todas las columnas debe saltarlas.

1. Resolver los candidatos sobre la geometría efectiva. Una fila parcialmente visible participa. En los dos modos visibles, `autoSizeSampleRows` suma las primeras filas de la vista en el orden actual, hasta agotar la vista. Vale 0 por defecto y exige un entero seguro no negativo (`RangeError`). Una fila retenida sin intersección sólo participa si está en la muestra. La posición horizontal de la columna no elimina filas candidatas.
2. Medir el encabezado cuando corresponda. En celdas usar `getPreferredWidth` del renderer con el mismo valor de presentación y contexto de estilo que corresponde al registro. Computar el ancho exterior según el contrato del renderer, sin duplicar padding ni borde.
3. Ignorar contribuciones no disponibles. Si ninguna aporta medida utilizable, conservar el ancho conforme a los límites aplicables. Si sólo hay encabezado disponible, usarlo cuando el modo lo incluye.
4. Aplicar el mayor ancho aportado, con límite superior adicional `min(maxWidth, maxAutoSizeWidth)` y respetando el mínimo. Al alcanzar el límite efectivo se termina la medición de esa columna. El tope de autosize no restringe el resize manual.

`autoSizeAll(mode?, columnIndices?)` acepta un subconjunto de índices de definición. Validarlos antes de medir, rechazar los inválidos con `RangeError` e ignorar repeticiones. Omitir la lista incluye todas las elegibles. Una lista vacía deja los anchos intactos. El retorno indica si cambió algún ancho final.

En el ajuste conjunto, medir sobre la misma ventana y aplicar los anchos juntos. Si cambia la geometría, los modos visibles pueden ampliar el resultado con filas recién expuestas. Hacer hasta dos pasadas adicionales y terminar antes si no quedan filas nuevas, columnas que puedan crecer o cambios de ancho. Cada par de fila y columna se mide a lo sumo una vez por operación. Emitir sólo cambios netos. El ajuste individual y el doble clic usan una sola pasada con la misma regla de muestra.

Medir la caja del encabezado de cada columna incluso sin filas. Contar la separación del indicador y reservar espacio para la flecha y una prioridad en columnas ordenables. Para texto con saltos explícitos usar la línea más ancha, con la misma sustitución de saltos que la presentación cuando `wrapMode` es `none`.

Los renderers incorporados toman la tipografía y el espacio horizontal del tema por columna en cada ajuste. Para texto aplican además peso y estilo controlados por registro. La muestra aproxima el CSS que varía entre filas. Ignorar medidas no finitas. Los modos globales admiten el coste de recorrer la vista y resolver estilos por registro. Evitar montar filas o leer estilos del DOM por registro. Ver [rendering](06-rendering.md) y [precedencia tipográfica](10-styling.md).

### Pruebas de borde

**Aceptación.** Usar un renderer que informe 48 px para la única fila visible y 700 px para una fila retenida debajo. Configurar los límites de ancho de modo que admitan ambos valores. Con `displayedCellsExceptHeader` el resultado es 48 px y el renderer no recibe una consulta de ancho para la retenida. Luego hacer que la fila de 700 px intersecte parcialmente el viewport y repetir el autosize. Ahora el resultado es 700 px.

**Aceptación con bordes fraccionarios.** Mantener visible la fila 0 de 48 px de ancho preferido y asignar 700 px de ancho preferido a la fila 1. Usar un header de ancho preferido de hasta 48 px y límites de columna que admitan ambas medidas. En un viewport de 184 px, probar las dos posiciones de la fila 1 y repetir con cada modo. Registrar las consultas de ancho de las celdas en cada autosize.

| Borde superior de la fila 1 desde el inicio del viewport | `isRowVisible(1)` | Consulta de ancho a la fila 1 | Ancho resultante |
|---|---|---|---|
| 183,75 px (asoman 0,25 px) | `true` | Sí | 700 px |
| 184 px (sólo toca el borde) | `false` | Ninguna | 48 px |

**Aceptación con scrollbar y escala simultáneas.** Usar las mismas anchuras preferidas (48 y 700 px), un header que no supere 48 px y límites de columna que admitan ambos anchos. Dar al body una altura fraccionaria, mantener una scrollbar horizontal que reserve 15 px y aplicar `transform: scale(0.5)` a un ancestro. Las alturas de la tabla se expresan en píxeles CSS antes de la transformación. Verificar el límite efectivo en el navegador, por ejemplo con un marcador situado al pie del área de contenido visible. Ese borde medido sirve de referencia independiente para las consultas públicas.

| Altura del body | Altura de fila 0 | Geometría de fila 1 | `isRowVisible(1)` | `getFullyVisibleRowCount()` | Filas consultadas y ancho en ambos modos |
|---|---|---|---|---|---|
| 184,5 px | 169,5 px | Empieza en el borde inferior | `false` | 1 | Sólo fila 0, 48 px |
| 184,25 px | 169,25 px | Empieza en el borde inferior | `false` | 1 | Sólo fila 0, 48 px |
| 184,5 px | 169,25 px | Asoman 0,25 px CSS antes de la escala | `true` | 1 | Filas 0 y 1, 700 px |

La fila 0 comienza en el borde superior del body y la fila 1 tiene altura suficiente para quedar recortada en el tercer escenario. Registrar las consultas de ancho en cada operación, con `displayedCells` y con `displayedCellsExceptHeader`.

Verificar también una última fila retenida después de crecer el contenido, una columna sin mediciones propias con y sin encabezado, coincidencia de bordes tras restaurar foco, persistencia de anchos al ocultar y ausencia de remontajes de columnas comunes.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
