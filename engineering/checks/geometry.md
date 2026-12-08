# Geometría, navegación y barra

**TL;DR** — Ejecutar en Vanilla y React con layout real. Comparar los efectos de una sola acción al volver y tras completar la presentación. El [contrato geométrico](../specs/05-scrolling-and-geometry.md) define cuándo corregir.

## Ventanas y límite final

**Aceptación.** Con un viewport de 184 px, hacer crecer el contenido hasta dejar una fila montada de 227 px enteramente por debajo. Pedir su visibilidad. La operación devuelve `true`, `isRowVisible(sourceIndex)` devuelve `true` y la geometría muestra parte de la fila. Repetir con una fila de 184 px que pueda ocupar el viewport completo y verificar sus dos bordes. Volver a pedir visibilidad sobre esa fila ya visible también devuelve `true`. Las medidas son datos del caso.

**Aceptación con bordes fraccionarios.** En un viewport de 184 px, situar una fila de 139,25 px con su borde superior a 45,25 px del inicio del área visible. Su borde inferior queda a 184,5 px. La fila es visible pero todavía no cuenta como completa. `ensureRowVisible()` debe devolver `true` y dejar los dos bordes dentro del viewport. Verificar los bordes con la geometría del navegador. Una segunda llamada devuelve `true` y conserva la posición.

**Aceptación de salto lejano.** Partir del inicio de una vista en orden de origen con 50.000 filas, un viewport de 1.164 px y `minRowHeight: 1`. Las primeras 1.500 filas miden 1 px cada una y las restantes, 200 px. Con una selección previa, llamar a `ensureRowVisible(20000)`. Debe devolver `true`, dejar por completo la fila 20.000 dentro del viewport y preservar la selección. `isRowVisible(20000)` devuelve `true`. Registrar los bindings de fila creados durante el salto para comprobar que el grid alcanza el destino sin recorrer las ventanas que separan ambas posiciones. Como control del ajuste final, repetir desde el inicio con la última fila y verificar su visibilidad completa y la posición final admitida por el límite final.

**Resultado al terminar la llamada.** Si la altura de una fila cambia al ocupar su posición definitiva en el DOM, cuenta el layout resultante de esa reconciliación. En un layout estable, al volver de la primera llamada a `ensureRowVisible()` deben coincidir el retorno, la geometría y el criterio de visibilidad de esta sección. Una medición provisional puede orientar el salto. Si el destino quedó recortado pese a caber, el grid completa el ajuste dentro de esa misma llamada.

**Aceptación con un destino de 1 px.** Preparar 50.000 filas con `minRowHeight: 1`, viewport de 1.164 px y una sola columna cuyo renderer registre por `sourceIndex` sus invocaciones y cleanups. Todas las filas miden 200 px salvo la objetivo, de 1 px. Desde la primera fila, tomar el conteo inicial y pedir el índice 1.000. Repetir en otra instancia con la fila corta en el índice 20.000. En cada caso se comprueban dos resultados por separado.

1. La primera llamada devuelve `true`, la fila queda completa y se conserva la selección.
2. La traza de altas y liberaciones muestra trabajo local para montar y medir la ventana de destino. Con la misma distribución de alturas alrededor de ambos objetivos, aumentar la distancia conserva esa propiedad. Recorrer las filas 6 a 1.001 en el primer salto o crear 1.166 bindings en el segundo para dejar siete filas montadas son fallos conocidos. El número exacto de filas de prueba queda a criterio de la implementación.

**Aceptación.** Usar 100 filas en orden de origen y un área visible de 160 px. Aplicar un estilo por posición que haga medir 20 px a la primera fila del DOM y 60 px a cada una de las demás. Comprobar esas alturas efectivas después de cada reconciliación. Ejecutar cada recorrido desde la fila 0.

| Operación | Primera fila al terminar | Resultado geométrico |
|---|---|---|
| `ensureRowVisible(3)` | 1 | La fila 3 pasa de 140–200 a 80–140 px. La llamada devuelve `true`. Repetirla conserva la posición. |
| `setFirstVisibleRow(99)`, `ensureRowVisible(99)` o `scrollRows(99)`, por separado | 97 | Las filas 97, 98 y 99 miden 20, 60 y 60 px. La última termina a 140 px. Quedan 20 px libres y la llamada de `ensureRowVisible` devuelve `true`. |

En el primer caso, avanzar hasta la fila 2 mueve una fila de más. En el segundo, dejar arriba la 98 desperdicia 80 px aunque cabe otra fila completa. Con la 96 arriba, el borde inferior de la última llegaría a 200 px.

**Aceptación con dos orígenes.** Usar un área de datos de 160 px y 100 filas en orden de origen, numeradas desde cero. Todas miden 30 px, salvo la 97, que mide 120 px sólo cuando queda primera. En una segunda variante, la 96 también cambia de altura y mide 65 px sólo cuando queda primera. Usar alturas efectivas de fila, incluidos sus bordes. En ambas variantes, ejecutar cada recorrido desde el origen indicado, con el layout estable y una columna con renderer de lifetime `logicalCell`.

