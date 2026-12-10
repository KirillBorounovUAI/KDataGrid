# Estilos y temas

**TL;DR** — CSS define el tema. Las reglas por fila o columna aportan diferencias por dato. Los estados de interacción se superponen sin reconstruir el contenido.

## Superficie estable

Mantener el prefijo `kdg-` y las clases públicas entre versiones compatibles. Raíz `.kdg-root`, fila de encabezados `.kdg-header-row`, encabezado `.kdg-header-cell`, fila `.kdg-row` y celda `.kdg-cell`. La grilla marca alternancia, selección y celda actual (`.kdg-row-alternate`, `.kdg-row-selected`, `.kdg-cell-current`). El hover se resuelve con `:hover`. Ver [alcance de selectores de dibujo](../BACKLOG.md).

## Espacio libre

`emptyArea` admite `plain` (predeterminado, fondo libre) y `rows`. En `rows` extender a la derecha el fondo de fila, incluida alternancia, hover y selección, y el borde inferior. Debajo de los datos continuar los separadores de columna, incluido el tramo fijo, y la alternancia por índice de vista en franjas de `minRowHeight`. Recortar la última. Sin registros empezar en la paridad de la fila cero. El relleno es decorativo, sin filas, celdas navegables, renderers, callbacks de datos ni efecto en el desplazamiento vertical. Para personalizar las líneas usar `.kdg-empty-column` y `--kdg-empty-row-border-width` (1 px).

## Indicadores de posición

`currentCellIndicator` controla el contorno y `currentRowIndicator` la barra izquierda. Ambos
admiten `always` (predeterminado) y `never`. Las clases de posición, la selección, los eventos y el
foco exterior son independientes de estas marcas.

- Celda en `keyboard`. Mostrar al entrar con Tab o Shift+Tab o ejecutar navegación de teclado,
  incluso en un límite. Ocultar al presionar con el puntero o perder el foco. El movimiento del
  puntero, una tecla cancelada y la restauración de posición por API conservan la modalidad.
- Fila en `auto`. Suprimir la barra sólo si la política de celda muestra el contorno en la primera
  columna del orden visible. Reconsiderar al cambiar posición, modalidad, orden, visibilidad o props.
  Una columna de extensión visible cuenta igual que una de datos.

## Partes públicas para temas

Cuando la grilla presenta una de estas partes, el tema puede seleccionarla por la clase indicada. Sus nombres tienen la misma estabilidad entre versiones compatibles que las clases estructurales.

| Clase | Elemento que permite personalizar |
|---|---|
| `.kdg-resize-handle` | Franja del encabezado donde se arrastra el separador de una columna redimensionable. |
| `.kdg-sort-glyph` | Indicador visual del orden en el encabezado. |
| `.kdg-header-spacer` | Espacio del encabezado alineado con la barra vertical. |
| `.kdg-vscrollbar-track` | Pista de la barra de desplazamiento vertical. |
| `.kdg-selection-checkbox` | Casilla nativa de la columna de selección, en el encabezado o en una fila. Una vista propia de esa extensión define su presentación. |

Estas clases identifican partes por su función. Un tema puede usarlas sin conocer su posición en el árbol DOM. El pulgar de la barra vertical se personaliza con las variables de color y grosor. Su clase, la estructura interna de la barra y los pseudoelementos de dibujo son detalles de implementación.

## Esquema y colores predeterminados

Cada color predeterminado tiene una versión clara y otra oscura. La grilla usa el esquema de color efectivo en `GridRoot`. La aplicación puede declararlo sobre la página, una región o la propia raíz de la grilla. Con `color-scheme: light dark` el navegador puede seguir la preferencia del sistema. Una región con `color-scheme: dark` usa la paleta oscura incluso dentro de una página clara, y una región con `light` usa la clara dentro de una página oscura. En una página sin declaración de esquema, la paleta predeterminada es clara.

