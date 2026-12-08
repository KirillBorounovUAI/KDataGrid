# Eventos, agrupación y ciclo de vida

**TL;DR** — La entrada se entrega antes de actuar. Los cambios describen resultados efectivos y conservan sus valores aunque otro handler vuelva a modificar la grilla. Un batch agrupa trabajo y avisos.

## Registro e inicialización

La [referencia de eventos](../../docs/src/content/docs/referencia/eventos.mdx) detalla nombres, campos y causas. `GridEventMap<T>` vincula cada nombre con su payload. Registrar varios observadores por nombre y retirar cada suscripción con la función de baja. Todos reciben la API de su instancia.

En Vanilla instalar `GridOptions.on` antes de `ready`. Al terminar de inicializar, emitirlo una vez antes de devolver la API operativa. Por ejemplo, seleccionar desde ese handler avisa al observador inicial de selección y el conteo ya vale uno al retornar. Una suscripción posterior sólo recibe eventos futuros. Para refs y callbacks ver [React](14-react.md).

## Entrada síncrona

`click`, `doubleClick` y `contextMenu` comparten discriminante de destino lógico. Celda identifica origen y columna, fila sólo origen, encabezado su columna y grilla el resto. Incluir evento nativo. `keyDown` ofrece la celda actual opcional sin resolver fila ni valor salvo demanda del consumidor. Un atajo puede consultar la API.

Durante la entrega, `preventGridDefault()` cancela la acción de grilla de esa interacción, incluida la funcional de una extensión. `nativeEvent.preventDefault()` actúa por separado sobre el navegador. Una aplicación puede suprimir el menú nativo y presentar uno propio. Una extensión que consume una activación excluye otra acción ordinaria incompatible. Comprobar destrucción o invalidación de identidad durante el despacho.

## Cambios efectivos

Las notificaciones de estado son informativas. Conservar los extremos `previous` y `current` de la unidad de cambio y la causa `reason` de la **última modificación efectiva** de cada concepto e identidad. Una escritura redundante conserva la causa anterior. Omitir cambios netos equivalentes. Para selección usar capturas estables. Para posición vertical observar identidad de origen y posición de vista de la primera fila efectiva, también si cambia por layout. Sin primera fila visible el valor es `null`. La celda actual se compara por origen y columna. Un cambio de ancho describe el valor lógico aplicado. El fin de resize es un aviso de gesto separado con sus propios extremos, incluso dentro de un batch. Ver [interacciones](09-interactions.md).

Los eventos se agrupan por concepto y, cuando corresponde, por identidad del elemento afectado.

| Operaciones dentro del batch | Notificaciones resultantes |
|---|---|
| Múltiples cambios de selección | Un `selectionChange` |
| Múltiples cambios de current cell | Un `currentCellChange` |
| Múltiples cambios de sorting | Un `sortChange` |
| Múltiples cambios de ancho de una columna | Un `columnWidthChange` |
| Cambios de ancho de varias columnas | Un evento por columna modificada |
| Múltiples cambios de visibilidad de una columna | Un `columnVisibilityChange` |
| Múltiples cambios de orden | Un `columnOrderChange` |
| Múltiples asignaciones de dataset | Un `datasetChange` entre las generaciones inicial y final |

Al reemplazar datos, `datasetChange` precede a los cambios derivados. Varias asignaciones producen un aviso con los datasets inicial y final, aun si son el mismo objeto, porque cambió la generación. La identidad de fila pertenece a esa generación. Una selección restaurada desde ese handler puede producir otra notificación. Entre cambios independientes el orden queda libre.

## Batch y reentrada

`api.batch(fn)` devuelve el resultado del callback. El alcance es síncrono y termina al retornar incluso si el resultado es una promesa. Anidar integra en la unidad exterior. Aplicar cada modificación lógica de inmediato, incluidas invalidaciones, visibilidad intermedia y efectos sobre la actual. Las consultas ven lo ya aplicado. Diferir la presentación redundante. Adelantar el mínimo trabajo necesario para lecturas de geometría u operaciones que dependen de ella. Si no se necesita un estado intermedio, reconciliar directamente la presentación final. Por ejemplo, ocultar la única columna visible y mostrar otra puede evitar desmontar todas las filas.

Al cerrar, reconciliar, preparar los cambios netos y despacharlos. Si el callback falla conservar las modificaciones válidas, cerrar la agrupación, procesar presentación y avisos y propagar el error. Un handler puede modificar el modelo inmediatamente. Completar el evento en curso y encolar los nuevos cambios detrás de todos los pendientes, sin despacho recursivo de cambios. Una consulta desde otro handler ve el estado vivo. Cada payload mantiene los extremos que originaron el aviso. La entrada conserva su entrega síncrona.