| Primera al inicio | Llamada | Primera al volver | Resultado observable |
|---|---|---|---|
| 92 | `setFirstVisibleRow(97)` | 95 | Devuelve `true`. Las filas 95–97, comunes a ambas ventanas, conservan su binding. |
| 0 | `setFirstVisibleRow(97)` | 95 | Devuelve `true`. La ventana final coincide con la del recorrido cercano. Se monta con trabajo local en el destino. |
| 92 | `scrollRows(5)` | 95 | Devuelve `true`. La solicitud relativa produce el mismo ajuste y conserva los bindings comunes. |
| 95 | `setFirstVisibleRow(97)` | 95 | Devuelve `false`. Las cinco celdas comunes conservan su binding. |

En todos los recorridos, al volver de la llamada, la fila 95 empieza a 0 px, la 99 ocupa de 120 a 150 px y hay cinco filas completas. Con la 94 arriba harían falta 180 px. Con la 97 arriba también harían falta 180 px para mostrar la última completa. En la segunda variante, con la 96 arriba entrarían cuatro filas en 155 px. Elegir esa posición por los 5 px adicionales de ocupación violaría el límite. Registrar las invocaciones y los cleanups por binding durante la llamada. Cada celda común conserva su identidad con cero invocaciones y cero cleanups adicionales.

**Aceptación con layout estable.** Usar 100 filas en orden de origen, área útil de 160 px, `minRowHeight: 24` y una columna con renderer `logicalCell`. Cada fila mide 30 px salvo cuando se cumple la condición de la tabla. Ejecutar cada llamada desde la fila 0 y desde la 92 en recorridos independientes.

| Condición que lleva una fila a 120 px | Llamada | Resultado en ambos orígenes al volver |
|---|---|---|
| La 97 es la primera fila. Ejecutar con `.kdg-row:first-child` y repetir con `.kdg-row:nth-child(1 of.kdg-row)`. | `setFirstVisibleRow(97)` | `true`. La primera es la 95, alineada a 0 px. Hay cinco filas completas y la 99 ocupa 120–150 px. |
| La 99 ocupa la segunda posición, bajo `.kdg-row:nth-child(2)`. | `setFirstVisibleRow(99)` | El mismo retorno, primera fila, conteo y bordes. Con la 98 arriba también se vería la última completa, pero cabrían sólo dos filas. |

Comprobar al volver y tras tres frames que la ventana sigue en 95–99. Desde la 92, los bindings 95–97 deben continuar con cero renders y cleanups adicionales. Desde la 0, la traza puede incluir las filas vecinas necesarias para medir el destino. Rigen el montaje directo y el control de 5.000 filas de esta sección.

**Aceptación.** Usar 100 filas (índices 0–99), un área de datos de 160 px y `minRowHeight: 24`. Todas miden 30 px salvo la 97, que mide 120 px excepto cuando ocupa el tercer lugar entre las filas del DOM, donde mide 30 px. Preparar por separado la fila 0 y la 92 como primera y ejecutar `setFirstVisibleRow(97)` desde cada origen. En ambos casos devuelve `true`, la 95 queda alineada a 0 px y hay cinco filas completas. La 99 ocupa de 120 a 150 px respecto del borde superior del área de datos. Comprobar el resultado al retorno y tras tres frames. Con la 95 arriba las cinco suman 150 px. Desde cualquier índice anterior, incluso seis filas a 30 px superarían los 160 px.

**Barrido por posición.** Con la misma geometría, elegir sucesivamente una fila especial de la 94 a la 99. Mide 120 px sólo cuando ocupa la posición elegida del DOM (primera, segunda, tercera o cuarta). Para cada configuración, preparar por separado los orígenes solicitados 0, 92, 94 y 95. Probar los destinos 94 a 99 tanto con `setFirstVisibleRow` como con `scrollRows`, calculando el desplazamiento desde la primera efectiva de la preparación. Son 1.152 llamadas. Para obtener el límite esperado con las alturas conocidas de la prueba, sumar para cada candidata las alturas desde ella hasta la 99, aplicando el estilo especial en la posición que ocuparía. El menor índice cuya suma cabe en 160 px es el límite. La primera efectiva debe ser el menor entre el destino solicitado y ese límite. Verificar también la identidad de cada binding común.

**Barrido con la condición invertida.** Repetir las 1.152 llamadas del barrido por posición de esta sección. La única diferencia es que la fila especial mide 120 px en todas las posiciones salvo la elegida, donde mide 30 px. Calcular el límite esperado para cada configuración sumando las alturas que corresponden a cada candidata. Cada llamada debe dar la primera efectiva esperada y conservar los bindings comunes. Toda discrepancia cuenta como fallo de aceptación.

## Presentación inicial

**Montaje común.** Usar 100 filas en orden de origen, mínimo de 24 px y contenido estático que deje cada fila en 30 px. Ejecutar cada recorrido en instancias nuevas de Vanilla y React de producción con la misma geometría. Antes de navegar, estabilizar el origen. Registrar el retorno y la primera fila en la misma tarea que la llamada. Medir después del montaje inicial y su ajuste, comprobando que el contenido pertenece al registro solicitado. Medir los bordes en píxeles respecto del área física de filas y registrar la secuencia de cambios de primera fila. El resultado final debe observarse sin una segunda llamada, sin nueva entrada y con la primera fila a 0 px.