La hoja del paquete deja `color-scheme` a la aplicación y no consulta directamente `prefers-color-scheme`. Así se respeta tanto la elección explícita del lector como la de una región independiente. La casilla nativa de selección y la barra horizontal nativa reciben el esquema de su región. Su dibujo corresponde al navegador.

Sin soporte para `light-dark()`, los colores predeterminados de la grilla usan la paleta clara, incluso en una región oscura. El consumidor puede reemplazarlos por colores admitidos por ese navegador. Esta regla describe la degradación de los colores del paquete.

## Variables públicas de color

| Variable | Uso predeterminado |
|---|---|
| `--kdg-accent-color` | Color opcional de interacción para orden, casillas nativas, foco, celda actual, arrastre y fondo de selección. |
| `--kdg-bg-color` | Fondo de la grilla y de la fila normal. |
| `--kdg-fg-color` | Texto de las filas y de los encabezados. |
| `--kdg-header-bg-color` | Fondo de los encabezados. |
| `--kdg-header-hover-bg` | Tinte sobre el fondo de un encabezado que permite ordenar o reordenar. Admite `transparent` para desactivarlo. |
| `--kdg-border-color` | Borde exterior, bordes de encabezado y borde de la pista vertical. |
| `--kdg-border-color-soft` | Divisiones entre filas y entre celdas. |
| `--kdg-row-alternate-bg` | Fondo de la fila alternada. |
| `--kdg-row-hover-bg` | Fondo de la fila bajo el puntero. |
| `--kdg-row-selected-bg` | Fondo de la fila seleccionada. |
| `--kdg-current-accent-color` | Contorno de la celda actual, barra de la fila actual, indicador exterior de foco, destino de reordenamiento y señal de redimensionado. |
| `--kdg-scrollbar-track-color` | Fondo de la pista vertical. |
| `--kdg-scrollbar-thumb-color` | Pulgar de la barra vertical en reposo. |
| `--kdg-scrollbar-thumb-hover-color` | Pulgar de la barra vertical bajo el puntero. |

Los nombres son estables entre versiones compatibles. El paquete consume sus valores como colores CSS y **no declara esas variables públicas** sobre la raíz ni sus descendientes. Para cada variable ausente usa su propio color de reserva del esquema vigente. Esto permite que una declaración en un ancestro llegue por herencia, sin obligar a aumentar la especificidad ni a cargar el CSS después del paquete. Las declaraciones de la propia aplicación compiten entre sí según las reglas habituales de CSS.

Sin acento, conservar la paleta anterior de cada esquema. Con acento, mezclar un 16 % del color con el fondo de la grilla para la selección cuando el navegador admite `color-mix()`. Una declaración de `--kdg-row-selected-bg` o `--kdg-current-accent-color` prevalece en su ámbito. El acento puede heredarse y cambiar durante el uso. Las vistas propias de las casillas controlan su presentación.

Un tema puede reemplazar sólo el fondo de selección o dar a una misma variable un par claro y oscuro con `light-dark()`. Si usa `var(--kdg-bg-color)` en una decoración propia y nadie declaró esa variable, debe aportar su propio valor de reserva. El default interno pinta la grilla, pero no asigna un valor a la variable pública. Las variables que use internamente el paquete para organizar su paleta son privadas.

## Grosor visible de la barra vertical

Las variables públicas `--kdg-scrollbar-thumb-width` y `--kdg-scrollbar-thumb-hover-width` admiten longitudes CSS y porcentajes del ancho disponible para arrastrar. Se heredan como las de color. La primera rige en reposo y por defecto ocupa todo ese ancho. La segunda rige bajo el puntero y durante el arrastre. Si falta, se usa la primera.

Centrar el dibujo y limitarlo entre 1 px y el ancho disponible. El cambio conserva la zona de arrastre, la pista, el espacio reservado en el encabezado y la geometría del desplazamiento. La barra horizontal sigue siendo nativa.

## Contraste de la paleta predeterminada

