# Verificación del manual

**TL;DR** — Probar la salida estática y consumir los paquetes desde proyectos limpios. Ver [contrato](../specs/16-documentation.md) y [comandos](../../docs/README.md).

| Caso | Acción y resultado esperado |
|---|---|
| A. Manual de producto | Con `npm run docs`, abrir el manual, buscar un método y seguir el resultado. Reabrir la misma salida con `npm run preview`. Con `npm run dev`, comprobar el acceso a la referencia en la cabecera y los enlaces alternativos de `/buscar/`. En ambos modos, llegar desde la portada a instalación, ejemplos, API y Markdown. El contenido enseña funciones disponibles. Las instrucciones de mantenimiento, el roadmap y las auditorías quedan en el repositorio. La barra de Astro no aparece en desarrollo. |
| B. Instalación reproducible | En dos proyectos consumidores limpios montar la primera grilla con los paquetes distribuidos, ejecutar la interacción y desmontarla. Vanilla funciona sin React. React resuelve ambos paquetes por sus entradas públicas. El procedimiento no depende de copiar una demo ni de aliases del sitio. |
| C. Claridad editorial y visual | Seguir una selección al ordenar y al reemplazar datos leyendo sólo la guía. El lector puede anticipar ambos resultados. En el esquema de precedencia, identificar por qué Nombre tiene mínimo de 160 px, la otra columna 80 px y qué otra propiedad heredan ambas. |
| D. Referencia | Contrastar el inventario completo con las declaraciones. Revisar por entrada la explicación de uso y los datos pertinentes de referencia. Buscar una opción, un método y un evento. Se llega a una URL estable y se puede aplicar cada uno con la información disponible. |
| E. Código y variantes | En todas las demos, incluidas las preexistentes y las nuevas, abrir **Ver código** desde cada vista donde se ejecutan. El principal y sus auxiliares son legibles y corresponden al ejemplo. En tareas compartidas, cambiar Vanilla / React y verificar importación, fuente, preview y enlace. |
| F. Temas y foco | Ejecutar el tema Material en ambas integraciones. Ordenar, seleccionar, mover el puntero y navegar con teclado. Comparar con una segunda grilla sin ese tema. En la receta de foco comprobar el perímetro predeterminado, su supresión y la señal alternativa. La grilla conserva el foco y las flechas siguen moviendo la celda actual. |
| G. Extensiones | Construir la columna de números a partir de la guía en las dos integraciones. Probar ordenamiento, desplazamiento y visibilidad. Verificar que se muestra la posición correcta y que tras desmontar y volver a montar hay una sola respuesta por acción. Completar las recetas heredadas de selección y vista. |
| H. Configurador | Desde la salida estática cambiar tema, ancho, orden y visibilidad, ocultar todas las columnas y recuperar una. Probar la selección y una opción de creación que requiera reiniciar. La vista, los controles y el código concuerdan. Cambiar de integración mantiene las elecciones compartidas. Copiar la configuración a un consumidor y contrastar el resultado. Restablecer recupera el inicio. |
| I. Ayuda para asistentes | Desde el manual, encontrar la ayuda, abrir `/llms.txt` y seguir en texto una guía y una referencia. Completar un recorrido por URL y otro mediante archivo o texto desde el sitio local. El lector dispone de pasos, consulta de ejemplo y medios para verificar el resultado. Contrastar una firma, un ejemplo React y el CSS del tema con lo publicado para humanos. |
| J. Fuente común y distribución | En una copia temporal editar una opción de un ejemplo. Reconstruir y observar el mismo valor en la grilla, el código mostrado y el recurso Markdown correspondiente. Servir sólo el build y repetir el acceso profundo a una demo, el configurador y los recursos para asistentes. |
| K. Regresión | Abrir los doce hashes históricos y comprobar el escenario asociado. Repetir las interacciones de referencia afectadas, incluidas las de altura dinámica. Alternar demos y variantes, provocar un fallo parcial de montaje y reintentar. Registrar limpieza, navegación y ausencia de callbacks duplicados. |

## Liberación de recursos y configuración

Usar la salida estática de una misma build identificada y un navegador con layout real. Para probar fallos se admite una copia de prueba de esa revisión que permita observar cada instancia e inducir la excepción una sola vez. Contar las llamadas a `destroy()` desde que se obtiene cada instancia. Vaciar el contenedor también elimina sus raíces visibles y por sí solo no acredita la limpieza.

