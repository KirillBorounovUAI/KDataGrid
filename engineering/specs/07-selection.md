# Selección por fila

**TL;DR** — Hay un solo modelo por instancia. La pertenencia se expresa por origen y los rangos se calculan en la vista. La selección, su ancla y la celda actual cumplen funciones independientes.

## Dominio y operaciones

`multiSelect` es estructural y vale `true` por defecto. Toda fila navegable puede seleccionarse aunque esté fuera de pantalla. Ordenar conserva la pertenencia y remapea las referencias a posiciones. Asignar datos libera selección y ancla. El estado agregado distingue ninguna, parcial y todas. Una vista vacía cuenta como ninguna. Consultas, cabecera, extensión y estilos leen el mismo modelo.

Con varias filas habilitadas, `select` agrega, `deselect` quita, `toggle` invierte, `replace` sustituye, `clear` vacía y `selectAll` abarca la vista. Pedir el mismo estado es idempotente. Con selección única se permite cero o una fila. Seleccionar reemplaza, invertir la seleccionada la quita, `selectAll` devuelve `false` y una solicitud masiva de varias filas se rechaza sin cambios. Ver [entradas, retornos y consultas](../../docs/src/content/docs/referencia/selection.mdx).

## Interacción

| Acción | Múltiple | Única |
|---|---|---|
| Clic ordinario | Selección exclusiva y ancla en destino | Exclusiva, también al repetir |
| Ctrl o Meta y clic | Alternar la fila y fijar ancla | Exclusiva |
| Ctrl o Meta con Shift y clic ordinario | Extender desde la misma ancla. La implementación agrega el intervalo al conjunto existente | Exclusiva |
| Clic en checkbox | Alternar sin limpiar las demás, fijar ancla. Ctrl o Meta no lo alteran | Alternar entre exclusiva y vacía |
| Shift con clic o checkbox | Rango inclusivo desde el ancla compartida, en orden de vista | Como sin modificadores |
| Space sobre la columna de selección | Equivalente al checkbox, incluido Shift | Alternar |
| Cabecera de selección | Todas si había ninguna o algunas, vaciar si estaban todas | Sin control |

El clic sitúa la celda actual en el destino. Consumir el control evita ejecutar además el clic ordinario. Fuera del control se conserva la interacción normal. Un rango con ancla conserva su extremo inicial para ampliar o reducir. Sin ancla, el primer destino de puntero se selecciona y se vuelve ancla. Para movimiento ver [teclado](08-navigation-and-focus.md). El código actual reemplaza el conjunto al extender sólo con Shift. Ver [precisiones abiertas](../BACKLOG.md) sobre selección disjunta y ancla programática.

## Primer rango después de reemplazar el dataset

`setDataset()` deja vacía la selección y libera el anchor anterior. La inicialización del current en la primera celda disponible cumple una función independiente. En modo multiselección, el primer Shift+clic sobre un checkbox selecciona sólo su fila y la establece como anchor. El siguiente rango se calcula en el orden visual vigente.

**Aceptación.** Establecer un anchor en A y reemplazarlo por B con cinco filas en orden de origen. Hacer Shift+clic primero en el checkbox de la fila 3 y después en el de la fila 4. Las selecciones sucesivas son `[3]` y `[3, 4]`.

## Snapshots y cambios

Una captura conserva pertenencia y conteos aunque la selección viva cambie. Debe poder capturarse, entregarse y consultarse sin enumerar todas las filas seleccionadas. La enumeración explícita sí paga por los resultados. Restaurar equivale a intersectar con el dominio navegable y respetar la cardinalidad. La validez depende de instancia y generación del dataset. Ordenar no invalida la captura. Para trasladar selección entre asignaciones, la aplicación conserva claves propias, las resuelve en el nuevo origen y aplica una selección nueva. Puede agrupar ambas operaciones.

## Restauración de snapshots entre generaciones

`api.selection.replace(snapshot)` exige que el snapshot pertenezca a la generación vigente de la instancia receptora. Ante otra generación devuelve `false`, preserva la selección de destino y esa llamada no genera `selectionChange`. La regla se aplica también si origen y destino cargaron copias distintas del core. El consumidor que entrega explícitamente un iterable de índices está identificando filas del dataset de destino.

**Aceptación.** Capturar en A la selección de la fila 1 y preparar en B una selección distinta. Intentar restaurar el snapshot en B, primero con una copia del core y luego con dos copias independientes. En ambos casos se conserva la selección de B. Como controles, restaurar en A tras cambiar su selección dentro de la misma generación y ejecutar `replace([1])` en B. Cada operación debe aplicar su selección correspondiente. En la secuencia A → B → A la captura original también queda invalidada.

Comparar pertenencia efectiva para notificar. Una sola acción, incluido seleccionar todo, no produce avisos por fila. Diferenciar cambios de dominio de cambios de pertenencia según [eventos](13-events-and-lifecycle.md). El coste de actualizar las vistas de checkbox, clases y cabecera depende de lo montado y de los agregados disponibles. Ver [costes](15-performance.md).

## Aceptación

Alternar dos filas separadas, extender en ambos sentidos y repetir después de ordenar. Comprobar selección, ancla, celda actual y cabecera incluso tras reciclar. Probar todas menos una sobre un origen grande, guardar captura, modificar, restaurar y verificar que la anterior sigue intacta. Repetir con una sola fila permitida, vista vacía y todas las columnas ocultas.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
