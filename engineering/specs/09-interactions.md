# Puntero, rueda, tacto y encabezados

**TL;DR** — Resolver el destino lógico antes de aplicar la acción. Cada arrastre tiene un único titular y un final inequívoco. La barra vertical tiene su propio [contrato](05-scrolling-and-geometry.md).

## Cuerpo

Ofrecer [eventos de entrada](13-events-and-lifecycle.md) antes de la acción predeterminada correspondiente. Resolver fila, celda, extensión o espacio libre sobre el montaje vigente. El clic ordinario actualiza celda y [selección](07-selection.md). Respetar los controles interactivos, la activación de enlaces y la [transferencia de foco](08-navigation-and-focus.md). El menú contextual lo aporta la aplicación.

## Desplazamiento

La rueda predominantemente horizontal mueve el eje físico horizontal. La vertical pide pasos enteros de filas. Acumular deltas pequeños de píxeles y conservar el resto. `wheelRows` vale uno por defecto. La implementación usa umbral de 100 px, multiplicador rápido 1 a partir de magnitud 300 y máximo de 50 filas por evento. Para unidades de línea o página toma pasos según magnitud redondeada y signo. Son parámetros de la implementación donde quede pendiente formalizar la política.

Con un contacto distinguir tap de arrastre por umbral. Fijar el eje predominante al activarse. El horizontal sigue el dedo y el vertical acumula recorrido para pedir filas en sentido opuesto al gesto. La configuración actual parte de 8 px de activación y 40 px por paso de una fila. Liberar seguimiento al terminar o cancelar. Ninguna de estas entradas selecciona una fila por el mero desplazamiento.

## Encabezados

Al iniciar un resize guardar el ancho y la coordenada del puntero. Aplicar en vivo el ancho inicial más el desplazamiento horizontal, limitado por mínimo y máximo. Se pueden agrupar muestras por frame. Actualizar la geometría compartida y reconciliar alturas conservando la primera fila salvo ajuste al límite final.

El separador tiene prioridad. En el cuerpo del encabezado distinguir clic y arrastre mediante un umbral de movimiento. Durante el reordenamiento calcular la inserción en coordenadas lógicas con scroll horizontal, mostrar el destino y al soltar actualizar el orden compartido sin cambiar la identidad de la actual. Separar clic para [ordenar](02-data-and-sorting.md), arrastre para cambiar el orden y separador para cambiar tamaño. Aplicar permisos y límites de [columnas](03-columns.md). Un doble clic en el separador habilitado realiza autosize. El gesto termina sin clic de ordenamiento residual. La señal visual del separador sigue al propietario según [estilos](10-styling.md). El evento de fin describe lo producido por el gesto incluso si otro observador modifica después el ancho.

### Avisos de ancho

**Ancho producido por el gesto.** Los campos `columnIndex`, `initialWidth` y `finalWidth` de `columnResizeEnd` describen la columna y los extremos de esa interacción. Si un handler de `columnWidthChange` modifica otra vez el ancho, la operación reentrante tiene su propio efecto. El gesto que cambió el ancho conserva un único aviso con sus valores históricos, incluso si el handler restablece el ancho inicial. Al consultar la columna se observa el último ancho aplicado. Se mantienen la agrupación del batch exterior y las reglas de entrega de [eventos](13-events-and-lifecycle.md).

**Aceptación con cambio de ancho desde un handler.** Fuera de un batch, partir de una columna de 100 px y configurar el doble clic sobre su separador para que la lleve a 160 px. Antes del gesto, suscribirse a los dos eventos. En el primer `columnWidthChange` pasar el ancho por API al valor indicado y dejar que concluya la entrega. Ejecutar cada variante desde 100 px.

| Ancho que fija el handler | Cambios de ancho observados | `columnResizeEnd` para esa columna | Ancho consultado al terminar |
|---|---|---|---|
| 100 px | 100 → 160 y 160 → 100 px | Un aviso, 100 → 160 px | 100 px |
| 140 px | 100 → 160 y 160 → 140 px | Un aviso, 100 → 160 px | 140 px |

Los dos cambios de estado corresponden al doble clic y al ajuste por API. La interacción que origina el aviso de fin es el doble clic.