El texto debe alcanzar una relación de contraste mínima de **4,5:1** con cada uno de estos cinco fondos efectivos en ambos esquemas: encabezado, fila normal, fila alternada, fila bajo el puntero y fila seleccionada. Se evalúa la luminosidad relativa del par de colores que se muestra. Los valores concretos de la paleta pueden evolucionar dentro de ese límite. El consumidor controla el contraste de las combinaciones que introduce con su tema.

## Composición

La raíz acepta clases adicionales y estilos de la aplicación. Conservar siempre clases y propiedades estructurales. En [React](14-react.md) el aporte cambia con los props confirmados. `headerClassName` y `headerStyle` personalizan un encabezado sobre la base del tema. Filas y celdas admiten una clase o varias separadas por espacios y un estilo parcial, constantes o resueltos por fila. Evaluar la regla de fila una vez por vinculación y las de celda en sus columnas. Un resultado ausente retira sólo el aporte anterior de esa regla.

`GridVisualStyle` controla `backgroundColor`, `color`, `fontWeight`, `fontStyle`, `textDecoration` y `textAlign`. Resolver cada propiedad por separado. Gana la última capa que la defina.

1. Base del tema.
2. `cellStyle` estático de la columna.
3. Alternancia según paridad del índice de **vista**, incluso al ordenar o reciclar.
4. `rowStyle`.
5. `cellStyle` calculado, aunque devuelva siempre el mismo objeto.
6. Hover.
7. Selección.

Así una selección que aporta fondo y texto conserva el peso, alineación o decoración subyacentes. La indicación de celda actual es independiente. Las clases externas participan de la cascada habitual. Su especificidad puede afectar el resultado. El contrato de precedencia se limita a las propiedades controladas. El contenido propio decide cómo hereda el estilo del host.

## Actualización

Retirar clases, propiedades y estados obsoletos al reciclar, también en filas retenidas. Desplazar o cambiar selección actualiza sólo lo afectado. Un cambio de tema por CSS se propaga por cascada. Para datos externos que afecten resolutores usar `styles.refresh`. Recalcular lo montado sin expulsar contenido lógico ni remontar portales. Las filas futuras usan las reglas vigentes. Si cambia el tamaño, volver al circuito de [geometría](05-scrolling-and-geometry.md). El ancho preferido considera la tipografía controlada según [autosize](03-columns.md). No exigir montar filas ausentes para interpretar CSS arbitrario.

El indicador exterior de foco puede personalizarse por CSS. Documentar el selector efectivo y una señal alternativa visible para teclado. Es independiente del indicador de celda. La alineación de la casilla de cabecera debe coincidir con las de fila bajo el estilo predeterminado, incluido el espacio del separador.

## Señal del borde de redimensionado

Al apuntar al encabezado, superponer el tinte al color de fondo sin modificar sus medidas. Por
defecto se deriva del color de texto. Al apuntar al agarre o arrastrarlo prevalece la señal del borde.

La marca en reposo y el resaltado siguen el límite de la columna con o sin divisor. En la última
columna visible, ubicar toda la zona interactiva hacia adentro sin separar la marca del extremo.
Reconsiderar la posición al cambiar el orden o la visibilidad.

En una columna redimensionable, el aspecto predeterminado deja en reposo el separador sin resaltar. La señal aparece al apuntar a la franja de redimensionado y se mantiene mientras dura el arrastre, aunque el puntero salga del encabezado. Al concluir el gesto vuelve a regir la posición del puntero. La señal toma el color de acento y se dibuja dentro del espacio del separador. Su aparición conserva el ancho del contenido del encabezado y el desplazamiento horizontal máximo, también en la última columna visible.

La guía de temas mostrará dos recetas que utilizan la clase pública:

