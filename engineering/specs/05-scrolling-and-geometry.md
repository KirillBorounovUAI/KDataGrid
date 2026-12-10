# Desplazamiento y geometría

**TL;DR** — Se navega verticalmente por filas y horizontalmente por píxeles. La fila superior se alinea siempre con el inicio del área útil. El final se resuelve con las alturas reales de la ventana candidata. La barra usa una escala estable durante cada gesto.

## Visibilidad y coordenadas

Con una fila disponible en la vista y un viewport de altura positiva, el grid compara los bordes verticales de la fila y del área visible del body en el mismo sistema de coordenadas, con las fracciones de píxel que entrega el layout. La fila es visible si la altura de intersección es positiva. En coordenadas que crecen hacia abajo, esto equivale a `min(fila.bottom, viewport.bottom) > max(fila.top, viewport.top)`. El mero contacto entre bordes tiene intersección cero. La fila está completamente visible cuando su borde superior y su borde inferior quedan dentro del viewport, incluida la igualdad en cada extremo. Estos son también los criterios de `isRowVisible()` y `getFullyVisibleRowCount()`, respectivamente.

`api.viewport.ensureRowVisible(sourceIndex)` resuelve la posición en la vista actual y conserva la selección. Si la fila cabe en la altura disponible, debe quedar completamente visible. Si la supera, basta una intersección de altura positiva. Devuelve `true` cuando se cumple el criterio correspondiente, incluso si ya se cumplía al entrar. Una fila retenida y montada puede estar completamente fuera del área visible.

Para una fila cercana que cabe, se desplaza la cantidad mínima de filas necesaria para mostrarla completa. Si una estimación de altura sitúa un salto lejano en la ventana equivocada, el grid posiciona la ventana directamente en la fila objetivo y reconcilia el contenido que requiere el viewport, con el ajuste al límite final. Así puede alcanzarla sin montar las filas intermedias ni agotar un límite de pasos que convierta un destino alcanzable en un resultado `false`. La alineación preferida de una fila más alta que el viewport sigue abierta en el [registro de pendientes](../BACKLOG.md).

**Área visible con escala.** Cuando hay una scrollbar horizontal que ocupa espacio, el borde inferior útil del body es el límite a partir del cual la barra oculta el contenido. La fila y ese límite se comparan en las mismas coordenadas después de aplicar la escala del contenedor, conservando sus fracciones. Una fila que termina justo en el límite cuenta como completa si su borde superior también cabe. La fila siguiente, que empieza en ese mismo límite, tiene intersección cero. El caso conjunto de consulta, conteo y autosize se verifica en [autosize](03-columns.md).

Para una celda se considera además la intersección horizontal con el área útil. El scroll horizontal es nativo y único para encabezado y filas. Su recorrido depende de las columnas visibles incluso sin registros. Respeta los límites al cambiar de ancho, orden o visibilidad. Una [columna congelada](03-columns.md) efectiva conserva su posición. Para las demás se descuenta el ancho fijo. Una celda o cabecera totalmente tapada carece de rectángulo visible. Si se ve en parte, devolver su rectángulo completo. Revelar una columna fija conserva el desplazamiento, al igual que revelar una columna más ancha que el espacio libre cuando ya se ve en parte. Revelar una celda incluye ajustar el eje horizontal sólo en la medida necesaria. La primera fila lógica no cambia al desplazar únicamente en horizontal salvo por cambios efectivos de geometría.

`getRowRect`, `getCellRect` y `getHeaderRect` miden bajo demanda en píxeles CSS relativos al viewport del navegador. Pueden sincronizar layout y devuelven una captura del momento. Una referencia sin representación visible devuelve `null`, incluso si sigue montada. Para una caja parcialmente visible la implementación devuelve el rectángulo completo de `getBoundingClientRect()`. El alcance exacto de ese recorte sigue en [pendientes](../BACKLOG.md). Ver [consultas de viewport](../../docs/src/content/docs/referencia/viewport.mdx).

## Destino y límite final

