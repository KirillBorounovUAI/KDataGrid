# Foco y clic

**TL;DR** — Verificar el foco DOM, el destino lógico, el clic y los bordes por separado. Aplicar el [contrato de navegación](../specs/08-navigation-and-focus.md).

**Tab en ambas direcciones.** Usar dos botones externos en el orden del documento, uno antes y otro después de la grilla. Repetir el recorrido con las mismas filas y columnas en un contenedor donde todas quepan y en otro donde exista desplazamiento horizontal. La reproducción de partida usa 100 filas, tres columnas de 240 px y contenedores de 900 y 480 px. Registrar el rango horizontal real para identificar cada variante.

| Acción | Resultado esperado en ambos anchos |
|---|---|
| Pulsar Tab desde el botón anterior | El foco entra en la raíz. |
| Con la última celda como actual y la raíz enfocada, pulsar Tab una vez | El botón siguiente recibe el foco. |
| Desde ese botón, pulsar Shift+Tab una vez y observar antes de pulsar otra tecla | El foco está en la raíz y se aplica la señal de teclado prevista por el tema de prueba. |
| Pulsar Shift+Tab de nuevo | La celda actual retrocede a la columna anterior y el foco permanece en la raíz. |
| Con la primera celda como actual y la raíz enfocada, pulsar Shift+Tab una vez | El botón anterior recibe el foco. |

**Botón y enlace del consumidor.** Usar un renderer DOM en Vanilla y un renderer React en el adaptador. Colocar un botón y un enlace visibles y enfocables por programa en celdas de datos. La prueba puede usar `tabIndex=-1` en ambos para aislar el foco programático del recorrido secuencial. Repetir con las dos anchuras.

| Acción | Resultado esperado |
|---|---|
| Con la grilla montada, llamar a `focus()` sobre cada control por separado | Al estabilizarse la interacción y antes de otra entrada, `document.activeElement` es la raíz. La primera fila conserva su posición. El contador de activaciones del control sigue en cero. |
| Hacer clic una vez en el botón y, por separado, en el enlace | El control correspondiente registra una sola activación. La raíz recupera el foco estable. Para medir el enlace en el mismo documento, su handler de prueba cuenta el clic y cancela únicamente la navegación externa. |
| Repetir los dos escenarios geométricos de visibilidad con el enlace de la fila 5, primero en la parte visible y después en la parte recortada | En el primero permanece arriba la fila 0. En el segundo el enlace queda a la vista mediante navegación por filas. En ambos, la primera fila visible queda alineada arriba y el foco estable está en la raíz. |

**Montaje y observación.** Usar la misma build en Vanilla y React, con un renderer DOM y uno del adaptador. Preparar filas de 30 px, un área visible de 160 px, un control de origen en la fila 0 y un enlace montado en la fila 5. Empezar con la fila 0 alineada arriba y contar por separado las activaciones de origen y destino. Usar un gesto de ratón con presión, pausa y liberación. Registrar la primera fila y el rectángulo del enlace antes del gesto, mientras se mantiene presionado, dentro del handler de clic después de la transferencia si la hay, y al estabilizarse el resultado antes de otra entrada. Medir los rectángulos respecto del borde físico del área de filas.

**Transferencia a un solo destino.** Ejecutar las dos filas de la tabla tanto si el origen invoca `focus()` en `mousedown` como si lo hace en `click`. En los cuatro recorridos, la fila 0 sigue arriba durante la presión y mientras se procesa el clic. El origen recibe un clic, el destino registra cero activaciones y la raíz conserva el foco estable al finalizar.

| Posición inicial del enlace de la fila 5 | Resultado después del clic |
|---|---|
| Entre 152 y 158 px, en la parte visible de la fila | La fila 0 sigue a 0 px y el enlace permanece visible en su posición. |
| Entre 170 y 176 px, en la parte recortada | La fila 1 queda a 0 px y el enlace queda visible entre 140 y 146 px. |

**Cancelación, reemplazo y foco externo.** Ejecutar cada recorrido desde la posición inicial en ambas integraciones.

| Recorrido | Resultado esperado |
|---|---|
| Enfocar el destino recortado desde `mousedown`, mover el puntero fuera del origen y soltar sin hacer clic en él. Después, hacer un clic ordinario sin transferencia. | El gesto interrumpido deja cero clics en el origen y la fila 0 arriba. El clic posterior se entrega una vez y conserva la posición. |
| Enfocar el enlace recortado al presionar y otro control ya visible en el handler de clic. Repetir invirtiendo los destinos. | Con el último destino visible se conserva la fila 0 durante todo el recorrido. Con el último destino recortado se revela sólo ese control después del clic. |
| Enfocar sucesivamente dos destinos internos, el primero recortado. Desmontar el último antes de que termine el handler de clic, dejando intacta la geometría de las filas. | La fila 0 sigue alineada arriba. Ningún desplazamiento posterior recupera el primer destino ni sigue al control retirado. |
| Enfocar el enlace recortado al presionar y, en el handler de clic, abrir un diálogo y enfocar su botón fuera de la grilla. | El origen se activa una vez, la fila 0 permanece arriba y el botón del diálogo mantiene el foco al estabilizarse. |
| Enfocar el enlace recortado desde un handler de clic que cancela la acción nativa del origen. Permitir que la grilla recupere por sí misma el foco estable. | El clic se entrega una vez. El destino queda visible, la fila 1 alineada arriba y el foco en la raíz. |
| Destruir o desmontar la instancia en el handler después de solicitar la transferencia. Montar otra en el mismo contenedor. | La grilla nueva conserva su posición inicial y el foco no se redirige por el gesto de la instancia retirada. |

Repetir como controles el clic ordinario sobre un control visible y la llamada directa a `focus()` sobre un enlace recortado de visibilidad. Registrar revisión o árbol, navegador, tipo de entrada y resultados por integración. Distinguir en cada observación la entrega del clic, la posición vertical y el elemento con foco.

## Fin efectivo del clic

- **Clic interceptado antes del origen.** El botón recibe cero clics. Un clic ordinario posterior conserva la posición, sin recuperar el destino descartado. Como control, si el botón recibe el clic y su handler detiene la propagación después de enfocar un enlace recortado, el enlace se revela al finalizar.
- **Diálogo abierto al final del mismo clic.** El listener de `window` todavía encuentra la fila 0 arriba al entrar. El botón de origen recibió un clic y el botón del diálogo conserva el foco al terminar.
- **Destino trasladado a otra columna.** Comprobar que el mismo enlace cambió de celda dentro de la fila 5 y que la fila mantuvo su geometría. El enlace trasladado queda sin activar y la grilla conserva la posición. Como control, si el enlace recortado sigue en su celda, la fila 1 queda alineada arriba y el enlace queda visible.

Probar también la sustitución tardía del destino en ambos órdenes. Controlar el foco activo al acabar, después de microtareas y tras tres frames. Repetir con dos instancias, captura perdida, clic cancelado y destrucción.
