# Virtualización y continuidad del contenido

**TL;DR** — La ventana empieza en la primera fila lógica y cubre el área útil con filas contiguas medidas en el DOM. El contenido puede crecer o encogerse. Una pasada de geometría puede retener filas por debajo. Al navegar se conserva cada vinculación común y se recorta el excedente.

## Conjuntos distintos

| Conjunto | Uso |
|---|---|
| Vista completa | Identidad, selección, sorting, destinos y operaciones globales |
| Filas con intersección positiva | Consultas de visibilidad y autosize de celdas mostradas |
| Filas completamente visibles | Capacidad de página |
| Filas montadas | Filas visibles y posibles filas posteriores retenidas, todas vinculadas |
| Pool inactivo | Estructuras reutilizables sin contenido lógico vivo |

Con filas, columnas visibles y espacio útil, la primera montada coincide con la primera visible. Se alinea arriba. Nunca retener una fila anterior por encima de ella. El extremo inferior de la última montada debe alcanzar el borde de recorte o el final de la vista. No exigir un número exacto de filas si el contenido se está ajustando. La fila que sólo toca el borde no es visible.

La altura de la fila resulta del máximo entre `minRowHeight` y lo que requiere su contenido más alto, con padding y bordes aplicables. El mínimo efectivo debe garantizar progreso incluso con celdas vacías. Configurarlo al crear la grilla, en píxeles CSS (24 por defecto). Una fila más alta que todo el viewport puede ser la única visible y dejar cero completas.

## Dos causas de reconciliación

**Cambios de geometría.** Contenido asíncrono, imágenes, estado React, wrap, tema, ancho, visibilidad de columnas y tamaño del contenedor pueden cambiar el área o las alturas. Observar el layout y agrupar invalidaciones compatibles. Si faltan filas al encogerse contenido, montar las necesarias. Si crece, las que dejan de verse por debajo pueden seguir montadas. Aplicar el [ajuste del límite final](05-scrolling-and-geometry.md) sin desplazar la primera fila por píxeles.

**Navegación.** Resolver la ventana de destino directamente. Reutilizar el solapamiento, incluidas las retenidas que vuelven a entrar. Liberar lo que queda arriba y recortar las posteriores que sobran al completar la navegación. Con ventanas disjuntas se puede reutilizar estructura física. No recorrer ni montar las ventanas intermedias.

Ejemplo: en la ventana 100–105 crecen las primeras celdas. Quedan visibles 100–102 y retenidas 103–105. La 103 sigue vinculada y puede reaparecer sin render. Cambiar la primera a 101 libera la 100. Si después de llenar sólo se necesitan 101–103, las 104–105 salen. La siguiente navegación ascendente tampoco deja una cola sobrante.

Las retenidas mantienen estilos, selección, estado de componentes, suscripciones y observación. Una retenida sin intersección devuelve `null` al consultar su rectángulo y queda fuera del conteo de página y del autosize mostrado. Contar también su trabajo al informar costes.

## Ciclo de una pasada

1. Capturar la posición y el estado lógico relevantes. Invalidar conclusiones de medición incompatibles con la generación, el contenido o la geometría nuevos.
2. Aplicar estructura y estilos necesarios. Mantener alineados el encabezado y las filas. Medir cajas reales en un sistema común. Una estimación sólo orienta el primer intento.
3. Completar la cobertura y resolver el límite. Cuando cambia el conjunto candidato, su propia disposición puede cambiar las alturas. Verificar el resultado efectivo.
4. Actualizar visibilidad, capacidad, barra y notificaciones. Si el contenido inicial llega en otro momento, aplicar la regla de [navegación diferida](05-scrolling-and-geometry.md). Un cambio posterior de tamaño sigue la regla ordinaria de geometría.

Usar un mecanismo común para invalidaciones propias y detectadas por `ResizeObserver`. Agrupar trabajo de una misma ráfaga, evitar bucles de observación y alternancias innecesarias entre escritura y lectura. Las operaciones síncronas que prometen geometría válida pueden adelantar trabajo pendiente. Cambiar sólo contenido interno sin afectar el tamaño no justifica otra vinculación. Limpiar observación y trabajo pendiente al retirar recursos. Al reaparecer espacio después de un host sin altura, recuperar una ventana válida.

## Identidad durante la medición

Un sondeo de geometría sobre una celda que conserva su binding debe mantener conectada la instancia original del componente. Construir una copia o conectarla al documento, aunque se la retire en la misma pasada, es observable por el consumidor: su constructor o su callback de conexión pueden inicializar trabajo otra vez. La regla alcanza también las copias creadas fuera del árbol visible. El montaje inicial y el desmontaje efectivo de la celda conservan su ciclo de vida ordinario.

El presupuesto se aplica a **una llamada** a `ensureRowVisible(sourceIndex)`, `setFirstVisibleRow(sourceIndex)`, `scrollRows(offset)` o `scrollPage(direction)`. Las dos primeras resuelven un índice de origen en la vista actual. El offset se expresa en filas de esa vista y una página usa la cantidad de filas completamente visibles al inicio, con un mínimo de una. El destino y los límites de cada operación siguen su contrato.

Las ventanas se comparan por las filas lógicas montadas en origen y destino, incluidas las retenidas cuando corresponda. Si se solapan, se conservan los bindings de las celdas comunes cuyos datos siguen vigentes. Para una `logicalCell` que continúa montada, el desplazamiento por sí solo produce cero llamadas adicionales al renderer y cero cleanups. Si las ventanas son disjuntas, se liberan los bindings que salen y se monta directamente el destino. Las altas pueden incluir filas vecinas necesarias para medir y cubrir el viewport. La traza no puede vincular la sucesión de filas intermedias entre ambas ventanas, aunque la distancia en índices sea menor que el número de filas montadas al partir.

