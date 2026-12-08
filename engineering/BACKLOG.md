# Pendientes

**TL;DR** — Este registro separa diferencias conocidas, decisiones de detalle y trabajo diferido. Ninguna entrada autoriza implementar. Las reglas ya cerradas se consultan en el [contrato](specs/README.md). Las claves P que siguen siendo útiles identifican asuntos abiertos.

## Cambios activos

No hay enmiendas activas ni acuerdos de producto a la espera de especificación.

## Otros límites y cuestiones abiertas

- **Command en macOS.** Contrastar la selección por clic, el rango con Shift y las casillas con teclado nativo. La [regresión de interacción](TESTING.md#teclado-selección-y-extensiones) probó Meta en Windows.
- **Geometría dependiente de la posición (P40, P41).** La regla usa alturas efectivas de cada disposición. Las pruebas comunes y los dos barridos de posiciones cercanas están definidos en [geometría](checks/geometry.md). Una fila profunda que sólo se achica en otra posición o varias variaciones simultáneas pueden invalidar una cota y hacer depender el límite del origen. Comparar dos orígenes con la misma geometría y una referencia exhaustiva pequeña. Queda diferido el tratamiento general de selectores arbitrarios. Mantener trabajo local.
- **Animaciones condicionadas por CSS.** Se conserva el pulso común. La detección de si seguirá aplicándose en otra posición tiene límites con hojas inaccesibles, pseudoelementos, orden de capas y `@scope`. Separar un reinicio causado por medición del cese legítimo de un selector. Ver [animación](checks/animation.md).
- **Vistas propias de checkbox (P44).** El manual documenta `data-kdg-extension-interactive` para evitar que además se procese el clic de fila. Decidir si formalizar el marcador, reconocer el host automáticamente o mantener la dependencia documentada. Probar vistas de frameworks, Shift, cancelación y clic fuera del control.
- **Selectores de temas (P50).** La receta de foco usa `.kdg-root:focus::after`. Alto contraste usa además `.kdg-row-current::after` y `.kdg-header-viewport`. Decidir qué estabilidad ofrecer o cómo evitar esas dependencias. La franja pública del separador y las variables de color sí están definidas.
- **Segundo puntero antes del umbral (P55).** La exclusividad durante resize y reorder está cerrada. Queda decidir si también debe descartarse el segundo clic mientras el primero sólo presiona un encabezado. Hoy se ignora. Probar tras soltar sin arrastrar.
- **Precisión del configurador (P57, baja prioridad).** Chromium puede redondear a 15 dígitos el valor nativo del rango. Con escala 1,25 se observó 353,5999755859375 px en grilla, etiqueta y código, con una diferencia mínima en el control. Distinguir este límite del paso de teclado y la escala estable durante arrastre, que ya tienen pruebas.
- **Node del repositorio (P42).** La raíz declara `>=18` y el sitio requiere un rango más estrecho. Decidir si alinear el entorno de mantenimiento o seguir explicando la diferencia. Esto no fija un requisito de Node para una aplicación consumidora en el navegador.

## Precisiones que pueden esperar a un caso real

Las firmas de la distribución y los ejemplos muestran cómo operar hoy. Antes de elevar una elección local a garantía estable, acotar la pregunta y comprobar el caso correspondiente.

| Tema | Qué falta precisar o medir |
|---|---|
| Superficie y defaults (P01–03, P18, P25) | Estabilidad de firmas de bajo nivel, normalización y aceleración de rueda, valores dimensionales, defaults aplicables a extensiones, contenido exacto de modelos y lectura de valores en columnas funcionales. |
| Tamaño (P07, P19) | Alcance tipográfico del autosize fuera del DOM, en especial con contenido arbitrario. Precisar qué ancho persiste y se notifica al combinar fill, cambio manual y autosize. |
| Escala (P06, P08–10) | Medir captura, igualdad neta, restauración y fragmentación tras ordenar. Incluir primera construcción de la inversa, memoria y rango numérico admitido antes de ampliar garantías. |
| Selección (P11–14, P34) | Efecto de operaciones programáticas y cabecera sobre el ancla, selección disjunta con Shift en casilla, validación completa de iterables y cambios del agregado cuando varíe el dominio. La captura entre generaciones ya se rechaza. Falta decidir si admitir objetos estructurales construidos por terceros. |
| Extensiones (P15–17) | Precisar coordinación con acciones de vistas propias, altas y limpieza de cabecera, idempotencia y canal general para consumir interacciones. Ocultar y mostrar sí tiene ciclo definido. |
| Geometría y foco (P20–22, P26) | Alineación preferida de una fila demasiado alta ya intersectada, rectángulo completo o recortado, bordes horizontales y área de tamaño cero, consulta de posición lógica al ocultar todo, restauración de layout con medición intermedia, teclas sin actual y menú desde teclado. Preservar el contrato de Tab y revelado por filas. |
| Eventos (P24, P32) | Precisar bajas durante entrega, errores de observadores, reentrada fuera de los casos definidos y causa de ajustes generales de layout que coinciden con otra mutación. Mantener la causa del destino pendiente cuando corresponde. |
| Presentación e integración (P29–31, P33) | Evaluar sólo si se necesita cambiar la raíz Vanilla en vivo, estabilizar la forma invocable de `ReactRenderer<T>`, ampliar evidencia de versiones React, servidor y fases de efectos, o invalidar contenido React que sigue montado. Preservar el coste de scroll. |

## Trabajo diferido

### Filtrado

Queda para otra etapa. Se acordó evaluar sobre el origen antes de ordenar. El dominio navegable resultante gobierna selección, Ctrl+A y cabecera. Descartar definitivamente las filas excluidas de la selección. Si la actual permanece, conservar su identidad. Si desaparece, usar su posición visual anterior limitada a la última disponible, mantener columna y no seleccionar automáticamente. Sin filas queda nula. Reconciliar vista y bindings. Evaluar un predicado arbitrario puede recorrer el dataset. Faltan modelo, UI, API, evento, ancla y detalles de reconciliación.

### Accesibilidad esencial

Propuesta para retomar más adelante en el área A11Y. El alcance y la API siguen abiertos. El objetivo inicial es poder identificar, recorrer y operar la grilla con teclado y lector de pantalla en Vanilla y React, manteniendo la virtualización y el trabajo local sobre las filas montadas.

- Evaluar semántica de grilla, nombre y descripción, encabezados, posiciones y totales lógicos, selección y ordenamiento múltiple. Contemplar vista vacía, columnas ocultas o reordenadas, filas recicladas y montaje diferido de React.
- Evaluar conservar el foco DOM en la raíz y comunicar la celda activa con `aria-activedescendant`. Resolver qué anunciar si esa celda sale del viewport, se desmonta o cambia de identidad. Revisar el elemento auxiliar de salida y el orden de lectura tras reordenar columnas.
- Decidir cómo salir rápidamente con teclado sin perder selección, cómo operar encabezados y seleccionar filas no contiguas, y cómo nombrar checkboxes, imágenes, columnas sin texto y contenido personalizado. Respetar los acuerdos vigentes de foco y teclado salvo decisión explícita.
- Verificar foco visible, contraste, colores forzados, zoom, árbol de accesibilidad, navegación con NVDA y coste con datasets grandes. Documentar las responsabilidades del consumidor.
- Evaluar para una etapa posterior el redimensionamiento y reordenamiento accesibles, la interacción con varios controles por celda, los anuncios avanzados, el tacto y una revisión integral de WCAG. Esta propuesta no acredita conformidad.

### Columnas congeladas

Evaluar cómo mantener columnas visibles durante el desplazamiento horizontal. El primer caso es conservar a la izquierda la columna de selección. La extensión de checkbox podría usar una capacidad general de la grilla. Quedan abiertos el alcance, la API y la interacción con reordenamiento, visibilidad y navegación.

### Virtualización de columnas

Evaluar montar sólo las columnas necesarias en vistas muy anchas. Medir el coste actual antes de elegir una estrategia. Considerar cómo conservar la altura de cada fila cuando la celda más alta queda fuera de la ventana horizontal, además del foco, los renderers y las columnas congeladas.

### Ejemplo de copiado al portapapeles

Agregar al manual una extensión de ejemplo que copie las filas seleccionadas como texto tabulado para pegar en una planilla. Usar la API pública, respetar el orden de vista y las columnas visibles en su orden actual, y mostrar cómo obtener texto de celdas personalizadas sin depender del DOM montado. Contemplar encabezados, atajos de teclado y selección de texto dentro de controles.

### Otros posibles trabajos

- Selección de celdas o columnas, edición y validación e interacciones de puntero adicionales necesitan un caso de uso y contrato propios. Mantener separadas unidad de selección y cardinalidad.
- Evaluar comandos de portapapeles, eliminación externa, menú contextual, exportación, persistencia, panel de columnas, overlays, filas expandibles y navegación sincronizada como consumidores de la API. Exigir un motivo concreto antes de agregar capacidades al core.
- Estado controlado, identidad externa, altura máxima y permisos de ocultación quedan diferidos. Se conserva el esquema fijo. Mostrar y ocultar cubre la variación habitual.
- Ampliar benchmarks y cobertura de navegadores y equipos cuando se necesiten garantías adicionales. Evaluar incorporar pruebas portátiles de los casos críticos. Ver [verificación](TESTING.md).