Cuando la última fila cabe completa, el límite es el **menor índice de vista** que, alineado con el borde superior del área de datos, deja completas todas las filas desde ese índice hasta la última. Cada posición se evalúa con las alturas que tendrían las filas en esa disposición. Un conjunto de filas que termina justo en el borde inferior cabe completo. Si hay varias posiciones posibles, prevalece la que muestra más registros, aunque deje más píxeles libres al pie. La primera fila que hace desbordar la última sólo descarta esa posición. Con alturas dependientes de la posición puede existir otra anterior en la que vuelvan a caber todas.

El límite depende de la vista y de la geometría vigente. Debe ser independiente del origen del salto. Si la última fila por sí sola supera el área, debe poder colocarse arriba. Cualquier solicitud posterior al límite queda acotada a él. Con montaje diferido aplicar la corrección descrita abajo.

Anteponer una fila puede cambiar la altura de cualquiera de las demás. Para descartar una candidata, la cota inferior debe seguir siendo válida en esa disposición y superar el espacio disponible. El mínimo observado en dos posiciones puede orientar la búsqueda, pero por sí solo no prueba cuánto medirá la fila en una tercera. Dos selectores equivalentes en la ventana real deben producir el mismo límite aunque respondan distinto a una caja auxiliar de medición.

Ante un cambio de geometría conservar la primera fila mientras siga siendo admisible. Si queda después del nuevo límite, ajustarla a él en la pasada de geometría, incluso si no sobra espacio visible. Cuando el contenido se achica y cabe una fila anterior con todo el final, incorporarla. Si después crece, la primera permanece y el recorte aumenta hacia abajo. Un ajuste terminado no deja una orden de seguir el último registro.

Los sondeos conservan la [identidad de celdas comunes](04-virtualization.md) y el avance de una animación que sigue siendo aplicable. Si el cambio efectivo de posición deja de satisfacer un selector, rige el estilo del consumidor.

## Navegación y presentación diferida

El core resuelve cada acción en la vista vigente con la geometría disponible. El retorno es síncrono. En particular, el éxito de `ensureRowVisible` describe la visibilidad al volver. Si un host React aún está vacío o contiene la fila anterior, comprobar el resultado al presentar su contenido inicial. El adaptador comunica esa presentación y el core resuelve el ajuste vertical. Para la misma acción, geometría de origen y contenido estable, ambas integraciones deben alcanzar el mismo resultado sin intervención del consumidor.

| Acción | Cómo se obtiene el destino | Qué debe cumplirse al terminar |
|---|---|---|
| `ensureRowVisible`, `ensureCellVisible` y `setCurrentCell` con visibilidad solicitada | Fila de la vista que corresponde al índice de origen pedido | Revelar la fila con el desplazamiento mínimo necesario. Para las operaciones de celda se aplica también su regla horizontal. |
| Teclado que mueve o revela la celda actual | Celda elegida por el [teclado](08-navigation-and-focus.md), incluidos modificadores, cambio de fila con Tab y Enter cuando navega | Revelar la fila de esa celda. Conservar la celda y la selección resultantes de la acción. |
| `setFirstVisibleRow` | Fila de la vista correspondiente al índice de origen | Colocarla arriba hasta el límite real. |
| `scrollRows`, rueda y desplazamiento táctil vertical | Primera fila lógica al recibir el paso más el desplazamiento efectivo en filas | Colocar arriba el destino acotado a la vista y al límite real. |
| `scrollPage` y clic en la pista fuera del deslizador | Primera fila lógica de origen más o menos una página | Aplicar el mismo criterio de primera fila. |
| Arrastre del deslizador | Índice de vista pedido por la posición del puntero según la escala de la barra | Aplicar el mismo criterio de primera fila y reflejar la posición alcanzada en la barra. |

**Página y pasos relativos.** Se calcula una página al recibir la acción con las filas completas de ese momento, con mínimo de una. En el teclado se suma o resta a la fila actual. En la pista y en `scrollPage` se parte de la primera fila. Rueda y tacto conservan sus umbrales, acumulación, dirección y límites. Una vez elegido el índice, la corrección completa ese destino aunque cambie la cantidad de filas que caben. Por ejemplo, si se piden cinco pasos desde la 93, se resuelve la 98 con el límite que corresponda. Volver a sumar cinco después del montaje sería otro desplazamiento.

