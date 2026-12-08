# Extensiones de columna

**TL;DR** — Una extensión controla el contenido de una columna funcional y usa servicios de la instancia. La columna de selección es el caso de referencia. Las acciones de aplicación que sólo necesitan observar o modificar estado usan la [API pública](12-public-api.md).

## Frontera y ciclo de vida

La definición puede reutilizarse. Crear una instancia independiente por columna presentada y grilla, con servicios y `columnIndex` estable. El core mantiene cajas, anchos, orden, visibilidad, estado visual, navegación, reciclado y entrega de eventos. La extensión posee su contenido. No necesita accesor, valor formateado, comparador ni renderer de datos.

| Operación | Obligación |
|---|---|
| `mountHeader` opcional | Crear el control de cabecera en el host provisto. Mantenerlo sincronizado mientras exista la instancia. |
| `bindCell` | Recibir host y contexto con fila, origen y vista vigentes. Crear o conectar la presentación de esa vinculación. |
| `unbindCell` | Desconectar antes de reasignar o retirar el host. Liberar recursos y acciones correspondientes. |
| `activateViaKeyboard` opcional | Operar sobre el contexto actual, respetando modificadores y cancelación de entrada. |
| `destroy` | Tras liberar celdas, terminar suscripciones y recursos de cabecera e instancia una sola vez. |

Una fila retenida sigue vinculada. Un salto sólo necesita la nueva ventana. Reordenar o redimensionar conserva contenido común. Ordenar o reemplazar datos invalida contextos. Ocultar retira presentación e instancia y mostrar crea la necesaria para el estado actual. No capturar la identidad de una fila para usos posteriores a su desvinculación.

## Servicios e interacción

La extensión recibe el servicio compartido de [selección](07-selection.md), incluidas las operaciones de ancla y rango en índices de vista, suscripción con baja explícita y movimiento de celda actual por vista y columna. Las consultas de pertenencia usan origen. Leer el estado inicial y actualizar sólo controles montados ante cambios. Una suscripción liberada deja de recibir avisos. El mecanismo de agrupación de la columna integrada es privado. Consultá [tipos y funciones](../../docs/src/content/docs/referencia/extensiones.mdx).

Distinguir el control del resto de la celda o cabecera. La implementación reconoce `data-kdg-extension-interactive` en el control. Es necesario en las vistas propias actuales para evitar una segunda acción ordinaria. Su formalización está [pendiente](../BACKLOG.md). Mantener disponible la observación y cancelación del input de la grilla.

## Columna de selección

`createSelectionCheckboxColumn` devuelve una definición de extensión. Participa de orden, ancho, límites, resize manual, estilos y navegación. Por defecto el usuario no puede reordenarla. No aporta sorting ni autosize. Mantener las casillas alineadas y con el mismo estado que las filas incluso al desplazar, restaurar o cambiar el orden. El resize conserva instancias y selección.

En múltiple, cabecera desmarcada para ninguna, indeterminada para parcial y marcada para todas. En vacío mantenerla desmarcada y sin efecto. En única omitir el control de cabecera. La activación de fila, incluido Space, mueve la actual a esa celda y ejecuta la acción de selección una vez. Enter conserva el comportamiento general. La activación de cabecera no identifica una fila. Conservar el foco de navegación en la raíz y excluir las casillas de la secuencia interna de Tab.

## Vistas propias

La fábrica de fila recibe host y acción. Presenta estado, comunica activación con el Shift real y limpia en la liberación. La de cabecera recibe estado agregado y comunica activación sin elegir la operación. Se pueden personalizar por separado. Mantener una sola instancia visual por vinculación y actualizarla sin reconstruirla ante cada cambio. Una vista de framework puede usar su propio montaje y debe desmontarlo. Los estilos de la casilla nativa usan `.kdg-selection-checkbox`. La vista propia controla su DOM.

## Identidad de una acción

El clic identifica la fila del binding que lo recibió. El grid entrega primero el evento público. En el momento de ejecutar la acción del checkbox, antes de mover el current o modificar la selección, el core comprueba que el binding siga vigente y corresponda a la generación actual del dataset. Esto rige tanto para el control nativo como para la acción de fila entregada a una `checkboxView.row` custom. Con un binding vigente se aplican las reglas ordinarias de activación y cancelación.

Cada `setDataset()` abre una generación e invalida en ese momento las acciones de las anteriores, aunque coincidan el objeto dataset y el `sourceIndex`, o el batch difiera la reconciliación del DOM. Invocar una de esas acciones deja intactos el current y la selección de la generación vigente. Se conservan los cambios válidos del handler y sus notificaciones según las reglas de batching.

**Aceptación.** Con filas distintas en el índice 1 de A y B, hacer clic en el checkbox de esa fila de A y asignar B desde el handler público de `click`. La selección de B queda vacía. En una variante, el handler selecciona explícitamente la fila 2 de B tras asignarlo y al terminar sigue seleccionada únicamente la fila 2. Como control, un clic posterior sobre el checkbox de la fila 1 de B actúa una vez sobre B.

**Aceptación en batch.** Usar al menos tres filas y dos columnas con multiselección. Dentro de un batch exterior, hacer clic en el checkbox de la fila 1 de A. El handler público asigna B, selecciona la fila 2 y sitúa el current en la celda (2, 1). Después de la acción predeterminada, tanto dentro del batch como al cerrarlo, la selección debe ser `[2]` y el current debe seguir en (2, 1).

Repetir con la acción guardada por una vista custom de la fila 1 de A. Invocarla después de asignar el dataset y establecer selección y current, antes del cierre del batch. Probar ambas vías de activación también reasignando A directamente y haciendo A → B → A. En todos los casos se conserva el resultado del handler. Como control, activar el checkbox con su nuevo binding debe actuar una vez sobre la fila de la generación vigente.

**Interoperabilidad entre las entradas del paquete.** La regla de generación también rige si `createGrid` y `createSelectionCheckboxColumn` proceden de entradas distintas de la misma versión de `kdatagrid-core`. La selección y el current pertenecen al grid que recibió el clic. En una operación independiente, una activación válida que alterna la selección produce un único `selectionChange` con `reason: 'checkbox'`. Una acción invalidada por el cambio de generación conserva los efectos del handler, incluida la causa de sus cambios.

**Aceptación con el paquete compilado.** Ejecutar el caso de batch de esta sección con las cuatro combinaciones de entrada para el grid y la columna (ESM/ESM, ESM/CJS, CJS/ESM y CJS/CJS). Usar en cada combinación tanto el clic nativo como la acción guardada de la vista custom, en los recorridos A → B, A → A y A → B → A. La acción antigua debe dejar `[2]` y current (2, 1) antes y después del cierre. Luego, con el handler de reemplazo retirado y el batch cerrado, activar la fila 1 con su nuevo binding. Deben quedar seleccionadas las filas 1 y 2, el current en (1, 0) y un único aviso de selección de causa `checkbox`. Ejecutar contra las entradas distribuidas, sin instrumentación que sustituya los servicios internos.

## Aceptación adicional

Instanciar dos columnas desde una definición en dos grillas. Verificar independencia, altas y bajas al ocultar y destruir. Probar clic dentro y fuera del control, Space, Shift, modo único, vista vacía y cabecera parcial. Alternar por API con una fila retenida y volver a verla. Repetir con vistas propias e instrumentar liberaciones.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