| Caso | Recorrido | Resultado esperado |
|---|---|---|
| K · filas retenidas | En la variante Vanilla, inducir el fallo inmediatamente después del retorno de `createGrid`, antes del siguiente paso del montaje. Observar el error, reintentar con el fallo desactivado, interactuar y salir. | Antes de reintentar, la primera instancia ya recibió un `destroy()`. El reintento deja una grilla funcional y una interacción produce una sola respuesta. Al salir, los conteos por instancia son `[1, 1]`. |
| K · galería de temas | En Vanilla, dejar que se cree la grilla clara e inducir un fallo durante la preparación de la región oscura, antes de crear su grilla. Reintentar, operar ambas grillas y salir. | Al mostrarse el error, la instancia clara ya recibió un `destroy()`. Tras el reintento hay dos grillas funcionales y los conteos en orden de creación son `[1, 0, 0]`. Al salir pasan a `[1, 1, 1]`. |
| H · cambio de integración | Pasar de Vanilla a React. Como primera acción del panel, ocultar **Nombre**, volver a mostrarla, regresar a Vanilla y repetir sin recargar. | Cada acción cambia en el primer intento la casilla, la columna visible y el código copiable de la integración activa. |
| H · ancho fraccionario | Arrastrar **Nombre** hasta 487,25 px en Vanilla y 486,75 px en React. En cada variante, comparar el ancho de la grilla, la etiqueta, el valor operativo del control y el código copiable. Decrementar una vez desde el panel y repetir la comparación. | Los cuatro valores coinciden antes y después del ajuste. Si el paso elegido es de 1 px, los nuevos anchos son 486,25 y 485,75 px, respectivamente. Se conserva el control que parte de 487 px en ambas integraciones. |

## Ajuste desde un ancho fuera del rango habitual

En la salida estática de `/probar/`, ejecutar la secuencia completa en Vanilla y repetirla en React sobre la misma build. Arrastrar el separador de **Nombre** hasta 700 px y enfocar su control de ancho. Pulsar una tecla por vez y observar el resultado antes de la siguiente. En cada fila, leer el ancho del encabezado en el layout, el valor operativo del control, la etiqueta y el ancho de **Nombre** en el código copiable de la integración activa.

| Momento | Encabezado | Control | Etiqueta | Código copiable |
|---|---:|---:|---:|---|
| Después del arrastre | 700 px | 700 | 700 px | `width: 700` |
| Primera flecha derecha | 701 px | 701 | 701 px | `width: 701` |
| Flecha izquierda siguiente | 700 px | 700 | 700 px | `width: 700` |

Repetir los controles fraccionarios de H con el paso de 1 px. En Vanilla, desde 487,25 px la primera flecha izquierda debe dar 486,25 px. En React, desde 486,75 px debe dar 485,75 px. Comparar los mismos cuatro valores antes y después de la pulsación.

## Escala del deslizador durante el arrastre

En la salida estática de `/probar/`, ejecutar el recorrido primero en Vanilla y después en React sobre la misma build. Llevar **Nombre** a 700 px arrastrando el separador de la columna. Comprobar que el deslizador del panel presenta un máximo de 800 px. Desde ese punto, operar el propio deslizador con el ratón y observar el resultado después de cada acción.

| Acción | Resultado esperado |
|---|---|
| Presionar la pista junto al extremo derecho, en una posición que seleccione 800 px. Mantener el botón presionado. | La grilla ya mide 800 px antes de soltar. El máximo presentado sigue siendo 800 px. |
| Sin soltar, alternar seis movimientos entre dos posiciones separadas por 1 px junto al borde. | La escala conserva sus extremos y su paso. Cada posición repite el ancho de su primera visita. Ambas posiciones pueden corresponder al mismo valor. |
| Mover el ratón hacia el interior de la pista hasta obtener un ancho menor y volver al extremo, todavía con el botón presionado. | El ancho disminuye en vivo y vuelve a 800 px. |
| Soltar en el extremo. Con el control enfocado, pulsar flecha derecha una vez y luego flecha izquierda una vez. | Al soltar se conservan los 800 px. La primera tecla lleva la columna a 801 px y la segunda la devuelve a 800 px. |

En cada paso comparar el ancho del encabezado en el layout, el valor operativo del deslizador, la etiqueta y el ancho de **Nombre** en el código copiable. Registrar también los extremos del control antes de presionar, mientras se mantiene el botón y después de soltar. El recorrido de ancho fuera del rango de esta sección sirve de control del teclado y de los anchos fraccionarios.