**Entradas que conservan su comportamiento propio.** `setCurrentCell(..., { ensureVisible: false })` sólo establece la celda actual. Los gestos de selección que no solicitan navegación, una tecla cancelada, Enter cuando activa el renderer y el foco de un control conservan sus reglas. En particular, la regla de [foco](08-navigation-and-focus.md) determina la visibilidad del control por sus propios bordes. La corrección de una operación vertical respeta el desplazamiento horizontal vigente, incluso si cambió después de la acción.

### Vigencia y efectos del ajuste

1. Al volver de la llamada o atender la entrada, la posición puede estar resuelta o depender del primer montaje. El resultado síncrono describe ese momento de acuerdo con la operación. Una llamada válida puede requerir ajuste aun si devuelve `false` por conservar la posición o la celda actual.
2. Para completar el montaje cuentan las alturas de los registros de destino en su disposición efectiva. Se reconsideran también los descartes basados en contenido provisional de filas que ya salieron de la ventana. Se admite como máximo **un cambio posterior de primera fila por pedido vigente**. Si el resultado ya cumple, se conserva. Rigen el trabajo local, los saltos directos y la continuidad de bindings de [virtualización](04-virtualization.md).
3. Un nuevo pedido válido de posicionamiento o visibilidad sustituye al anterior, incluso si llega entre presentación y ajuste o reutiliza nodos. Una entrada rechazada por validación conserva el pedido vigente y el error establecido por la operación. Toda navegación posterior que desplaza la primera fila termina el pedido anterior, incluso si se vuelve al mismo índice dentro de un batch. Una muestra que aún no alcanza el umbral de rueda o tacto carece de destino nuevo.
4. Para entradas consecutivas se procesa cada paso aceptado una vez, a partir del estado lógico vigente al recibirlo. En un arrastre prevalece la última posición solicitada. Soltar termina el gesto y permite completar el destino ya aceptado. Reemplazar el dataset invalida los pedidos de la generación anterior. Si cambia el orden de la vista, se aplican las reglas de esa transición y se descartan destinos pendientes de la vista anterior. Destruir la instancia termina la coordinación y libera los recursos del gesto.
5. El ajuste sólo completa la posición vertical y su representación en la barra. Preserva el foco, la celda actual, la selección y el anchor resultantes, incluidos cambios posteriores del consumidor. La activación, los rangos y las acciones predeterminadas se ejecutan una sola vez. Una vez resuelto el montaje inicial rige el ajuste al límite final para cambios posteriores de contenido, tamaño y animación.

**Notificaciones.** Un ajuste que cambia la primera fila pertenece al pedido que completa y conserva su causa pública aplicable, por ejemplo `keyboard`, `wheel`, `touch`, `pointer` o `api`. Una pasada posterior e independiente de geometría sigue su regla habitual. Se respetan la entrega por transacción y la última causa efectiva de cada concepto en un batch. Si la llamada y su ajuste pertenecen a transacciones distintas pueden observarse ambos cambios. Los sondeos internos y el movimiento visual del deslizador por sí solos carecen de cambio lógico que notificar.

Ejemplo. Si la fila 97 parecía medir 80 px por contenido reciclado y quedaban 42 px sobre la 98, pudo descartarse. Cuando su contenido real mide 42 px cabe exactamente. Al llegar al final debe quedar primera la 97. Medir sólo las dos filas que permanecieron no basta. Las filas necesarias se evalúan localmente y conservan la [continuidad](04-virtualization.md) de las comunes.

## Barra vertical

La capacidad inicial para el tamaño es el máximo entre uno y el número de filas completas en el primer layout válido del período de geometría. Una nueva geometría de contenedor, encabezado, columnas, wrap o tipografía puede requerir otra referencia. Navegar por zonas con distinta altura no reinicia esa referencia. El tamaño proporcional se obtiene de la capacidad dividida por el conteo de la vista, acotado a uno, con un mínimo visual (24 px en la implementación actual). La pista ocupa una franja independiente. No se estima la altura en píxeles del dataset completo.

Con vista vacía, una sola fila o cero columnas visibles no hay desplazamiento vertical por barra. En la implementación se oculta la pista en esos casos. Con más filas y columnas visibles puede estar disponible aunque quepa toda la vista.

