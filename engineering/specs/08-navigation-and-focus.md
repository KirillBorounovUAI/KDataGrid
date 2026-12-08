# Navegación, teclado y foco

**TL;DR** — La celda actual identifica el destino lógico. El foco DOM pertenece normalmente a la raíz. Revelar una fila conserva la alineación superior, incluso al enfocar un control interno.

## Destino lógico

`navigation.setCurrentCell(cell)` requiere una fila navegable y una columna visible. Por defecto procura revelarla. Con `{ ensureVisible: false }` sólo modifica el destino. `clearCurrentCell()` lo libera.

Al montar con datos, iniciar en la primera fila y primera columna visible. Ordenar conserva el par `sourceIndex`, `columnIndex`. Cambiar sólo su posición visual no emite un cambio de celda actual.

Sin filas o columnas visibles no hay destino de celda. Al ocultar la actual se aplica [visibilidad](03-columns.md). Desplazar la ventana por sí solo puede dejar la actual fuera de pantalla. Las órdenes que revelan una fila o celda usan [geometría](05-scrolling-and-geometry.md), incluida la corrección tras presentar contenido React.

## Teclas

Se ofrece primero el evento público cancelable. Usar posiciones de vista y orden visible de columnas, incluidas extensiones. Limitar movimientos en los bordes. Un movimiento horizontal o Tab conserva selección. Un movimiento de fila con flechas, página o extremo global selecciona exclusivamente el destino y fija ancla. Con Shift y multiselección extiende desde el ancla (el movimiento puede tomar la actual previa como origen si falta). Revelar el nuevo destino en los ejes correspondientes.

| Entrada | Acción predeterminada |
|---|---|
| Arriba / abajo | Una fila. Con Ctrl, primera o última. |
| Izquierda / derecha | Una columna. Con Ctrl, extremo horizontal. |
| Home / End | Extremo de la fila. Con Ctrl, primera o última celda de la vista. |
| F3 | Alternar el orden de la columna actual si es ordenable, con el mismo ciclo que un clic simple en su encabezado. |
| PageUp / PageDown, también con Ctrl | Una página según las filas completas al iniciar, al menos una. |
| Tab / Shift+Tab | Siguiente o anterior en orden por filas, cruzando columnas y filas. En los extremos permitir salir. |
| Enter | La activación del renderer tiene prioridad. Si falta, avanzar una fila en la columna, con selección normal. En la última, permanecer. |
| Space | Ofrecer la acción a la extensión actual con el modificador Shift. |
| Ctrl+A o Command+A | Seleccionar todo si el modo lo permite. En campos de texto se conserva la selección del editor. |

Sin celda actual, la implementación inicia con una tecla de navegación en la primera fila de la ventana y la primera columna visible cuando existen. Ver [API de navegación](../../docs/src/content/docs/referencia/navigation.mdx) y [selección](07-selection.md).

## Foco de un control y alineación de la primera fila

Cuando un control de una celda recibe foco, la decisión de navegar depende de dónde estaba el control antes del desplazamiento nativo que pudiera causar el navegador. Si ya estaba a la vista, se conserva la primera fila lógica, incluso si el borde inferior de su fila queda recortado. Si hace falta revelar el control, el grid navega por filas. En ambos casos, una vez resuelto el foco, el borde superior de la fila indicada por `getFirstVisibleRow()` coincide con el borde superior efectivo del área de datos. Si el navegador desplazó el contenido en píxeles, corresponde al grid restablecer la alineación. El mecanismo queda a elección de la implementación.

La referencia para medir la visibilidad es el borde físico donde el body recorta las filas. Ese borde conserva su posición aunque el contenido se desplace. El foco se evalúa sobre el control. En cambio, una llamada explícita a `ensureRowVisible()` aplica el criterio de fila completa si cabe. Las filas más altas se recortan sin scroll intrafila. El foco estable de navegación sigue regido por la recuperación de la raíz.

**Aceptación con foco real.** En dos instancias independientes, usar un área visible de 160 px, más de seis filas de 30 px en orden de origen y un enlace enfocable en la fila 5. Al inicio, la fila 0 está arriba y la fila 5 ocupa de 150 a 180 px. Las posiciones de la tabla son relativas al borde superior del área visible. Invocar `focus()` sobre el enlace y observar el resultado antes de ejecutar otra operación del grid.