**Último cambio efectivo durante el arrastre.** Al soltar el separador, `finalWidth` es el último ancho que el arrastre aplicó efectivamente a la columna. Un movimiento procesado que solicita el ancho ya vigente conserva el último valor atribuible al gesto. Si sólo la API cambió el ancho mientras el puntero estaba presionado, ese movimiento sin efecto tampoco origina `columnResizeEnd`. Un observador que persiste el resultado del gesto puede así distinguirlo del ancho vigente que devuelve `columns.getWidth(columnIndex)`.

**Aceptación.** Usar una columna de 100 px, límites que admitan 130 y 140 px, observadores de ambos eventos y ningún batch. En las dos primeras variantes el arrastre aplica 130 px. El handler de ese primer `columnWidthChange` fija 140 px por API una sola vez. Procesar los movimientos en frames distintos para que la traza distinga una muestra sin efecto de una descartada antes de aplicarse. Reiniciar el escenario antes de cada variante.

| Recorrido hasta soltar el puntero | `columnWidthChange` observados | `columnResizeEnd` de la columna | Ancho vigente |
|---|---|---|---|
| Soltar después del ajuste del handler | 100 → 130 (`pointer`) y 130 → 140 (`api`) | Un aviso, `initialWidth` 100 y `finalWidth` 130 | 140 px |
| Después del handler, pedir 140 px con el puntero, procesar el movimiento y soltar | Los mismos dos cambios con las mismas causas | Un aviso, `initialWidth` 100 y `finalWidth` 130 | 140 px |
| Presionar, cambiar de 100 a 140 px sólo por API, pedir 140 px con el puntero y soltar | Sólo 100 → 140 (`api`) | Cero avisos | 140 px |

Comprobar `columnIndex` en cada aviso recibido. Las variantes fijan la atribución de los anchos y la cantidad de entregas. El orden entre cambios independientes queda libre.

### Propiedad y fin del arrastre de columnas

**Inicio y continuidad.** Un arrastre manual sobre un separador vincula el puntero que lo inició con la columna que se redimensiona. Mientras esté activo, una presión en otro separador, sus movimientos y su liberación no pueden sustituir ni finalizar el arrastre original. El primer puntero puede seguir ajustando su columna aunque el segundo permanezca presionado o ya se haya levantado. Si termina el primero, el contacto que sigue apoyado necesita una nueva presión para iniciar otro arrastre.

**Fin y pérdida de captura.** El gesto termina al soltar o cancelar el puntero que lo inició, o al perder su captura. La desaparición del separador durante el arrastre, por ejemplo al ocultar su columna mediante `columns.setVisible`, debe producir ese cierre aunque la liberación posterior ocurra fuera del encabezado. La columna conserva el último ancho efectivamente aplicado al perderse la captura. Una muestra pendiente no puede cambiarlo después. Al terminar se libera el estado del gesto y cada separador recupera la apariencia que corresponda a la posición del puntero. Mover el cursor con el botón suelto, volver a mostrar la columna o recibir otra notificación del mismo fin deja el gesto cerrado. Un nuevo arrastre puede comenzar de inmediato. La implementación elige cómo detectar el fin y retirar el trabajo pendiente.

**Notificación.** Si el último ancho efectivo atribuible al gesto difiere del inicial, se entrega un solo `columnResizeEnd` para su `columnIndex`, incluso si la columna ya está oculta. Si el gesto termina con su ancho inicial, se omite el aviso. Una cancelación o pérdida de captura seguida de la liberación del puntero no duplica el aviso. Un cambio de ancho hecho por la aplicación conserva su propia causa y su valor vigente.

**Aceptación con dos punteros.** Usar columnas A y B redimensionables, ambas de 140 px y con límites que permitan llegar a 170 px. Registrar por columna los cambios de ancho y los avisos de fin, y observar la señal visible. Reiniciar el escenario entre variantes.

