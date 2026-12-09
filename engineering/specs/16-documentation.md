# Manual, ejemplos y configurador

**TL;DR** — El manual enseña a integrar y usar la versión disponible. Una misma fuente alimenta ejemplos ejecutables, código visible y recursos para asistentes. Ver [mantenimiento](../../docs/README.md) y [verificación](../TESTING.md).

## Entregables y fuentes

El workspace privado de documentación en `docs/` reúne páginas, ejemplos, datos compartidos y presentación. Los dos paquetes de biblioteca siguen en `packages/`. Guías, galería, vista dedicada, código visible y recursos para asistentes se alimentan del mismo contenido y de las mismas fuentes ejecutables. Las definiciones públicas y sus declaraciones sustentan el inventario de referencia.

El README de mantenimiento identifica comandos, herramientas, requisitos del sitio y salida de construcción. El contrato y el estado de ingeniería se mantienen por separado. El sitio público distribuye el manual de uso. Sus páginas, resultados de búsqueda y enlaces de lectura no llevan al usuario a una copia navegable de esos registros.

## Instalación y distribución

**En un proyecto propio.** El README, ambos inicios rápidos y sus versiones Markdown presentan primero la instalación desde npm con versión exacta. El adaptador React instala el motor como dependencia. Quien declare ambos paquetes debe mantenerlos en la misma versión. Para actualizar se repite el comando de la versión elegida. Como alternativa se ofrecen las URL de los mismos archivos en la etiqueta de GitHub, ambas para React.

La descarga manual queda como alternativa. El sitio estático incluye los archivos de `dist/` y las guías Markdown enlazan esas descargas. Los nombres, enlaces y comandos deben corresponder a la misma entrega. La [guía de publicación](../RELEASING.md) describe el versionado y la preparación.

Explicar dónde guardar los archivos y cómo instalarlos desde una aplicación existente o nueva. Mostrar qué importar, dónde montar la grilla y cómo liberar recursos.

| Integración | Recorrido mínimo que debe funcionar |
|---|---|
| Vanilla | Instalar `kdatagrid-core` sin React, crear un contenedor con altura útil, pasar datos y columnas a `createGrid`, consultar selección y liberar con `destroy()`. |
| React | Instalar ambos paquetes juntos en una aplicación con React y React DOM compatibles. Importar `KDataGrid`, definir columnas, dimensionar el contenedor, reaccionar a un evento y obtener la API. |

**Para mantenimiento.** Mantener instalación desde el lockfile, servidor de desarrollo, typecheck de bibliotecas y ejemplos, build ordenado y salida servible por HTTP estático. La barra inferior de desarrollo de Astro queda desactivada también en el servidor local. Los controles del sitio y los elementos de diagnóstico que ve un mantenedor se comprueban por separado de la interfaz de la grilla.

## Navegación, búsqueda y escritura

Desde la portada se llega directamente a **Empezar con Vanilla**, **Empezar con React** y **Probar la grilla**. Las demás entradas permiten encontrar guías, estilos y temas, extensiones, referencia, ejemplos, diagnóstico y ayuda para usar el manual con un asistente. La organización y los nombres interiores quedan a criterio editorial si estos recorridos son identificables. Una consulta por tarea conduce a una guía. Una búsqueda exacta de `setVisible` o `selectionChange` conduce al miembro o evento. Se mantienen los enlaces profundos, el historial, la navegación por teclado, el foco visible y la lectura en pantallas estrechas.

Escribir en español claro con voseo y nombres de API exactos. La guía abre con la situación del lector y le permite hacer algo enseguida. Por ejemplo, «Para que el precio se vea en rojo cuando hay poco stock, definí una regla sobre esa celda». Evitar el prefijo repetido «Resultado:» y los prólogos sobre cómo se construye el manual.

| Cuando importa explicar… | Redacción orientada al lector |
|---|---|
| Identidad y orden | «Al ordenar, el producto sigue seleccionado aunque cambie de posición». Distinguir **índice de origen** (`sourceIndex`) e **índice de vista** (`viewIndex`) con dos productos concretos. |
| Validez de una selección guardada | «Podés restaurarla mientras sigas usando esos datos en esa grilla. Al reemplazar los datos, la selección guardada deja de ser válida». Explicar la operación y su efecto, sin enseñar «la generación» como requisito previo. |
| Reutilización de celdas | «Cuando la celda pasa a mostrar otra fila, retirás el contenido anterior». En una guía de extensiones, introducir `bindCell` y `unbindCell` en el paso donde se usan. Evitar «ligado» o «desligado» como explicación. |