| Posición inicial del enlace | Resultado al resolverse el foco |
|---|---|
| Entre 152 y 158 px, dentro de la parte visible de la fila 5 | La primera fila sigue siendo la 0 y comienza a 0 px. La fila 5 sigue parcialmente visible. Hay cinco filas completas. |
| Entre 170 y 176 px, dentro de la parte recortada de la fila 5 | El enlace queda a la vista mediante navegación por filas. La nueva primera fila comienza a 0 px y la fila 0 queda fuera del recorte. |

En ambos escenarios, medir los bordes de las filas y el recorte del body en el navegador, con una referencia independiente del contenido desplazable. Comparar el índice superior, `isRowVisible()` y `getFullyVisibleRowCount()` con esa geometría. Después, pedir `ensureRowVisible(0)` una sola vez. Debe devolver `true` y dejar la fila 0 completa y alineada. En la primera variante conserva la posición.

## Recorrido de Tab y foco estable de la raíz

**Entrada y salida con teclado.** La raíz es la parada de navegación de la grilla. Si las columnas exceden el ancho disponible, el área de filas conserva su desplazamiento horizontal sin introducir una parada adicional. Desde el control externo anterior, Tab entra en la raíz. Dentro de la grilla se aplica el recorrido por celdas del teclado. Desde la última celda, un solo Tab sale al control externo siguiente. Shift+Tab desde ese control devuelve el foco a la raíz y permite retroceder por las celdas. Desde la primera celda, un solo Shift+Tab sale al control externo anterior. Mientras se navega por teclado, la raíz recibe el foco real, de modo que el tema puede mostrar la señal de foco elegida por la aplicación.

**Foco recibido por un control de celda.** Un botón o enlace montado por un renderer puede recibir una llamada a `focus()` del consumidor. El control enfocado es la referencia para resolver su visibilidad según sus bordes. Una vez resuelta la interacción, `GridRoot` vuelve a ser el elemento activo y puede recibir la próxima tecla de navegación. Si el control estaba a la vista, la primera fila lógica conserva su posición. Cuando hace falta revelarlo, la grilla navega por filas y la primera fila visible queda alineada con el borde superior del área de datos. La restauración del foco respeta esa posición.

El foco programático por sí solo no activa el botón ni sigue el enlace. Cuando el usuario sí hace clic en uno de ellos, su acción se entrega exactamente una vez. Al concluir esa interacción, si se continúa en la grilla, el foco estable vuelve a la raíz. La implementación elige cómo coordinar el foco y el evento de activación. El consumidor sigue pudiendo salir de la grilla por los límites del recorrido de Tab.

## Visibilidad del destino después del clic

**Al presionar y durante el clic.** El origen es el control de celda que recibe el gesto. El destino es el otro control de celda que la aplicación enfoca explícitamente desde un handler de `mousedown` o `click` de ese origen. La transferencia de foco se procesa normalmente. Lo que se difiere es el ajuste de la posición vertical de la grilla por esa transferencia. El origen conserva su posición mientras el botón está presionado y durante el despacho del clic, para que la aplicación pueda recibirlo y completar su acción una sola vez.

**Al completarse el clic en el origen.** Una vez que los handlers han podido elegir el destino definitivo, la grilla evalúa su visibilidad en la geometría de ese momento. Si ya está a la vista según los bordes efectivos, conserva la primera fila lógica, incluso si parte de la fila del destino queda recortada. Si necesita revelarlo, aplica el desplazamiento por filas y deja la primera alineada con el borde superior del área de datos. El resultado debe poder observarse antes de otra entrada del usuario. El destino sirve de referencia aunque el core ya haya devuelto el foco estable a la raíz al terminar la interacción. Revelarlo no implica reenfocarlo ni activarlo.

**Destino modificado.** Si la aplicación enfoca varios controles durante el gesto, sólo cuenta el último que pidió enfocar. Un destino posterior reemplaza al anterior, incluso si la primera transferencia ocurrió en `mousedown` y la segunda en `click`. Si al resolver el clic ese último control se desmontó o dejó de representar la celda de destino, se descarta el ajuste. Si la aplicación transfirió el foco fuera de la grilla, por ejemplo al abrir un diálogo, la grilla conserva la posición y respeta el foco externo. Ninguno de estos casos reactiva un destino anterior.

**Gesto interrumpido y limpieza.** Si se cancela el gesto o se suelta fuera sin que se complete el clic en el origen, se descarta el desplazamiento pendiente. El siguiente gesto empieza sin destino heredado. Cancelar la acción nativa de un enlace mediante `preventDefault()` en un clic que sí se entregó al origen no equivale a cancelar el gesto. Al destruir la instancia termina también cualquier ajuste pendiente de esa instancia. El mecanismo para asociar la petición de foco con el gesto queda a criterio de la implementación.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