## Alta durante un batch

Un suscriptor a cambios de estado registrado mientras se ejecuta el callback de un batch empieza a observar en la primera operación independiente posterior al cierre del batch exterior. Los cambios netos de la unidad en curso se entregan a los suscriptores previos que continúan activos. Un batch anidado comparte la frontera del exterior. Así, selección y ancho de columna se comportan igual aunque el grid construya sus payloads de maneras distintas.

**Aceptación.** Preparar dos filas con `multiSelect: true`, selección vacía y una columna de 100 px. Suscribir observadores de selección y ancho. Abrir un batch, seleccionar una fila y llevar el ancho a 115 px. Registrar otros dos observadores para esos eventos en un batch interno. Al regresar al externo, seleccionar la otra fila y llevar el ancho a 135 px. Al cierre, los anteriores reciben los cambios netos de 0 a 2 y de 100 a 135 px. Los nuevos reciben cero eventos. En un segundo batch, limpiar la selección y ajustar el ancho a 140 px. Los nuevos observadores reciben una vez los cambios de 2 a 0 y de 135 a 140 px. El orden relativo entre esos dos eventos independientes queda libre.

**Fin de resize dentro del batch.** `columnResizeEnd` informa el ancho inicial y el último aplicado por el gesto. Lo recibe también quien se suscribió dentro del callback antes del gesto. La finalización del gesto mantiene la frontera del batch exterior para todos los suscriptores a cambios de estado, haya o no oyentes de `columnResizeEnd`. El ancho neto se calcula entre la apertura y el cierre del batch. Si vuelve al valor inicial, el gesto conserva su aviso y el batch produce cero `columnWidthChange` para esa columna.

**Aceptación con autosize por doble clic.** Empezar con selección vacía, dos filas, multiselección y una columna de 100 px. Registrar observadores de ancho y selección antes del batch. Dentro del callback registrar otros para esos dos eventos y uno para `columnResizeEnd`. Ejecutar un doble clic sobre el separador que lleve el ancho a 160 px, restaurarlo a 100 px por API y seleccionar la fila 0. Las entregas esperadas se comprueban en dos operaciones consecutivas.

| Operación | Observadores de estado previos | Observadores de estado registrados en el primer batch | Observador de `columnResizeEnd` |
|---|---|---|---|
| Primer batch | Un cambio de selección de 0 a 1 y cero cambios netos de ancho | Cero cambios de selección y de ancho | Un fin de gesto de 100 a 160 px |
| Batch posterior que agrega la fila 1 y fija el ancho en 140 px por API | Un cambio de selección de 1 a 2 y uno de ancho de 100 a 140 px | Las mismas dos entregas, una por concepto | Cero gestos nuevos |

Repetir el primer batch sin el oyente del gesto y conservando el ancho final de 160 px. Al cierre, sólo los observadores previos reciben los cambios netos de selección (0 a 1) y ancho (100 a 160 px). Estos controles verifican destinatarios, conteos y valores. El orden entre eventos independientes queda libre.

## Destrucción

Terminar montajes, extensiones, suscripciones, observadores, listeners, capturas y tareas diferidas. Retirar DOM administrado y referencias de instancia. El consumidor puede liberar recursos asociados en el evento final.

Cada instancia emite `destroy` una sola vez. Si un handler del propio evento llama a `api.destroy()`, la primera destrucción completa la liberación de recursos de la instancia. La reentrada no origina otra notificación o un segundo cleanup de los mismos bindings. Un nuevo montaje tiene su propio lifecycle.

**Aceptación.** Registrar dos handlers de `destroy` e instrumentar el cleanup de una celda montada. Hacer que uno de los handlers llame a `destroy()` en su primera recepción. Tras la llamada exterior, ambos handlers recibieron una notificación cada uno, el DOM del grid fue retirado y el cleanup de la celda se ejecutó una vez. Una llamada posterior sobre esa instancia mantiene esos conteos.

## Aceptación de la cola

Reemplazar A por B con selección en A, restaurar por clave de aplicación en el handler de dataset y consultar selección desde un segundo handler. Verificar que la restauración ya es visible, que el aviso pendiente del reemplazo conserva sus extremos y que el aviso de restauración llega después. Repetir en batch anidado, con cambios revertidos, dos columnas con causas distintas y excepción en el callback.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