| Pedido | Área y origen | Resultado después del montaje |
|---|---|---|
| `ensureRowVisible(99)` | 160 px, desde la 0 | Devuelve `true`. Queda primera la 95 y la 99 ocupa de 120 a 150 px. Se conserva la selección previa. |
| `setFirstVisibleRow(99)` | 140 y 149 px, cada altura desde la 0 y desde la 92 | En los cuatro recorridos queda primera la 96 y la 99 ocupa de 90 a 120 px. Una quinta fila de 30 px no cabe. |
| Operaciones en el interior del dataset | 160 px, primera fila 40 estabilizada, pedir la 42 en instancias independientes | `ensureRowVisible(42)` conserva arriba la 40 porque la 42 ya cabe completa. `setFirstVisibleRow(42)` coloca arriba la 42. Ambas posiciones se mantienen tras el montaje. |

**Interrupción y cierre.** Para cada operación, provocar un montaje diferido y navegar a otra posición válida antes de que se aplique el ajuste pendiente. Verificar que montar o retirar las celdas del primer pedido no devuelve la grilla a ese destino. Como controles de limpieza, sustituir el dataset y destruir la instancia con una solicitud pendiente en recorridos independientes. No debe aparecer un cambio de posición atribuible a la solicitud antigua en el nuevo dataset ni en una instancia posterior.

**Límite del ajuste.** En las trazas anteriores contar separadamente el posicionamiento de la llamada y cualquier corrección por montaje. Después del retorno puede haber como máximo una corrección de posición por ese pedido. Si la posición ya cumple, debe haber cero. Como control, cambiar la altura de contenido ya montado después de completar un pedido sobre una fila interior. Aplicar el límite final sin volver a perseguir la fila solicitada.

## Corrección pendiente

Usar una instancia nueva por recorrido, con 100 filas en orden de origen (0–99), mínimo de 24 px y alturas estáticas. Las medidas indicadas incluyen los bordes de fila. Estabilizar el origen, registrar los cambios de primera fila y medir respecto del área física de datos. Ejecutar en React de producción y en Vanilla con la misma geometría. La primera fila final debe quedar a 0 px.

| Caso | Acción | Resultado exigido |
|---|---|---|
| A. Salto entre filas de distinta altura | Área de 160 px, origen 0. Las filas 0–89 miden 72 px y las 90–99 miden 30 px. Llamar una vez a `setFirstVisibleRow(99)`. | Primera fila 95. Caben exactamente cinco filas completas. La 99 ocupa 120–150 px. Repetir en otra instancia con una sola llamada a `ensureRowVisible(99)` debe dar la misma geometría y preservar la selección. |
| B. Dos pedidos de visibilidad | Área de 160 px, filas de 30 px, origen 0. Llamar dos veces a `ensureRowVisible(99)` en la misma tarea. | Primera fila 95. La 99 ocupa 120–150 px. Se conserva la selección. |
| C. Dos pedidos de primera fila | Área de 140 px, filas de 30 px, origen 92. Llamar dos veces a `setFirstVisibleRow(99)` en la misma tarea. | Primera fila 96. La 99 ocupa 90–120 px. Con la 95 arriba, la última fila terminaría en 150 px. |
| D. Ida y vuelta antes del montaje | Área de 160 px, filas de 30 px, origen 0. En la misma tarea, llamar a `ensureRowVisible(99)`, anotar la primera fila al retornar, ejecutar `scrollRows(-1)` y luego `scrollRows(1)`. | Los dos desplazamientos mueven una fila cada uno. La primera fila elegida al volver se conserva después del montaje. En la reproducción React, 94 → 93 → 94 debe terminar en 94. Si la llamada inicial ya deja la 95, el recorrido 95 → 94 → 95 debe terminar en 95. |

En A, B y C, contar por separado los movimientos síncronos y cualquier ajuste tras el último retorno. Se admiten **cero** ajustes posteriores si el resultado ya cumple, o **uno** si hace falta completarlo. Comprobar el contenido y ambos bordes de la fila 99 después del montaje, sin enviar otra orden. En D debe haber **cero** ajustes atribuibles al pedido original después de la ida y vuelta. Como control, empezar con `scrollRows(94)` y hacer la misma ida y vuelta debe conservar la 94.

Para cada recorrido usar una instancia nueva, 100 filas en orden de origen (0–99), mínimo de 24 px y contenido estático. Las alturas incluyen los bordes. Estabilizar el origen y ejecutar en Vanilla y React de producción.

Registrar el retorno o la excepción de cada llamada, la primera fila en ese momento y los cambios posteriores con su causa. Medir la posición final una vez completados el montaje y el ajuste de geometría, sin otra entrada. Comprobar la identidad del contenido, la selección previa, la primera fila a 0 px y los bordes respecto del área física de datos. Distinguir los movimientos de las llamadas de cualquier ajuste posterior.

### E. Límite independiente del origen y de las alturas recicladas