1. **Cambiar u ocultar el resaltado.** Declarar `--kdg-current-accent-color` sobre `.kdg-resize-handle` dentro del tema. Un color propio personaliza la señal y `transparent` la oculta. El alcance local conserva los indicadores de foco y de celda actual. El arrastre y el doble clic para autoajustar siguen disponibles en la misma franja.
2. **Mostrar dónde agarrar la columna en reposo.** Aplicar a la franja un fondo centrado, sin repetición, que dibuje una línea corta cuando el puntero está fuera. Al apuntar o arrastrar se ve el resaltado del gesto. Los temas Material y Moderno deben poder mostrar ambas apariencias mediante la clase pública y CSS del tema, sin seleccionar pseudoelementos del core ni suponer un ancho interno fijo.

La forma y el grosor exactos de la señal quedan a criterio de la implementación. Un cambio puramente visual no altera la geometría ni la semántica del gesto.

## Aceptación

Combinar capas que pisan una propiedad y conservan otra. Ordenar, reciclar, alternar tema sin remontar y refrescar con reglas que pasan a devolver ausencia. Verificar que hover, selección y celda actual se distinguen juntos. Repetir con contenido React y una extensión.

Usar una grilla con filas normales, alternadas y seleccionadas, celda actual, columna de selección, ordenamiento y desplazamiento horizontal y vertical. Para leer un color predeterminado, observar la propiedad pintada en la parte correspondiente. La tabla describe resultados esperados.

| Caso | Acción y resultado observable |
|---|---|
| A. Esquema de la aplicación | Con el sistema en claro y luego en oscuro, probar la página sin declaración, con `light dark` y con `light` o `dark` explícito. Los colores de reserva corresponden respectivamente a claro, al esquema elegido por el navegador y al esquema explícito. Probar además una grilla en una región de esquema opuesto, en ambos sentidos. Las partes nativas reciben el esquema de la región. |
| B. Herencia y sustituciones parciales | Declarar una variable en `:root`, un contenedor, una clase de la raíz y su estilo directo. Probar CSS del consumidor cargado antes y después del paquete. En cada caso se aplica el valor elegido y los colores omitidos siguen al esquema. Quitar el valor local recupera el heredado. Declarar después todas las variables en el contenedor y comprobar cada uso de la tabla del esquema, incluido el pulgar bajo el puntero. Un par `light-dark()` en el tema sigue el esquema local. |
| C. Cambio con la grilla montada | Cambiar sólo el esquema de la región. Comprobar los colores, identidad de filas y contenido, selección, celda actual y posición. Los contadores de resolvers y del lifecycle del renderer no aumentan por el cambio de color. |
| D. Reserva clara | En un motor sin `light-dark()` o desactivando esa rama, usar una región oscura. Comprobar los colores claros del paquete y reemplazar uno con un color admitido declarado en un ancestro. Registrar si se probó la rama simulada o un navegador que carece de la función. |
| E. Contraste | Con la paleta predeterminada, medir las cinco combinaciones del esquema en claro y oscuro. Cada una debe alcanzar 4,5:1 antes de redondear. |
| F. Partes del tema | Dar un estilo reconocible a cada una de las cinco partes públicas usando sólo su clase pública. Ordenar una columna y activar la casilla de una fila. Sus funciones siguen disponibles. Personalizar el pulgar en reposo y bajo el puntero únicamente con sus variables. |
| G. Señal durante el gesto | Sin tema, apuntar al separador, arrastrar fuera del encabezado y soltar allí. Observar reposo, resaltado, persistencia durante el arrastre y regreso a reposo. En la última columna visible comprobar que el mero resaltado conserva el ancho de contenido y el máximo scroll horizontal. |
| H. Personalización local y manual | En las recetas del separador alternar un acento propio y `transparent`. Comprobar el foco exterior con teclado, la celda actual, el arrastre y el doble clic. En Material y Moderno comprobar la marca en reposo y la señal activa. La fuente pública de los ejemplos debe permitir reproducirlas sin depender de un pseudoelemento privado. |
| I. Grosor del pulgar | Con ambas barras presentes, alternar los grosores heredados sin remontar. Iniciar el arrastre en el margen transparente, alejar el puntero y alcanzar ambos extremos sin desplazar el eje horizontal. Probar cada variable por separado y recuperar el dibujo original al quitar ambas. |

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
