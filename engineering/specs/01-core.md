# Modelo del core

**TL;DR** — KDataGrid presenta una vista navegable de datos locales con acceso síncrono por índice. El core controla estado, geometría e interacción en el DOM. El adaptador React comparte ese motor. El consumidor controla los datos y el contenido que aporta.

## Fronteras

| Concepto | Responsabilidad |
|---|---|
| Dataset | Objeto inmutable durante una asignación. La fila se identifica por `sourceIndex`. |
| Vista | Secuencia navegable tras aplicar el orden. `viewIndex` es una posición dentro de esa secuencia. |
| Ventana o viewport | Área física que recorta filas y columnas. Puede mostrar sólo parte de la última fila y de las columnas de los extremos. |
| Presentación montada | Nodos vinculados a filas, incluidos los retenidos fuera de la ventana. Su cantidad no indica cuántas filas son visibles. |
| Columna | `columnIndex` estable dentro del esquema. `displayIndex` designa su posición en el orden completo. La proyección visible puede contener menos columnas. |
| Celda actual | Destino lógico del teclado. Independiente de selección, foco DOM y posición de la ventana. |
| Ancla de selección | Extremo de referencia de un rango. Puede no coincidir con la fila actual. |
| Vinculación (*binding*) | Asociación temporal entre un lugar de presentación y una celda lógica. El mismo nodo puede servir sucesivamente a distintas filas. |

Los índices comienzan en cero. Usar números enteros seguros y evitar conversiones de índices o conteos a enteros con signo de 32 bits. Los tamaños y rectángulos conservan las fracciones que admita el navegador. No depender de una altura física total proporcional a la cantidad de registros.

## Autoridad y generaciones

La API consulta y modifica el modelo. Una clase CSS, un checkbox montado o el contenido de un atributo DOM son proyecciones. Nunca reconstruir selección, identidad, orden ni geometría lógica leyendo esas proyecciones. Sí se mide el layout real para tomar decisiones geométricas.

Cada instancia tiene un esquema fijo. Cada asignación de datos establece una identidad nueva. Cada cambio efectivo de la secuencia navegable invalida las vinculaciones de la vista anterior. Distinguir la generación de datos, la de vista y el período usado para calcular la geometría. Una misma posición numérica puede pertenecer a cualquiera de varias generaciones sucesivas.

| Cambio | Qué conserva |
|---|---|
| Navegar o desplazar | Identidades y orden. Una celda común mantiene contenido y estado local según su contrato. |
| Redimensionar o reordenar columnas | Identidades de filas y columnas, selección y contenido común. Puede cambiar la altura. |
| Ocultar columna | Definición, posición y estado lógico de columna. Se libera su presentación. |
| Ordenar | Dataset e identidad de filas. Cambian posiciones y generación de vista. |
| Asignar datos | Instancia y esquema. Se reinicia el estado dependiente de filas. |
| Destruir | Termina la instancia. Las acciones conservadas no pueden afectar otra grilla. |

## Composición

El host proporciona ancho y alto efectivos. La raíz ocupa ese espacio. El encabezado admite varias líneas. Si cambia de altura se recalcula el área del cuerpo. El encabezado permanece fijo verticalmente y acompaña el desplazamiento horizontal del cuerpo. Todas las filas comparten con el encabezado una resolución de anchos y posiciones. El espacio de la barra vertical se descuenta una vez. El scroll horizontal nativo puede reducir el alto útil.

Se virtualizan filas completas. Cada fila montada contiene las columnas visibles configuradas, incluidas las que quedan fuera horizontalmente. La posición vertical es una fila de vista alineada arriba. La altura real surge del contenido, del estilo y del mínimo de fila. Una fila excepcionalmente alta se recorta. No hay posición vertical intrafila.

## Actualización coherente

Una operación valida sus entradas, modifica el estado lógico, aplica el trabajo de presentación necesario y entrega los cambios observables. Puede diferir o agrupar trabajo compatible con esas garantías. Una consulta dentro de un batch ve las operaciones anteriores. Una consulta física puede necesitar adelantar layout. Un renderer React puede presentar contenido después del retorno y completar la navegación en las condiciones del [contrato geométrico](05-scrolling-and-geometry.md).

Resolver únicamente las dependencias afectadas. Separar trabajo del modelo, escritura de DOM, lectura de layout y notificación. Una reconciliación debe converger con contenido estable. La destrucción invalida tareas pendientes y libera los recursos de la instancia.

## Casos básicos

- Dos grillas en el mismo documento pueden tener datos, temas, foco, eventos y ciclos de vida independientes.
- Con cero filas permanecen las columnas y los encabezados disponibles. No hay fila actual, selección ni destino vertical válido.
- Con una fila no hay desplazamiento a otra, incluso si la fila excede el área. Sigue siendo seleccionable.
- Con cero columnas visibles se conserva el modelo de filas y se suspende la presentación según [columnas](03-columns.md).
- El consumidor puede construir comandos y presentaciones propias con la [API pública](12-public-api.md), sin inspeccionar nodos privados. La extensión de columna tiene servicios acotados. La aplicación decide persistencia, identidad entre datasets y acceso a datos externos.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