Las filas 0–49 miden 80 px. Para cada índice de 50 a 99, usar 24, 42, 60 o 78 px según el resto de dividir **el índice de origen** por cuatro (0, 1, 2 o 3). Llamar una vez a `setFirstVisibleRow(99)` desde cada origen indicado.

| Área de datos | Primera fila de origen | Primera fila final | Bordes de la 99 |
|---|---|---|---|
| 179 px | 0 | 98 | 60–138 px |
| 180 px | 0, 94 y 97 | 97 | 102–180 px |
| 181 y 200 px | 0 | 97 | 102–180 px |

Repetir desde la 0 en 180 px cambiando únicamente las alturas de las filas 0–49 a 60 px y luego a 90 px. En ambas variantes queda arriba la 97. Con 179 px falta un píxel para incluirla. Aun con 200 px, agregar también la 96 exigiría 204 px.

### F. Un pedido válido entre la presentación y el ajuste

Área de 160 px, origen 0. Las filas 0–89 miden 72 px y las 90–99 miden 30 px. Llamar a `setFirstVisibleRow(99)` y programar `ensureRowVisible(99)` como reacción a una promesa ya resuelta. Repetir con `queueMicrotask`. Como controles, ejecutar ambas llamadas seguidas y, en otra instancia, ejecutar la segunda en el frame siguiente.

En los cuatro recorridos, `ensureRowVisible(99)` devuelve `true`. Al terminar queda la 95 arriba y la 99 completa en 120–150 px. Un cambio posterior a la 94 que recorta la 99 incumple el caso, cualquiera sea la causa registrada en el evento.

Registrar qué contenido estaba presentado al entrar al segundo pedido. En la reproducción React, la 98 y la 99 ya mostraban sus registros y aún faltaba el ajuste de la 98 a la 95. Si la implementación resuelve el ajuste junto con la presentación, registrar que la posición ya estaba completa. Si existe un intervalo entre ambos pasos, comprobar el pedido dentro de ese intervalo.

**Control de sustitución.** Repetir el recorrido de la promesa cambiando la segunda llamada a `setFirstVisibleRow(40)`. Debe quedar arriba la 40. Con este control se detecta una corrección que siga aplicando el primer destino.

### G. El índice inválido conserva el pedido anterior

En un área de 160 px desde la 0, ejecutar las dos llamadas seguidas y capturar la excepción de la segunda. Repetir cada recorrido con la primera llamada sola como control.

| Alturas | Primer pedido | Pedido rechazado |
|---|---|---|
| Todas las filas de 30 px | `ensureRowVisible(99)` | `ensureRowVisible(-1)` |
| Las del caso F | `setFirstVisibleRow(99)` | `setFirstVisibleRow(100)` |

En ambos recorridos con rechazo se observa `RangeError`. El resultado final debe coincidir con el control correspondiente, con la 95 arriba y la 99 en 120–150 px. Verificar que la llamada rechazada preserve la posición en el momento del error y permita terminar cualquier ajuste pendiente del primer pedido.

**Dos pasos posteriores a la presentación.** Si después de `setFirstVisibleRow(99)` se ejecutan dos pasos opuestos en una promesa, cada paso toma la posición vigente al recibirlo. En la secuencia 0 → 98 → 94 → 95, el último pedido elige la 95. Al estabilizar debe conservarse esa fila.

### Matriz de alturas por origen

Usar el mismo montaje y la llamada única del caso E. Cada línea identifica un recorrido por integración. Las alturas y el área se expresan en píxeles. Cuando se indica una excepción, prevalece sobre la altura del tramo.

| Alturas por índice | Área | Origen | Primera fila final |
|---|---:|---:|---:|
| 0–89 de 72, resto de 30 | 160 | 0 | 95 |
| 0–89 de 72, resto de 30 | 149 | 0 | 96 |
| 0–95 de 72, resto de 30 | 149 | 92 | 96 |
| 0–49 de 120, resto de 24, fila 95 de 80 | 149 | 0 | 96 |
| 0–49 de 85, resto de 26, fila 95 de 100 | 160 | 0 | 96 |
| 0–49 de 85, resto de 26, fila 95 de 100 | 140 | 92 | 96 |
| 0–49 de 60, resto de 25, fila 95 de 31 y fila 96 de 51 | 160 | 0 | 95 |
| Distribución inicial de E | 140 | 0 | 98 |
| Distribución inicial de E | 180 | 0 | 97 |
| 0–94 de 90, resto de 28, fila 96 de 60 | 160 | 90 | 96 |

Cuando un recorrido coincide con otro de la aceptación, basta registrar una ejecución por integración sobre la misma compilación.

## Navegación y arrastre

**Medición común.** Usar instancias independientes de Vanilla y React de producción con layout real. Salvo indicación, usar 100 filas en orden de origen desde cero, mínimo de 24 px, una columna y origen 0 estabilizado. Las alturas son efectivas, incluidos los bordes. Medir respecto del área física de filas. Para teclado, enfocar la raíz y establecer la celda de partida sin desplazar la ventana. Usar las entradas públicas y gestos de navegador. Indicar cuándo se emula el tacto.

