# Datos, identidad y ordenamiento

**TL;DR** — El dataset conserva su orden de origen. La vista traduce posiciones. Ordenar conserva la identidad de las filas. Asignar datos inicia una generación nueva, incluso al reasignar la misma referencia.

## Entrada y consultas

Aceptar `readonly T[]` o `Dataset<T>` con `rowCount` conocido y `getRow(sourceIndex)` síncrono y de acceso aleatorio. El consumidor garantiza el dominio y la estabilidad del contenido durante la generación. La grilla no necesita copiar ni enumerar las filas para aceptar el dataset. Una aplicación con datos remotos resuelve la disponibilidad fuera del core.

Las operaciones públicas usan índices de origen salvo indicación explícita. El índice identifica una posición de origen dentro de una instancia y generación. Dos posiciones que devuelven el mismo objeto siguen siendo dos filas. No exigir propiedad ID ni usar igualdad del objeto como identidad.

- `data` accede al modelo, al registro y a sus valores aun si la fila no está montada o la columna está oculta. Una columna funcional carece de valor de datos. La implementación devuelve `undefined`.
- `view` cuenta filas navegables y convierte entre origen y posición. La visibilidad física y la visibilidad de columnas no cambian el conteo de filas.
- Sin ordenamiento ambas secuencias coinciden. Evitar una tabla de identidad de tamaño N. Con ordenamiento se admite una permutación de índices y un índice inverso. Ambos deben describir la misma vista antes de exponer el cambio.

Ver [contrato de llamadas](12-public-api.md) y [pipeline de valores](06-rendering.md). Los tipos, nombres de métodos y retornos concretos se consultan en [datos](../../docs/src/content/docs/referencia/data.mdx), [vista](../../docs/src/content/docs/referencia/view.mdx) y [sorting](../../docs/src/content/docs/referencia/sorting.mdx).

## Asignación de datos

Cada `data.setDataset`, incluso A → A y A → B → A dentro de un batch, establece una nueva identidad inmediatamente. Los callbacks sobre contenido viejo y snapshots anteriores no se convierten en acciones sobre la nueva generación por coincidencia de índices.

1. Restablecer vista a orden de origen, modelo de sorting vacío y posición vertical inicial.
2. Vaciar selección y liberar ancla. Establecer celda actual en la primera fila y primera columna visible en orden de presentación, o `null` si falta cualquiera. Esta inicialización no selecciona ni fija ancla.
3. Conservar el esquema, orden, anchos y visibilidad de columnas. Reconciliar la presentación y la referencia geométrica con los datos nuevos. Invalidar navegación diferida antigua.
4. Notificar el reemplazo y los cambios efectivos dependientes conforme a [eventos](13-events-and-lifecycle.md). El consumidor puede aplicar explícitamente un modelo de sorting y una selección nuevos en el mismo batch.

Para preservar registros entre asignaciones, la aplicación captura sus claves de negocio y las traduce a nuevos `sourceIndex`. El core no infiere equivalencias. Un snapshot anterior conserva utilidad para consultar su pertenencia histórica, con las restricciones de [restauración](07-selection.md).

## Modelo de sorting

Lista ordenada de descriptores `{ columnIndex, direction }`. La posición determina prioridad. Admitir `asc` y `desc`. Lista vacía restablece el orden de origen. Rechazar descriptores inválidos, columnas repetidas y columnas funcionales. No modificar parcialmente el modelo al fallar la validación. Copiar o aislar la entrada para que una mutación externa no cambie el orden publicado.

La API puede ordenar una columna de datos oculta o con `sortable: false`. Este permiso sólo gobierna el gesto de usuario. Al ocultar la columna permanece el criterio. Al mostrarla reaparece su indicador. El encabezado muestra dirección y, cuando hay varios criterios, prioridad desde 1.

### Comparación

Usar `sortValueAccessor` o, si falta, `valueAccessor`. El formato de presentación no determina la clave. Con comparación incorporada, invertir el signo en descendente. Si hay comparador propio recibe las dos filas y la dirección, y devuelve el signo final. Para cada par evaluar criterios por prioridad hasta desempatar y resolver empates completos por posición de origen. El orden previo no es un criterio implícito.

El comparador actual trata valores idénticos como iguales, sitúa ausentes primero en ascendente, resta dos números, compara dos fechas por tiempo y en los demás casos compara sus conversiones a texto. Para reglas de dominio, colación, tipos mixtos o valores especiales, suministrar un comparador coherente. Evitar depender de un número u orden particular de llamadas a los accessors.

### Cambios y fallos

Un modelo equivalente es un no-op. En un cambio efectivo, la selección conserva sus miembros por origen. La celda actual y el ancla siguen sus registros. Recalcular sus posiciones de vista y el estilo dependiente de éstas. La posición superior conserva su índice visual, sujeto al límite real. No forzar que el registro actual vuelva al viewport por ordenar. Puede cambiar la primera fila identificada por origen aunque el índice visual sea igual.

Si el comparador lanza, propagar el error. Conservar el modelo y ambas traducciones del último orden válido. El intento no produce `sortChange` ni deja un criterio que impida reintentar. Se conservan las otras operaciones válidas del batch. Publicar sólo un resultado completo. La grilla no revierte efectos externos del código del consumidor.

### Gesto y aceptación

Clic simple sobre encabezado ordenable elige criterio único. Al repetir sobre el único criterio se alterna ascendente, descendente y sin criterio. Ctrl+clic o Command+clic agrega al final, invierte o retira ese descriptor y mantiene las demás prioridades. Reordenar, redimensionar y actuar sobre un control de extensión no deben iniciar sorting accidental. Ver [interacciones](09-interactions.md).

Comprobar con claves repetidas, varios criterios y una columna oculta. Traducir cada índice en ambos sentidos. Seleccionar un registro y ordenar de modo que salga de la ventana. Debe seguir seleccionado. Forzar excepción al ordenar dos valores invertidos, comprobar que modelo y filas coinciden con el estado anterior, corregir el comparador y reintentar el mismo pedido. Reasignar el dataset y comprobar el reinicio aun en batch.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