| Situación al presionar | Representación | Efecto de mover el puntero |
|---|---|---|
| Toda la vista cabe desde la fila 0 | El deslizador ocupa toda la pista. | La presión carece de escala. |
| Hay varias posiciones, pero la pista es igual o más corta que el mínimo visual | El deslizador ocupa toda la pista, incluso si la primera fila está en el interior o al final. | La presión carece de escala. Las demás vías de navegación siguen disponibles. |
| Hay varias posiciones y espacio representable por encima del mínimo | Se aplica la proporción de la barra con los límites de la pista. Se conserva recorrido positivo. | El gesto puede alcanzar ambos extremos, incluso si una sola muestra rebasa el recorrido. |

Al cambiar la disponibilidad de recorrido se actualiza la representación. Cuando hay que recuperar recorrido, aplicar la proporción de la barra con la capacidad de la nueva geometría (al menos una fila), el mínimo visual y los límites físicos de la pista. Si el redondeo de la longitud proporcional agotara la pista, reservar recorrido representable respetando el mínimo siempre que sea físicamente posible. Esa referencia vuelve a ser estable. Esta excepción a la estabilidad de tamaño se limita al cambio de disponibilidad. Atravesar zonas donde caben dos, cuatro o seis filas, mientras sigue habiendo desplazamiento posible, conserva el tamaño.

Se aplica al montaje inicial, incluida la presentación diferida de React, y a cambios posteriores de altura que procesa la reconciliación. Basta con que cambie el contenido de una celda. La barra debe reflejar el resultado de la reconciliación sin exigir al consumidor otra entrada, un cambio de tamaño del host o una llamada de refresco. Se evalúa la ventana efectiva, incluidas las filas parcialmente recortadas. Tener montada la última fila o verla completa desde un índice mayor que cero no demuestra que quepa la vista entera.

La geometría de la barra sigue a la navegación y al ajuste del límite final. Por sí sola, actualizarla conserva la primera fila, el eje horizontal, la selección, el foco y cualquier destino pendiente. No origina avisos de navegación ni repite acciones. Si al contraerse el contenido cabe una fila anterior, la grilla puede incorporarla. Si después crece, esa primera fila sigue alineada arriba y el contenido crece hacia abajo. El cambio del deslizador no añade otro salto.

### Precisión y recorrido nulo

Para el dibujo y la entrada se usa una geometría coherente, con las fracciones disponibles. En un mismo sistema de coordenadas, sean `T` la longitud útil de la pista y `H` la altura efectiva del deslizador. El recorrido es `max(0, T − H)`. El mínimo visual de la barra se limita al espacio disponible. Cuando falta recorrido físico se evita dividir por cero y se mantiene el deslizador dentro de la pista. Siguen vigentes las reglas de disponibilidad para una sola fila, vista vacía y ausencia de columnas visibles.

En el inicio coinciden los bordes superiores útiles. En el límite final coinciden los inferiores. En posiciones interiores se aplica la proporción lógica al mismo recorrido. Se admite la cuantización propia del layout y de la representación del navegador. Redondear la pista a píxeles enteros antes de calcular el recorrido puede introducir un hueco o un exceso evitable. El redondeo al índice lógico más próximo se mantiene.

Comparar bordes de las cajas que determinan el recorrido, descontando cualquier borde ajeno a la pista útil. Si se emplean coordenadas visuales para el puntero y locales para el dibujo, convertir las magnitudes antes de combinarlas. La regla no prescribe una API de medición ni amplía las transformaciones compatibles con los estilos.

Cuando el deslizador debe ocupar la pista, ambos extremos coinciden con los de una caja que la ocupa directamente. La presión iniciada así conserva recorrido cero durante todo el gesto. Ni la serialización de una medida ni la resta de cajas deben habilitar un desplazamiento espurio. Tampoco debe quedar una zona que active una página. Si la pista es demasiado corta, otras vías de navegación siguen operativas.

No anular una fracción positiva representable con una tolerancia fija. En una pista de 23,03125 px el mínimo de 24 ocupa la pista completa. En otra de 24,015625 px con muchas filas, 1/64 px es recorrido válido. El mismo movimiento de 1 px debe quedar inactivo en el primer caso y permitir alcanzar el fondo en el segundo.

### Escala de navegación