Registrar posición y retorno síncronos, orden de entradas, eventos y causas, contenido montado y posición tras el montaje y la geometría resultante. Comprobar la identidad de la fila solicitada, sus bordes y la alineación superior de la primera fila. Obtener el resultado sin repetir la orden. Distinguir cada paso de un gesto de la corrección posterior que pueda corresponderle. Contar también los cambios posteriores al retorno que se entreguen con otra causa.

### A. Revelar una celda y conservar los efectos de la acción

| Distribución | Alturas por índice | Área | Primera fila final al revelar la 99 | Bordes de la 99 |
|---|---|---|---|---|
| A1 | 0–89 de 72 px, resto de 30 px | 160 px | 95 | 120–150 px |
| A2 | 0–49 de 80 px. Desde la 50, usar 24, 42, 60 o 78 px según el resto de dividir el índice de origen por cuatro, de 0 a 3 | 180 px | 97 | 102–180 px |

1. En ambas distribuciones, llegar a la 99 por separado con `Ctrl+End`, `Ctrl+↓`, `navigation.setCurrentCell` con sus opciones predeterminadas y `viewport.ensureCellVisible`. Para las dos llamadas usar la celda de la fila 99, columna 0. Las tres primeras vías dejan actual esa celda. `ensureCellVisible` conserva la celda actual previa. Usar las dos operaciones de fila de presentación inicial como controles del destino final.
2. En A2, situar arriba la 92 y hacer actual la 95. Pulsar `PageDown`. Hay tres filas completas y la actual pasa a la 98. Debe quedar la 96 arriba y la 98 en 66–126 px. Repetir con `Ctrl+PageDown` con el mismo efecto. En un recorrido ascendente desde la 94 con esa fila actual, `PageUp` lleva la actual a la 91 y la deja arriba.
3. Con multiselección y anchor explícito en la 92, probar `Ctrl+Shift+End` en A2. Comprobar el rango 92–99, la celda actual y la posición final de la tabla. Verificar el anchor reduciendo el rango con Shift. Contrastar la selección y sus avisos con la acción equivalente en Vanilla.
4. Como control interior, usar un área de 150 px, las primeras cinco filas de 30 px y las restantes de 90 px. Desde la última celda de la 4, probar por separado flecha abajo, Tab cuando cambia de fila y Enter cuando navega. La 5 queda completa en 60–150 px con la 3 arriba. Comprobar la vuelta con la acción inversa aplicable. Con `setCurrentCell` hacia la 5 y `ensureVisible: false`, la primera sigue siendo la 0.
5. Repetir una navegación por celda con sorting que cambie el índice de vista y con una columna inicialmente fuera del área horizontal. Verificar identidad de origen y visibilidad en ambos ejes. Mover luego el eje horizontal antes de completar un ajuste vertical y comprobar que se conserva la elección más reciente. Controlar una columna oculta, una tecla cancelada y Enter que activa un control con Enter.

### B. Desplazar la ventana una sola vez

En estos recorridos conservar celda actual, selección, anchor y posición horizontal. En las entradas relativas anotar la primera fila y el paso efectivo de origen.

| Recorrido | Resultado final |
|---|---|
| En A1 y A2 ejecutar `scrollRows(99)` desde la 0. | Primera y bordes de la 99 según la tabla A. |
| En A2, primera 92, ejecutar `scrollPage('down')` o hacer clic debajo del deslizador. | La primera pasa a la 95. Son tres pasos desde la 92. |
| Con área de 145 px, filas 0–94 de 24 px y resto de 30 px, primera 93, repetir las dos acciones anteriores. | Las cinco filas completas de origen piden la 98. El límite deja la 96 arriba y la 99 en 90–120 px. |
| En A2 desde la 92, avanzar diez filas con la rueda y, en otra instancia, mediante un gesto táctil vertical. | Primera 97 y fila 99 en 102–180 px. |
| Repetir los dos gestos desde la 92 con todas las filas de 30 px y área de 140 px. | Primera 96 y fila 99 en 90–120 px. |

Verificar también el sentido ascendente con `scrollRows`, página, pista, rueda y tacto desde una posición que permita retroceder. Probar pulsos acumulados por debajo y por encima del umbral, varios pasos antes de la presentación y cambio de dirección. Registrar los pasos que la configuración acepta. Por ejemplo, en una zona interior uniforme, dos avances de tres filas desde la 40 y un retroceso de una deben dejar la 45 arriba. Comprobar también una fila más alta que el área y una página con cero filas completas, que avanza al menos una fila si hay recorrido.

### C. Vigencia, interrupción y limpieza