| Recorrido | Resultado esperado |
|---|---|
| Apoyar un contacto en A y otro en B. Mover sólo el segundo. Levantar ambos sin desplazar el primero. | A y B siguen en 140 px. Cero avisos de fin. Al retirar los contactos y alejar el puntero, ambas franjas están en reposo. |
| Iniciar el arrastre en A, presionar B y levantar primero el contacto de B. Continuar con el de A hasta 170 px y soltar fuera. | Levantar el segundo contacto deja activo el arrastre de A. B conserva 140 px. A termina en 170 px, con un único aviso para A de 140 a 170 px. |
| Con el contacto de B aún apoyado, llevar A a 170 px, levantar primero el contacto de A, mover el de B y levantarlo. | El gesto de A termina al levantar su contacto. B conserva 140 px. Un solo aviso para A de 140 a 170 px y ninguna señal residual al alejar el puntero. |
| Llevar A a 170 px, comprobar que ya se aplicaron y ocultarla durante el arrastre. Soltar sobre el cuerpo, pasar por el encabezado de B sin presionar y volver a mostrar A. | A mide 170 px después de soltar, después de pasar por B y al reaparecer. B sigue en 140 px. Se recibe un único aviso para A de 140 a 170 px. Un nuevo arrastre sobre A responde y produce su propio aviso si cambia el ancho. |
| Controles de cierre. Cancelar el puntero original después de aplicar 170 px y comprobar también la secuencia con pérdida de captura. Si se difieren muestras de movimiento, perder la captura con una muestra aún pendiente y dejar correr el siguiente frame. | Se conserva el último ancho aplicado al cierre, con un único aviso para el gesto efectivo. Ningún frame posterior altera ese resultado. Siguen vigentes los controles anteriores del gesto para cambios reentrantes por API y fin de gesto dentro de un batch. |

### Cierre al retirar el separador y cancelación de muestras pendientes

El ancho **aplicado** es el que el gesto ya hizo efectivo en la columna. Un movimiento **pendiente** fue recibido pero todavía espera procesamiento. En este ejemplo A empieza en 140 px, llega efectivamente a 170 px y queda pendiente una solicitud de 195 px dentro de sus límites.

| Qué termina el gesto | Resultado en A | `columnResizeEnd` |
|---|---|---|
| El usuario suelta el puntero que inició el arrastre | Se procesa la última solicitud pendiente y A queda en 195 px. | Un aviso de 140 a 195 px. |
| El navegador cancela ese puntero (`pointercancel`) | Se descarta la solicitud pendiente y A conserva 170 px. | Un aviso de 140 a 170 px. |
| Se pierde la captura o la grilla retira el separador que conduce el arrastre | Se descarta la solicitud pendiente y A conserva 170 px. | Un aviso de 140 a 170 px. |

La retirada del separador por la propia grilla debe cerrar el gesto incluso si el dedo permanece apoyado y quieto y ya se aplicó el último movimiento. Un consumidor que persiste el ancho debe recibir el aviso sin esperar otra entrada del puntero. La posterior liberación y la notificación nativa de pérdida de captura dejan el conteo intacto. Se conservan las reglas de entrega de eventos de la instancia y de su batch. El criterio no depende de un plazo en milisegundos ni de un número de frames.

Descartar tanto al perder captura como al cancelar para que una interrupción conserve el ancho al que ya había llegado la grilla. El trabajo diferido del gesto terminado debe quedar sin efecto. Si la interrupción ocurre en 140 px antes de aplicar cambio alguno, se reciben cero avisos. Los cambios hechos por la aplicación conservan su propia atribución según las reglas anteriores del gesto.

### Un solo gesto de encabezado por grilla

Mientras un puntero redimensiona o reordena una columna, conserva ese gesto en la instancia. Un segundo puntero sobre el encabezado no puede activar el ordenamiento de datos por clic, el reordenamiento de columnas por arrastre, el redimensionado ni el autoajuste por doble clic. La regla alcanza a la acción predeterminada que el core ejecutaría al interpretar la secuencia completa. Ignorar la segunda presión sería insuficiente si el doble clic derivado todavía autoajustara B. Se mantienen los contratos de los eventos públicos de entrada y de las operaciones explícitas por API.

El primer puntero puede continuar y terminar el gesto. Si la columna que se está reordenando desaparece antes de soltar, se retiran las marcas del gesto y se conserva el orden previo al arrastre. La desaparición y la liberación posterior no producen un `columnOrderChange` atribuible a ese intento. Al finalizar, una nueva interacción sobre el encabezado recupera su comportamiento habitual. El alcance de la exclusión es la grilla en la que se inició el gesto.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