Al iniciar con recorrido, fijar el punto de agarre y la geometría útil. Para cada muestra restar del puntero el inicio de pista y el desplazamiento de agarre, dividir por el recorrido inicial y acotar a [0, 1]. Multiplicar por el último índice de vista y redondear al entero más próximo. Si ya se conoce el límite real de esa geometría al iniciar, puede usarse como extremo lógico. Una estimación de capacidad no acredita ese límite.

Resolver el destino directamente, incluso al invertir dirección o salir de la pista. La misma coordenada en el mismo gesto pide el mismo destino con la misma vista y pista. El resultado se acota al límite efectivo. Varios destinos pueden quedar en el final hasta que la muestra vuelva a pedir una posición anterior. Arriba se llega al inicio y abajo al final. Tomar y soltar en la misma posición conserva la ventana. Un clic independiente por encima o por debajo del deslizador pide una página en esa dirección.

**Presión sin escala.** Su movimiento, liberación o cancelación no solicita navegación. Si aparece recorrido mientras se mantiene la presión, la barra refleja la nueva geometría y el gesto actual sigue sin escala. Una nueva presión después del cierre usa el recorrido disponible. Siguen siendo válidos los cambios de posición que correspondan al ajuste del límite final o a otro pedido, incluido un ajuste pendiente. La presión sin escala no los sustituye ni emite cambios de primera fila de causa `pointer`.

**Arrastre que comenzó con recorrido.** Se mantiene la escala inicial aun si durante el gesto toda la vista pasa a caber y luego vuelve a desbordar. El punto de agarre y la escala de referencia se conservan. Sólo una nueva muestra puede pedir otro destino. La comprobación de disponibilidad al inicio no debe desactivar permanentemente ese gesto cuando el recorrido desaparece por un instante.

### Titular del arrastre

El puntero cuyo inicio acepta el deslizador es el titular del gesto de esa barra. La captura permite seguirlo fuera del deslizador. Otros punteros aún pueden entregar eventos sobre el mismo elemento, por ejemplo al pasar el mouse mientras un dedo permanece apoyado. Se distingue la identidad del puntero durante todo el gesto, incluso entre dos contactos del mismo tipo.

| Entrada durante el arrastre | Efecto |
|---|---|
| Movimiento del titular | Aplicar la regla de arrastre de la barra y la vigencia del destino pendiente. |
| Otro puntero se mueve, presiona el deslizador o presiona la pista | Mantener el gesto y su captura. La barra ignora esa entrada, sin mover, paginar, sustituir el destino pendiente ni reservar una acción para más tarde. |
| Liberación, cancelación o pérdida de captura de otro puntero | El arrastre continúa con el titular original. |
| Liberación, cancelación o pérdida de captura del titular | Terminar una sola vez. Se conserva el tratamiento de la última navegación aceptada. |
| Destrucción | Terminar el gesto y aplicar el cierre de la instancia, incluidos los trabajos pendientes que la destrucción invalida. |

Al cerrar, retirar los recursos temporales y liberar la captura propia si aún corresponde. Una notificación posterior del mismo cierre es inocua, incluso si llega durante otro gesto. Si la instancia sigue activa, una nueva presión puede iniciar otro arrastre o paginar con un clic en la pista. Un contacto ajeno que ya estaba apoyado necesita un nuevo inicio para tomar el control. Las entradas ignoradas por la barra no producen cambios ni avisos atribuibles a ellas.

El alcance es la barra de cada instancia. Se conservan las reglas de teclado, rueda, foco, gestos del cuerpo y encabezado. El core resuelve estos casos para ambas integraciones, sin configuración, eventos ni trabajo adicional del consumidor. Usar la geometría local ya necesaria para la ventana. Se mantienen los saltos directos, el coste por muestra de la barra y la continuidad de las celdas comunes durante la navegación.

El límite se resuelve con la geometría local. La posición de la barra debe poder calcularse sin recorrer las ventanas intermedias ni medir de antemano el dataset. Una decisión obtenida para otra vista o con alturas provisionales sólo se puede reutilizar si sigue siendo válida.

## Verificación

Ver las matrices de [geometría y arrastre](../checks/geometry.md) y [animaciones](../checks/animation.md). Los límites conocidos con selectores posicionales se detallan en [pendientes](../BACKLOG.md).

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