- En A1, solicitar la celda de la 99 y, antes de la corrección, pedir la 40 como primera. Repetir en orden inverso. En el primer recorrido prevalece la 40. En el segundo se revela la 99. Cubrir llamadas seguidas y un pedido entre la presentación y el ajuste cuando exista ese intervalo. Incluir una sustitución entre una entrada de teclado y una llamada de API.
- Interrumpir una navegación pendiente desplazándose una fila y volviendo al mismo índice. Comprobar la posición elegida tras la vuelta, incluso dentro de un batch. En otro recorrido rechazar un índice fuera de rango y comprobar la excepción y la terminación del pedido válido. Repetir la sustitución con un pedido válido que conserve provisionalmente la posición.
- Verificar en las trazas la causa del ajuste, la entrega neta por concepto en batch y la ausencia de una segunda selección, activación o transferencia de foco atribuible a la corrección. En una acción ya resuelta debe haber cero ajustes posteriores. En las demás se admite a lo sumo uno por pedido vigente.
- Cambiar la vista por sorting, reemplazar el dataset conservando índices y destruir con trabajo pendiente, en recorridos separados. Verificar la posición según cada transición y que una entrega tardía carezca de efecto sobre la vista nueva o una instancia posterior. Incluir cero columnas visibles y una vista vacía sin filas visibles.

### D. Extremos y representación de la barra

Usar un arrastre real. Medir el borde del deslizador y el de la pista en las mismas coordenadas, conservando las fracciones y registrando el redondeo del navegador. Verificar la coincidencia con el fondo y la ventana de destino por separado. Repetir el acceso al final por API y por teclado para comprobar la representación de la barra sin arrastre.

| Montaje | Resultado al llevar el deslizador al fondo |
|---|---|
| Siete filas, área de 150 px, filas 0–4 de 30 px y 5–6 de 65 px. | Primera 5. La 6 ocupa 65–130 px. Al iniciar caben cinco filas, pero detenerse en la 2 deja la última fuera de vista. |
| 100 filas, área de 180 px, filas 0–89 de 30 px y las diez últimas de 80 px. | Primera 98. La 99 ocupa 80–160 px. |
| A1 y A2, por separado. | Los resultados de la tabla A, con el deslizador contra el fondo incluso cuando en el destino caben más filas que al inicio. |

Comprobar la vuelta al extremo superior y la coincidencia con la primera fila 0. Cubrir alturas uniformes, una última fila más alta que el área, una sola fila, todas las filas visibles y una pista corta donde intervenga el mínimo visual. Con una última fila más alta que el área debe poder llegarse a ella alineada arriba. Tras cambiar la altura del contenedor entre gestos, comprobar el nuevo recorrido y ambos extremos.

### E. Arrastre continuo, inversión y coste

1. En una vista con alturas distintas, tomar el deslizador fuera de su centro. Recorrer varias posiciones interiores en ambos sentidos sin soltar, alcanzar el fondo, rebasarlo y volver a las mismas coordenadas. Repetir con movimientos seguidos y con pausas suficientes para presentar las celdas. Registrar pista, tamaño, punto de agarre, fracción, escala aplicable y primera fila. Con la geometría estable, una misma muestra debe resolver el mismo destino en ese gesto. Comprobar el redondeo y la monotonía. El tamaño permanece estable al cruzar zonas con otra cantidad de filas visibles.

   Como control numérico, usar 101 filas uniformes de 30 px y un área de 150 px. El límite efectivo es la 96. Con una escala hasta el último índice (100), las fracciones 0,25 y 0,50 solicitan la 25 y la 50. Con una escala hasta el límite ya comprobado (96), solicitan la 24 y la 48. Preparar un recorrido físico divisible por cuatro o calcular el índice con la fracción realmente inyectada. En ambas escalas, al llegar al fondo queda arriba la 96 y la 100 termina a 150 px. Al volver a las fracciones interiores en ese gesto se recuperan los mismos destinos.
2. Volver a tomar el deslizador en el fondo, presionar y soltar sin mover, y luego arrastrar hacia arriba. Verificar que se pueda abandonar el límite y alcanzar el inicio. Soltar con montaje pendiente y comprobar el último destino. Repetir el fin del gesto con cancelación, pérdida de captura y destrucción. Enviar movimientos tardíos y comprobar que se ignoran. Cuando la instancia sigue viva, un nuevo gesto debe funcionar una sola vez.
3. Usar 100.000 filas y un salto directo por arrastre desde el inicio a una posición interior lejana, con una sola muestra de destino, y otro al final. Registrar filas vinculadas, invocaciones de renderer y cleanups, incluidos los transitorios. Comparar con un salto más corto de igual geometría local. El trabajo de montaje corresponde a las ventanas y sondeos necesarios. En un arrastre con muchas muestras, distinguir el trabajo de cada muestra del número de filas que separan los destinos. Comprobar la continuidad de componentes comunes durante la navegación.

**Método común.** Ejecutar F–H en Vanilla y React de producción con layout real. Los índices empiezan en cero. Medir la altura exterior efectiva de cada fila y el área de datos, sin encabezado. Anotar antes y después de cada acción la primera fila, las filas completas, la posición de la última y los bordes útiles de pista y deslizador. Registrar cambios de primera fila y causa. Distinguir las posiciones provisionales de las observadas tras la presentación y reconciliación. Verificar la alineación superior y el estado que la acción debe conservar. Usar las mismas dimensiones en ambas integraciones.

### F. Recuperar recorrido y volver a una sola posición