Usar de modo uniforme **grilla**, **fila**, **columna**, **encabezado**, **celda actual**, **selección** y **área visible**. Explicar *renderer* en su primer uso como la pieza que presenta el contenido de una celda. El código conserva los identificadores originales. Mostrar capacidades disponibles y omitir hojas de ruta, funciones futuras y nombres de tecnologías del sitio en los contenidos para consumidores.

Como referencias editoriales, el inicio rápido de React enseña un concepto con un ejemplo pequeño, Mantine acerca la demostración al código y AG Grid organiza los temas por partes reconocibles de la grilla. En KDataGrid esos criterios se concretan en las primeras grillas, las variantes de integración y la progresión de temas de estilos. [React Quick Start](https://react.dev/learn) · [Mantine Button](https://mantine.dev/core/button/) · [AG Grid Theming](https://www.ag-grid.com/react-data-grid/theming/)

## Guías, estilos y temas

Se mantiene la cobertura de datos, columnas, selección, ordenamiento, navegación, geometría, renderers, eventos, adaptación a React y diagnóstico. Cada guía parte de una tarea, muestra un ejemplo pequeño y enlaza el siguiente paso y la referencia aplicable. Las representaciones visuales explican relaciones difíciles de seguir en prosa y tienen equivalente textual. La explicación compartida se escribe una vez.

**Precedencia por propiedad.** La guía de columnas muestra el recorrido *valor incorporado → `defaultColumn` → definición de la columna*. Por ejemplo, con `defaultColumn.minWidth = 80` y `minWidth = 160` en Nombre, el ancho mínimo de Nombre es 160 y el de otra columna que hereda es 80. Otra propiedad compartida sigue aplicándose a Nombre. El diagrama, acompañado por las dos columnas o una tabla breve, debe dejar claro qué valor gana y por qué.

**Estilos y temas.** Organizar la guía como una progresión con ejemplos ejecutables y CSS visible:

1. Dar a una instancia colores, tipografía y superficie propios. Comparar dos grillas para mostrar el alcance de la clase de tema.
2. Personalizar encabezados, separación de celdas, bordes y densidad. Mostrar qué sucede con texto largo y alturas cuando el espacio disponible cambia.
3. Aplicar una clase o un estilo condicional a una fila y a una celda. Seguir una celda concreta cuando coinciden la regla, el puntero y la selección. Distinguir la cascada de CSS de la precedencia por propiedad de los estilos controlados. Explicar el papel del `cellStyle` estático y el resuelto por función, y cuándo usar `api.styles.refresh()` al cambiar un dato externo.
4. Reconocer la diferencia entre selección de fila, marca de celda actual y foco exterior de la grilla. Mostrar la receta de foco de este apartado.
5. Reunir las técnicas en una **grilla con estética Material moderna**, ejecutable en Vanilla y React, con datos representativos. Debe poder apreciarse la personalización de superficie, tipografía, encabezados, separación de filas, densidad y estados de interacción. El lector puede ordenar, seleccionar y navegar con teclado para comprobar el aspecto en uso. Incluir todo el CSS necesario y el punto donde se aplica la clase. Es un tema de ejemplo construido con la superficie pública de KDataGrid.

**Receta de foco exterior.** Ubicarla en Estilos y temas y enlazarla desde la referencia de `className`. El aspecto predeterminado sigue disponible. Mostrar cómo asignar una clase de tema a la raíz en cada integración y cómo cambiar o suprimir únicamente el indicador perimetral. En la distribución actual, una clase de ejemplo `foco-personalizado` permite aplicar estas dos reglas:

```css
.kdg-root.foco-personalizado:focus {
  outline: none;
}

.kdg-root.foco-personalizado:focus::after {
  content: none;
}
```

La primera regla quita el contorno de la raíz y la segunda su trazo interior. El foco sigue en la grilla y la navegación por teclado continúa. En el ejemplo Material, mostrar además un indicador visible alternativo al navegar con teclado, como un cambio de borde distinguible en la superficie del tema. La selección, el indicador de celda actual y el foco de controles hijos mantienen su función. La receta usa CSS y se verifica también dentro del visor del manual.

## Referencia que permite tomar decisiones

Mantener un destino enlazable por símbolo y miembro público de los dos paquetes, con importación o namespace, firma fiel y explicación semántica. Para cada entrada, responder qué representa y cuándo le sirve al lector. Añadir sólo lo pertinente al tipo de entrada:

| Entrada | Información necesaria |
|---|---|
| Opción o prop | Qué controla, valores significativos, valor por defecto si está definido, cuándo se lee y cómo cambiar su efecto. |
| Método | Parámetros, dominio de índices, resultado y efecto observable. Explicar los casos relevantes de `false`, `null`, entrada inválida o ausencia de cambio. |
| Evento | Qué lo dispara, cuándo se entrega, datos que recibe el handler y ejemplo de una reacción del consumidor. |
| Tipo, servicio o renderer | Dónde se usa, quién lo provee o implementa, cómo interpretar sus campos y qué debe liberar quien lo usa. |

Las operaciones fáciles de confundir llevan un ejemplo breve o un enlace directo al ejemplo correspondiente. En `setFirstVisibleRow`, explicar por qué pedir la última fila puede dejar otra arriba. En `columns.setVisible`, mostrar qué índice recibe y cómo recuperar una columna oculta. Una firma aislada o una frase que sólo traduce el nombre del método deja incompleta la entrada. Se mantienen el control del inventario compilado y las comprobaciones de enlaces.

## Ejemplos y código fuente

En toda demo o ejemplo ejecutable, tanto en una guía como en su vista dedicada, se ve la acción **Ver código**. Abre el archivo principal legible, permite copiarlo y da acceso por nombre a los auxiliares necesarios, incluidos CSS, datos y definición de extensiones. Un fragmento didáctico se identifica como tal y lleva a su archivo completo. La vista empieza por el código de integración que interesa al consumidor. El lector no tiene que deducir cuál abrir de una lista de rutas.

Para una tarea compartida donde cambie la integración, ofrecer **Vanilla / React** en el punto donde se ve el ejemplo o el código. La elección actualiza en conjunto la grilla, el archivo principal, las instrucciones específicas y el enlace a la vista dedicada. Mantener equivalente la consigna y el resultado. Un algoritmo o CSS idéntico puede mostrarse una vez con las dos formas de conectarlo. Una demo intrínsecamente específica, como el contenido con estado local de React, se identifica por su integración y ofrece su fuente completa.

El código visible proviene de lo que se ejecuta. Los ejemplos usan entradas públicas y el lector puede reconocer qué copiar a su aplicación. El shell gestiona el visor y el diagnóstico. Abrir una página de lectura o un índice no monta todas las grillas, no crea datasets grandes por anticipado ni activa temporizadores de demos cerradas.

## Extensiones y recetas

Abrir con tres problemas de aplicación. **Presentar un precio** conduce a un renderer de columna de datos. **Numerar las filas según su posición** conduce a una columna funcional. **Recordar selección o disposición** conduce a código de la aplicación que usa eventos y operaciones de `GridApi`. Para cada uno, identificar quién mantiene el estado, dónde aparece el contenido y quién libera los recursos.

El tutorial construye una columna «#» con una única definición compartida. Primero se añade a las columnas de una grilla pequeña. Después se presenta `rowContext.viewIndex + 1` en `bindCell` y se observa qué cambia al ordenar y desplazar las filas. Sobre ese ejemplo ya visible, explicar la instancia de extensión, el encabezado, los servicios que recibe y la función de `unbindCell` y `destroy`. Ocultar, volver a mostrar y desmontar la grilla permite comprobar la retirada de contenido y suscripciones. Mostrar por separado el montaje Vanilla y React y enlazar cada paso con el miembro de referencia correspondiente.

Como segunda aplicación, la columna de checkbox enseña a usar la selección de la grilla, operar con puntero y teclado y personalizar la vista con `checkboxView`. En las recetas externas se muestra dónde obtener la instancia lista y cómo dar de baja una suscripción. Comprobar los recorridos de seguir productos al ordenar, restaurar una selección en memoria, recuperar posiciones cuando se conoce su correspondencia, identificar productos por código y guardar, restaurar u olvidar la vista. Mantener los casos de datos reemplazados, claves ausentes o ambiguas y almacenamiento inválido o indisponible. Contar cada caso con el vocabulario del manual.

## Sandbox sin código

El lector abre **Probar la grilla**, encuentra datos y una grilla operable y cambia opciones con controles etiquetados. El conjunto inicial cubre tema, visibilidad, orden y ancho de columnas, y selección. Hay una forma de recuperar columnas aunque se oculten todas. La grilla y el panel de código representan la misma configuración efectiva. Al cambiar un ancho o una visibilidad desde los controles, se ve el efecto y se puede copiar cómo reproducirlo en la integración elegida. Si la grilla permite el mismo cambio por interacción directa en ese ejemplo, también se refleja en los controles y en el código.

Distinguir configuración de interacciones transitorias. El código copiable incluye los imports, configuración y operaciones públicas necesarias para reproducir las opciones mostradas, con acceso al CSS y a los datos del ejemplo. Un movimiento del puntero o del foco no obliga a serializar la sesión. Cambiar entre Vanilla y React conserva las elecciones que ambas variantes representan. **Restablecer** recupera la configuración y el estado iniciales de la demo.

Los cambios aplicables a una instancia activa usan sus mecanismos públicos y preservan el estado compatible. Cuando una opción se lee al crear la grilla, el control indica que el cambio va a reiniciarla y qué estado de la demo se restablece. La instancia saliente se libera una vez. Los controles, el código y el foco siguen siendo utilizables después de reiniciar. Todo este recorrido funciona en el sitio estático, sin editar archivos ni escribir código. Las demos dedicadas siguen siendo accesibles independientemente del configurador.

**Visibilidad tras cambiar de integración.** Al pasar de Vanilla a React o volver a Vanilla, la primera acción de ocultar o mostrar una columna opera sobre la instancia visible. La casilla y el código copiable reflejan ese mismo cambio en la integración activa.

**Ancho efectivo.** Después de arrastrar un separador, el valor que usa el control para su próxima operación coincide con el ancho efectivo de la columna, también cuando queda entre dos píxeles enteros. La etiqueta y el código copiable expresan el mismo valor. Un ajuste incremental parte de ese ancho y aplica el paso del control dentro de los límites de la columna. El tipo de control y el formato local del número quedan a criterio del manual.

**Ajuste desde un ancho fuera del rango habitual.** Una vez aplicado el ancho por arrastre, el control permite dar el siguiente paso en cualquiera de los dos sentidos que admita la columna. El extremo usado para presentar el rango habitual del panel no puede impedir un paso válido. Cada pulsación parte del último ancho efectivo. Con el control de **Nombre** enfocado a 700 px, la primera flecha derecha aplica 701 px y la flecha izquierda siguiente aplica 700 px. El mecanismo para representar el rango queda a criterio de la implementación.

**Escala del deslizador durante el arrastre.** La posición del ratón se interpreta con los extremos y el paso vigentes inmediatamente antes de presionar el botón sobre el deslizador. Esta regla se aplica ya al primer cambio, incluso si se presiona directamente sobre la pista y esa presión lleva el ancho al máximo presentado. Mientras se mantenga el botón presionado, el panel aplica el ancho en vivo y conserva la relación entre posición y valor. Volver a una posición anterior reproduce su ancho efectivo. En cada cambio coinciden el encabezado, el valor del control, la etiqueta y el código copiable.

Al soltar, el panel termina el gesto y recalcula la escala desde el último ancho efectivo. El recálculo conserva ese ancho. La próxima pulsación de teclado aplica el paso del control y el próximo arrastre parte de la escala que el control presente entonces. Si el gesto termina fuera del control o el control se desmonta, la escala de ese gesto deja de regir para interacciones posteriores.

## Demos y enlaces estables

Conservar los doce accesos por hash y su destino funcional aunque se reorganice la galería. Mantener el acceso de verificación a la instancia donde exista. Cubrir catálogo, columnas, controles con estado, temas, selección, eventos, contenido dinámico y texto especial o RTL. Los escenarios de rendimiento conservan datos, modos y recorrido para mediciones comparables. La equivalencia de rutas y los detalles de prueba pertenecen al [mantenimiento del sitio](../../docs/README.md).

## Acceso, errores y limpieza

Los controles de integración, código, copia, configuración y reinicio se pueden usar con teclado. La variante activa y las opciones de la grilla se identifican también sin depender del color. En una ventana estrecha, el lector puede operar la demo, volver al texto y consultar el código. La navegación del manual respeta las teclas que procesa la grilla enfocada.

Un enlace desconocido ofrece volver al manual o a los ejemplos. Si falla el montaje, se muestra una explicación breve y una salida o reintento, liberando también los recursos creados antes del fallo. Reiniciar, cambiar de ejemplo y salir liberan instancias, suscripciones, listeners y temporizadores salientes. Un recurso remoto fallido en una demo no impide usar los demás controles. Una fuente requerida ausente, una variante sin entrada, un destino roto o un símbolo sin documentación se identifican en la validación del build.

**Montaje parcial en Vanilla.** Desde que `createGrid` devuelve una instancia, el ejemplo que la obtuvo responde por su limpieza. Si falla el paso siguiente, esa instancia recibe exactamente un `destroy()` antes de habilitar el reintento. En un ejemplo que monta varias grillas, la misma regla rige para cada instancia ya creada, aun si la excepción ocurre mientras se prepara otra región. El ejemplo libera también las suscripciones, listeners y temporizadores que haya adquirido. El visor muestra el error y permite reintentar. El reintento crea sus propias instancias y al salir libera cada una exactamente una vez.

## Documentación para asistentes y guía de uso

El sitio ofrece `/llms.txt` como índice breve de KDataGrid y versiones Markdown de las guías y la referencia. El índice identifica la revisión documentada o la distribución a la que corresponde, distingue Vanilla y React y enlaza directamente los recursos de instalación, tareas, estilos, extensiones, API y ejemplos. Cada recurso es legible como texto al solicitarlo directamente en el sitio estático. Sus enlaces resuelven desde la URL servida. Los títulos, ejemplos, imports y firmas provienen de las mismas fuentes que la página humana. Un ejemplo incluye su código o enlaces directos a todos los archivos necesarios. El contenido Markdown desarrolla o representa en texto las relaciones mostradas en diagramas. Quedan fuera el shell del sitio, las etiquetas MDX sin expandir y los registros del proyecto. [Convención llms.txt](https://llmstxt.org/)

**Ayuda al lector.** Una página visible y localizable por búsqueda, «Usar la documentación con un asistente», explica qué archivo elegir y dónde entregarlo. Desde allí se puede abrir el índice, obtener el Markdown de un tema y copiar un ejemplo de consulta. Incluir estos recorridos:

| Dónde trabaja el lector | Instrucción que debe poder seguir |
|---|---|
| Chat o asistente que puede abrir URLs | Copiar la URL del índice para descubrir recursos, o la URL Markdown de una guía para una pregunta puntual. Indicar la integración y la tarea. Si el asistente no puede acceder al sitio local del lector, usar el texto o el archivo. |
| Chat que acepta archivos o texto pegado | Abrir el Markdown pertinente, guardarlo o copiarlo, adjuntarlo o pegarlo en la conversación junto con la pregunta. Para una tarea concreta bastan la guía y la entrada de API aplicables. |
| Asistente en un editor con acceso al proyecto | Guardar o señalar el archivo Markdown que corresponde a la revisión instalada. Incluirlo en el contexto de la consulta mediante la función de archivos del editor y pedir una solución para el código del proyecto. |

Dar al menos una consulta lista para adaptar. Por ejemplo: «Uso KDataGrid con React. Con la guía de columnas y la referencia adjuntas, mostrame cómo ocultar la columna Precio desde un botón y volver a mostrarla. Usá las importaciones y los métodos de esta revisión». Explicar cómo contrastar el resultado con el ejemplo ejecutable y la firma de la referencia. La ayuda debe ser útil también para quien sólo tiene el sitio en su máquina. El resultado se comprueba por los recursos disponibles y por los pasos que puede seguir una persona, sin exigir una cuenta en un proveedor o una respuesta específica de un modelo.

## Mantenimiento e integración

Mantener una única fuente por ejemplo e integración. Un cambio en la fuente llega al ejemplo ejecutado, al código visible y a los recursos Markdown en la misma revisión. Los controles del configurador y la representación copiable se comprueban contra el mismo estado. La búsqueda pública y el índice para asistentes deben construirse a partir de los destinos de producto.

La organización técnica, la extracción de código y la elección de componentes del sitio quedan a criterio de la implementación.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
