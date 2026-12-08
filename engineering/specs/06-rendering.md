# Renderizado de celdas

**TL;DR** — El core controla la caja de la celda. El renderer controla su contenido y libera lo que crea. La medición del layout puede repetirse sin ejecutar otra vez el renderer.

## Entrada y propiedad

En una columna de datos se obtiene la fila por índice de origen, se evalúa el accesor y se aplica el formateador si existe. El renderer recibe el valor de presentación opaco y el contexto tipado. Ordenar usa los [valores de datos](02-data-and-sorting.md). Las [extensiones](11-extensions.md) tienen un circuito independiente.

Cada celda tiene una caja estructural y un host de contenido. El core posee posición, ancho, estilo controlado, estados, foco lógico y recorte. El renderer sólo escribe dentro del host. Puede ser una función simple o un objeto con opciones de permanencia, medición y activación. Consultá [firmas y valores](../../docs/src/content/docs/referencia/renderers.mdx).

## Vida del contenido

| Modalidad | Regla |
|---|---|
| `slot`, predeterminada y usada por los integrados | El contenido pertenece al lugar físico. Al reutilizarlo, liberar el contenido anterior antes de resolver y presentar el nuevo. |
| `logicalCell` | La clave reúne generación de vista, índice de origen e índice de columna. Conservar host, instancia y registro de limpieza mientras esa celda siga montada, aunque cambie de posición. Es la modalidad de React. |

La limpieza devuelta por el renderer se ejecuta una sola vez al terminar la vinculación. Retirar contenido, listeners y recursos pendientes. Un resultado asíncrono tardío no debe escribir en una celda reasignada. La pérdida de visibilidad vertical por sí sola permite retención. Ocultar la columna, expulsar la fila, invalidar la vista o destruir la instancia sí termina la vinculación. Reordenar columnas, medir, desplazar, cambiar anchos, selección o tema deben preservar el contenido común según [virtualización](04-virtualization.md).

## Tamaño y capacidades

Confinar horizontalmente el contenido aun cuando tenga ancho intrínseco mayor. Permitir el crecimiento vertical natural por encima del mínimo. El host aplica la política de líneas de la columna. `word` conserva saltos explícitos e intenta cortar entre palabras. `anywhere` admite cortes dentro de secuencias largas. `none` presenta una sola línea con recorte y elipsis, sustituye CR y LF por una marca visible o equivalente y no agrega un tooltip automático. Los componentes con layout propio se adaptan a su ancho disponible. Una imagen, fuente, transición o actualización interna puede alterar el alto después del montaje. Incorporar estos cambios por el circuito común de geometría. La medición opcional de ancho preferido participa en [autosize](03-columns.md) sin imponer un ancho de layout ni mantenerlo actualizado continuamente.

- Texto por defecto. Presentar texto como tal, respetar saltos y política de líneas, con elipsis al truncar. Proveer ancho preferido.
- Imagen. Aceptar dimensiones previas opcionales y carga diferida. Conservar proporción y tamaño natural cuando cabe, reducir al ancho disponible cuando lo excede.
- Enlace. Mostrar texto con la misma política de líneas. Permitir puntero y tacto, excluirlo de la tabulación propia y ofrecer activación con Enter. Conservar la navegación lógica de la grilla.

## Activación con Enter

Al procesar un `keyDown` de Enter cuya acción predeterminada esté habilitada, el grid consulta el renderer de la celda de datos actual. Si expone `activate`, lo invoca una vez con el `displayValue` de esa celda. Esta activación consume la acción de Enter. Si la capacidad está ausente se aplica el avance normal de [teclado](08-navigation-and-focus.md).

**Aceptación.** Con current en la primera de dos filas y un renderer que registra la activación, pulsar Enter. Se registra el valor de presentación de la primera celda una vez y se conservan current y selección si el renderer no los modifica. Repetir en una celda sin la capacidad y observar el avance normal. Si el handler público invoca `preventGridDefault()`, la activación y el avance quedan cancelados.

## Comprobaciones

Contar altas y liberaciones al recorrer una ventana, volver, ordenar, ocultar y destruir. Cambiar el tamaño de una imagen después del montaje y durante reciclado. Verificar alturas, recorte y ausencia de escrituras tardías. Repetir con un componente con estado y con una fila retenida. Para la integración por portales rige también [React](14-react.md).

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