1. Montar cinco filas de 30 px en 150 px, con pista útil de 150 px. Caben las cinco. El deslizador ocupa la pista. Expandir únicamente la primera hasta 120 px, sin cambiar contenedor, columnas ni dataset. Antes de otra entrada siguen arriba la 0 y completas la 0 y la 1. El deslizador ya tiene recorrido. Con la proporción de dos sobre cinco mide 60 px si el mínimo no interviene.
2. Arrastrar hasta el fondo. Queda primera la 1 y la 4 termina a 120 px. Aunque ahora se vean cuatro filas completas, se mantiene el tamaño del deslizador. Volver arriba por arrastre y repetir el acceso al fondo por rueda y por API en recorridos independientes. Comprobar los dos extremos también al terminar una corrección de React.
3. Volver a la 0 antes de contraer la primera fila, para que siga montada al cambiar su altura. Devolverla a 30 px. Se ven las cinco y el deslizador vuelve a ocupar la pista. Repetir expansión y contracción. En el paso siguiente se prueba la contracción desde el fondo con la fila modificada siempre visible.
4. En una instancia nueva, expandir la **última** fila de 30 a 120 px. Sigue montada cuando se alcanza el fondo con la 3 arriba. Contraerla allí. Debe recuperarse la 0 con las cinco completas. Volver a expandirla. Se mantiene la 0, ahora con la última recortada, y el arrastre vuelve a alcanzar la 3. Como caso de borde, pasar la última fila de 30 a 31 px. Quedan cuatro completas, hay recorrido y el fondo deja primera la 1. Al volver a 30 px se recupera la igualdad exacta.
5. Llevar las cinco filas de 30 a 60 px después del montaje. El fondo deja arriba la 3 y completa la 4. Repetir con contenido presentado después del primer cálculo de capacidad y con una transición de altura. Verificar la recuperación sin intervención del consumidor y la continuidad de los nodos y animaciones comunes. Como control, navegar por las alturas heterogéneas de D y E sin perder recorrido ni cambiar de tamaño.
6. Con la variante de la última fila expandida, iniciar un arrastre con recorrido y alcanzar el fondo. Sin soltar, contraer y volver a expandir la última fila. Sin otra muestra debe seguir arriba la 0. Mover primero a una posición interior, después al fondo y volver al inicio con el mismo agarre. Comparar destinos con el control de geometría estable cuando las alturas vuelven a coincidir. Repetir presionando inicialmente con toda la vista visible y expandiendo antes de soltar. Comprobar ausencia de salto y funcionamiento del siguiente arrastre.
7. Cubrir la última fila más alta que el área, una sola fila, vista vacía, ocultar y recuperar la última columna visible y una pista tan corta que el mínimo visual agote el recorrido. En este último caso comprobar contención, ausencia de posiciones inválidas y recuperación al ampliar la pista cuando sigan existiendo varios destinos.

### G. Bordes fraccionarios

Usar 101 filas de 30 px y pistas útiles de 150,375 y 150,5 px. Comprobar primero las dimensiones que el navegador efectivamente produjo. Con esas mismas alturas de área caben cinco filas y el límite es la 96. Medir cada caso en el inicio, en una posición interior, en el fondo y de vuelta al inicio. Repetir con un conteo menor que dé un deslizador proporcional por encima del mínimo visual y calcular su límite con las filas del caso.

- Llegar al fondo por arrastre y por una operación de navegación independiente. Medir el borde inferior del deslizador menos el de la pista, con signo. En el inicio comparar los superiores. En el interior verificar contención y proporción. Presionar fuera del centro y volver a una misma coordenada durante el gesto.
- Comparar con la precisión de layout del navegador en esa misma geometría. Puede usarse como control una caja equivalente alineada al extremo por el propio navegador. Registrar valores sin redondearlos a enteros. Una tolerancia que admita desvíos de 0,375 o 0,5 px sin descontar el error del control ocultaría una regresión.
- Repetir como diagnóstico la primera medida con escala visual vertical 2, expresando ambas mediciones en las mismas unidades. Separar la geometría de layout del redondeo de una captura de pantalla.

### H. El arrastre pertenece a un puntero

Usar 101 filas de 30 px y área de 150 px. Registrar tipo de entrada, identificador, destino del evento y captura, además de la traza de navegación. Distinguir entradas entregadas por el navegador, tacto emulado y eventos sintéticos. Verificar que las entradas ajenas realmente alcanzaron la barra.