La continuidad se determina comparando el conjunto montado al entrar en la llamada con el que resulta después de aplicar el límite final y reconciliar las alturas en sus posiciones definitivas. Si una misma celda lógica pertenece a ambos conjuntos y sus datos siguen vigentes, conserva su binding durante toda la operación. Liberarla y volver a crearla puede borrar el estado local del consumidor aunque el texto y la posición final se vean correctos. Esto también rige cuando la operación devuelve `false` porque la primera fila efectiva quedó donde estaba.

La retención es una optimización de presentación. Un registro que sale realmente del conjunto puede perder estado local según el [lifetime](06-rendering.md). No convertir una salida provisional durante el cálculo en un desmontaje de una celda común. Tampoco duplicar un subárbol vivo para medirlo si ello crea instancias, conexiones o efectos adicionales.

## Aceptación de continuidad

**Cómo observar el coste.** Usar una columna con un renderer `logicalCell` que registre invocaciones y cleanups por fila. Tomar una referencia después de preparar el origen y antes de la llamada. Comparar las identidades de los bindings iniciales y finales e incluir en la traza los que se crean y liberan durante la llamada. La liberación de muchas filas de origen puede ser necesaria. El criterio sobre las altas es que correspondan al destino y su medición local. No se prescribe una cantidad exacta de sondeos ni un tiempo máximo.

**Aceptación con solapamiento.** Usar filas de 100 px, un área visible de 160 px y suficientes datos para continuar hacia abajo. Al inicio están montadas las filas 0 y 1, y sólo la 0 cabe completa. Desde ese estado, en instancias independientes, pedir `ensureRowVisible(1)`, `setFirstVisibleRow(1)`, `scrollRows(1)` y `scrollPage('down')`. En los cuatro casos la fila 1 queda arriba. Su binding es el mismo y sus contadores de render y cleanup no aumentan. Las celdas que salen se liberan y las que entran corresponden al destino.

**Aceptación con ventanas disjuntas.** Usar 50.000 filas en orden de origen, viewport de 1.164 px y `minRowHeight: 1`. Los índices 0 a 1.499 miden 200 px y los demás, 1 px. Preparar cada origen de forma independiente y registrar sólo la llamada indicada.

| Operación medida | Primera fila al inicio | Solicitud |
|---|---|---|
| `ensureRowVisible` | 1.600, 2.000 y 4.000, por separado | Mostrar la fila 1.000. Debe devolver `true` y conservar la selección previa. |
| `setFirstVisibleRow` | Los mismos tres orígenes | Situar la fila 1.000 arriba. |
| `scrollRows` | Los mismos tres orígenes | Desplazar −600, −1.000 y −3.000 filas, respectivamente. |
| `scrollPage` | 2.164, con 1.164 filas completas | Subir una página con `scrollPage('up')`. |

En todos los recorridos, la primera fila final es la 1.000. La 1.005 queda parcialmente visible y las cinco anteriores, completas. Comprobar por separado esa geometría y la traza del renderer. Alcanzar las mismas seis filas visibles vinculando todos los índices de 1.000 a 1.599 o a 1.999 excede el presupuesto.

**Aceptación.** Usar un área visible de datos de 160 px, 100 filas en orden de origen y una columna con un renderer de lifetime `logicalCell`. Iniciar cada recorrido por separado, con el layout estable. La tabla usa índices de origen desde cero. En los dos primeros recorridos cada fila mide 30 px. En el tercero, la fila 10 mide 120 px sólo mientras ocupa la primera posición del DOM y 30 px cuando deja esa posición. Las demás miden 30 px.

| Recorrido y llamada única | Resultado observable al volver | Bindings que deben continuar |
|---|---|---|
| Con primera 95, pedir `scrollPage('down')` | Devuelve `false`. Siguen montadas las filas 95–99. La última termina a 150 px y anteponer otra superaría los 160 px. | Los cinco de 95–99. |
| Con primera 92 y filas 92–97 montadas, pedir `setFirstVisibleRow(99)` | Devuelve `true`. La primera efectiva pasa a 95 y la última es 99. La fila 97, que antes sólo asomaba, queda completa. | Los tres de 95–97, incluida la 97. |
| Con primera 10 y filas 10–12 montadas, pedir `scrollRows(-1)` | Devuelve `true`. La primera pasa a 9 y quedan montadas las filas 9–14. Al achicarse la 10, la 12 pasa de 150–180 px a 90–120 px. | Los tres de 10–12, incluida la 12. |

Para verificarlo, asignar una identidad distinta a cada binding al crearlo. Guardar las identidades después de preparar el origen y registrar por fila las llamadas al renderer y a su cleanup durante la llamada pública. Al volver, comprobar la primera fila, la geometría y las identidades de la tabla. **Cada binding común conserva su identidad y registra cero renders adicionales y cero cleanups.** En el segundo recorrido pueden salir las filas 92–94 y entrar la 98 y la 99. La traza distingue esas transiciones y los sondeos locales admitidos por la geometría local de cualquier liberación de una celda común. La comprobación admite distintas estrategias de reconciliación.

Repetir con contenido React y extensiones donde corresponda. Contar los vínculos transitorios dentro de la operación, además de las dos ventanas estables. Ver [presupuesto de trabajo](15-performance.md).

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
