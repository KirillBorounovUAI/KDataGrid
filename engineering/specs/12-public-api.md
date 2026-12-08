# API pública

**TL;DR** — `createGrid(host, options)` devuelve una `GridApi<T>` estable por instancia. Los adaptadores entregan esa misma interfaz. Las operaciones trabajan sobre identidades lógicas incluso cuando no hay DOM para el destino.

## Entrada y estabilidad

Importar desde los puntos de entrada de los paquetes. La [referencia por miembro](../../docs/src/content/docs/referencia/index.mdx) describe la superficie distribuida. Para tipos exactos consultar [exportaciones](../../packages/kdatagrid-core/src/index.ts), [declaraciones](../../packages/kdatagrid-core/src/types.ts) y [React](14-react.md). Al modificar una firma acordada actualizar su contrato y referencia juntos. Los módulos internos, símbolos de cooperación, almacenamiento y DOM auxiliar pueden cambiar.

El host está disponible y dimensionado al montar. `dataset` y `columns` son obligatorios. Configurar al crear esquema, defaults, selección múltiple, altura mínima y entradas de rueda y tacto. La presentación inicial admite clases, estilos y resolutores de fila. `on` instala observadores antes de inicializar. La API es la autoridad para consultar y cambiar estado vivo. Cambiar el esquema requiere otra instancia. El consumidor trata definiciones, datos y resultados de lectura como inmutables.

## Índices y errores

Un entero fuera de dominio es un error de argumento. Distinguirlo de una referencia válida sin presentación o sin destino disponible. Validar antes de mutar lo que la operación exige validar en conjunto. En la API imperativa de cambios, el booleano expresa cambio efectivo según cada operación. Respetar los retornos específicos de disponibilidad, ausencia o éxito documentados. Una referencia de celda es el par de origen y columna de definición. Una referencia visible agrega posición de vista a la identidad de fila. Ninguna referencia numérica transporta identidad entre asignaciones. Para persistir, la aplicación mantiene sus propias claves.

## Capacidades

| Grupo | Consulta y operación | Contrato |
|---|---|---|
| `data` | Dataset, conteo, fila, valor bruto y de presentación, reemplazo completo | [Datos](02-data-and-sorting.md) |
| `view` | Conteo y traducción en ambos sentidos entre origen y vista, independiente del montaje | [Datos](02-data-and-sorting.md) |
| `sorting` | Leer y aplicar descriptores por prioridad, limpiar | [Ordenamiento](02-data-and-sorting.md) |
| `selection` | Pertenencia, conteo, agregado, captura, cambios individuales y masivos | [Selección](07-selection.md) |
| `navigation` | Consultar, fijar o liberar la actual y revelarla según operación | [Navegación](08-navigation-and-focus.md) |
| `viewport` | Primera fila, pasos, página, visibilidad, rectángulos y revelado | [Desplazamiento](05-scrolling-and-geometry.md) |
| `columns` | Definición y modelo, orden completo y visible, visibilidad, ancho y autoajuste | [Columnas](03-columns.md) |
| `styles` | Reevaluar reglas de presentación en lo montado | [Estilos](10-styling.md) |

`focus()` solicita el foco de navegación. `on` permite escuchar por nombre y liberar la suscripción. `batch` agrupa modificaciones síncronas. `destroy` termina la instancia. Rigen las reglas de [eventos y ciclo de vida](13-events-and-lifecycle.md). Mantener tipos relacionados con `T`, nombres uniformes y la misma semántica en integraciones y servicios equivalentes.

## Uso desde extensiones externas

Un menú contextual resuelve el destino del evento, consulta la API y decide qué comandos ofrecer. Un persistidor escucha cambios efectivos y restaura orden completo, visibilidad y anchos en un batch, validando compatibilidad con el esquema. Un atajo cancela la acción de grilla y ejecuta un comando. Estas operaciones deben ser posibles sin leer el DOM privado ni conservar referencias a nodos reciclables. Para controlar contenido funcional por columna usar [extensiones](11-extensions.md).

## Aceptación

Probar una misma fila antes y después de ordenar, fuera del viewport y tras otra asignación. Contrastar referencia válida oculta e índice inválido. Restaurar un layout con columnas ocultas sin cambiar identidades. Verificar que las consultas devuelven estado actualizado y que modificar una copia de un resultado no permite alterar el modelo por fuera de sus operaciones.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