1. Arrastrar con un contacto A hasta una posición interior. Sin moverlo, pasar el mouse B sobre otra parte del deslizador. Comparar con el mismo recorrido sin B. Como reproducción, con pista de 150 px, deslizador de 24 px y escala hasta el índice 100, tomarlo por el centro y desplazar A 44 px hacia abajo. Queda arriba la 35. Pasar B a 10 px por encima de A, aún dentro del deslizador. Debe conservarse la 35. A continúa hasta el fondo y vuelve al inicio. Si varían el mínimo o la escala, ajustar las coordenadas y documentar el destino del control.
2. Probar por separado una presión de B sobre el deslizador y una sobre la pista libre, a ambos lados cuando corresponda. Intentar mover y soltar B. Repetir con dos contactos táctiles. Comprobar que A conserva captura, agarre, posición de referencia y control. Si B sigue apoyado al terminar A, mover y soltar B carece de efecto. Una presión nueva sí funciona.
3. Intercalar liberación, cancelación y pérdida de captura ajenas en recorridos separados. Para aislar el identificador se admiten eventos dirigidos al deslizador, registrándolos como sintéticos. Como control, con mouse A en la 26, entregar una liberación de B y mover A al fondo. Debe alcanzarse la 96. Ninguna entrada ignorada causa una página, un aviso o un cierre.
4. Repetir con una última muestra de A que deje presentación pendiente en React. Intercalar entradas de B antes del ajuste. El destino y la causa coinciden con el control sin B. Terminar A por cada vía de E.2, incluida destrucción. Verificar cierre único, ausencia de captura residual y de efectos tardíos. Cuando corresponda, iniciar un nuevo gesto y entregar una notificación tardía del anterior. El nuevo gesto sigue operativo. Comprobar también que un clic independiente en la pista avanza una sola página.

## Recorrido nulo y precisión

Ejecutar I–L en ambas integraciones, con React de producción y layout real. Usar índices desde cero, filas de 30 px de altura exterior salvo indicación y un área de datos de la misma altura que la pista útil. Los valores de la tabla usan el mínimo visual de 24 px de la compilación auditada.

Registrar dimensiones efectivas sin redondear a enteros, posición del puntero, primera fila y cambios con su causa. Comparar ambos extremos con una caja de referencia que ocupe directamente toda la pista útil sin modificar el layout. Descontar sólo la cuantización que muestre ese control. Si el navegador representa dos alturas de prueba con el mismo valor, registrar la limitación y elegir valores representables a ambos lados del límite.

### I. La vista deja de caber con el botón presionado

1. Montar cinco filas en 150,03125 px. Caben todas. Comprobar que ambos bordes del deslizador coinciden con la referencia.
2. Presionar cerca del centro. Sin soltar, expandir la primera fila a 120 px. Esperar la reconciliación. Sigue arriba la 0, caben dos filas completas y ya se ve recorrido.
3. Mover 1 px hacia abajo, rebasar el fondo y soltar. La primera sigue siendo la 0 durante toda la secuencia. No hay aviso de navegación por puntero. Repetir soltando sin mover como control.
4. Iniciar un nuevo arrastre y alcanzar el fondo. Queda primera la 1 y la última está completa. Volver arriba y contraer la primera fila. Se recupera la ocupación completa. Repetir el ciclo para detectar dimensiones o estado de gesto residuales.
5. Repetir con 150,0625 px y con 150 px enteros. Como control inverso, repetir F.6 empezando **con** recorrido y cambiando la altura de la última fila durante el gesto.

### J. Pista corta y recorrido mínimo real

Montar 101 filas. Desde la 0, presionar el centro, mover 1 px hacia abajo y soltar. Comprobar la primera fila, la ausencia de avisos en los casos sin recorrido y la coincidencia de bordes que corresponda.

| Pista útil (px) | Recorrido esperado (px) | Primera al soltar |
|---:|---:|---:|
| 23,03125 | 0 | 0 |
| 23,0625 | 0 | 0 |
| 24 | 0 | 0 |
| 24,015625 | 0,015625 | 100 |

En el último caso, cada fila es más alta que el área. La 100 queda alineada arriba. Desde ese fondo, un nuevo arrastre hacia arriba alcanza la 0. En los tres primeros casos, ir por API a la 50 y luego al final. En ambas posiciones el deslizador ocupa la pista y mover el puntero presionado en cualquiera de los dos sentidos conserva la primera fila. Así se comprueba que la falta de recorrido físico es independiente de la posición lógica.

### K. Transiciones y cierre del gesto

- En la misma instancia de J, pasar por pistas de 23,03125, 60, 24 y 60 px, en ese orden. Hacerlo primero entre gestos y después ampliar manteniendo una presión iniciada sin recorrido. En 60 px, el deslizador recupera el mínimo de 24 px y un gesto nuevo permite alcanzar ambos extremos. Comparar la ventana al redimensionar con la misma secuencia sin presión para distinguir cualquier ajuste legítimo del límite final.
- Repetir I interrumpiendo la presión sin escala por cancelación, pérdida de captura cuando corresponda y destrucción. Comprobar ausencia de navegación tardía. Si la instancia sigue activa, el gesto siguiente funciona una sola vez. Con otro puntero sobre la barra rigen los controles de H.
- Como control de independencia, durante una presión sin escala en la pista corta, navegar por API a una fila interior. Mover y soltar sobre la barra. Se conserva el destino de la API y sólo se observan los cambios que produce la misma llamada en el control sin presión.

### L. Barrido de precisión

Ejecutar el barrido con cinco filas que caben. En Chromium se usaron las 64 alturas `150 + i/64` px, con `i` de 0 a 63. Comparar los dos bordes con la referencia en cada altura y registrar cuántas difieren y el mayor desvío. Deben coincidir todas las geometrías representadas por el navegador.

Conservar además los controles de G con recorrido positivo, tamaño proporcional, mínimo visual y extremos fraccionarios. La escala visual de G sigue siendo un diagnóstico.
