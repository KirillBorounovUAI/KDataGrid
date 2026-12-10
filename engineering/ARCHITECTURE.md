# Arquitectura de la implementación

**TL;DR** — Una instancia del core contiene el modelo y coordina el DOM. React conecta props y portales a esa instancia. Este mapa explica dónde cambiar el código. El [contrato por tema](specs/README.md) fija lo que debe conservarse.

## Mapa del motor

La entrada es [createGrid](../packages/kdatagrid-core/src/grid.ts). Allí se construye el estado por instancia, se conectan capacidades, entradas y limpieza y se entrega la API. Los [tipos](../packages/kdatagrid-core/src/types.ts) y el [índice del paquete](../packages/kdatagrid-core/src/index.ts) delimitan la superficie distribuida. El resto se encuentra en [internal](../packages/kdatagrid-core/src/internal/).

| Trabajo | Archivos principales dentro de `internal/` |
|---|---|
| Estado y mutaciones compartidas | `state.ts`, `operations.ts`, `pending.ts` |
| Agrupación, causas y avisos | `transaction.ts`, `events.ts`, `inputEvents.ts` |
| Acceso a filas y orden | `dataset.ts`, `sortEngine.ts` |
| Selección y ancla | `selection.ts`, `intervalSet.ts`, `selectionSnapshot.ts`, `keyboardInput.ts` |
| Estructura, sincronización de DOM y filas | `dom.ts`, `presentation.ts`, `rowPool.ts`, `builtinRenderers.ts` |
| Ventana y medidas | `viewport.ts`, `verticalGeometry.ts`, `geometryQueries.ts`, `geometryScheduler.ts` |
| Navegación pendiente y barra | `deferredNavigation.ts`, `scrollbar.ts` |
| Columnas y medición de texto | `columns.ts`, `columnGeometry.ts`, `columnReorder.ts`, `columnAutosize.ts`, `textMeasure.ts`, `textUtils.ts` |
| Presentación visual | `style.ts`, `styling.ts`, `rootPresentation.ts`, `rowStyling.ts`, `visualState.ts` |
| Extensiones | `columnExtensionServices.ts`, `selectionCheckboxColumn.ts`, `constants.ts` |
| Entrada y foco | `pointerInput.ts`, `keyboardInput.ts`, `headerInteraction.ts`, `wheelInput.ts`, `touchInput.ts`, `currentCell.ts`, `focusInput.ts` |

## Seguir una operación

1. Una llamada o entrada aceptada abre una unidad de modificación. `operations` resuelve referencias contra el modelo vigente. `transaction` distingue el nivel exterior de las operaciones anidadas. Conserva extremos y atribuye cambios por concepto.
2. Las marcas pendientes identifican el trabajo de presentación. Una lectura física puede adelantarlo. `presentation` sincroniza columnas y filas y procesa invalidaciones que aparecen durante el montaje. Un límite de pasadas protege la sincronización ante contenido inestable.
3. `events` distingue entrada inmediata, cierre de gesto y avisos netos. La unidad delimita las altas elegibles. La cola evita despachar recursivamente avisos de estado. Revisar aquí bajas, errores de listeners y destrucción durante la entrega.
4. Una presentación posterior o un resize observado puede abrir otra unidad. Para diagnosticar dos avisos, registrar causa, generación y momento respecto del retorno y del montaje.

## Datos y selección

La vista natural traduce índices sin tabla. Al ordenar se prepara una permutación de índices de origen y se publica al terminar la comparación. La traducción inversa se construye bajo demanda en un `Int32Array` y se invalida al cambiar el orden. El primer acceso puede pagar O(N). El ancho de ese índice y los límites de array y memoria importan antes de prometer escalas extremas.

La selección combina una marca de conjunto completo con intervalos de origen. Con la marca activa los intervalos son excepciones. Esto hace barato seleccionar todo y quitar pocas filas. Los cambios sustituyen arrays de rangos. Una captura comparte la versión que recibió y conserva el token de asignación. El conteo se puede almacenar después del primer cálculo. Comparar representaciones complementarias o convertir un rango visual ordenado a intervalos dispersos tiene coste adicional.

## Ventana y presentación

- El pool separa nodos físicos de la identidad vinculada. Las filas comunes se conservan. Las retenidas siguen vivas. Las cajas auxiliares de sondeo no son por sí solas nuevas filas de datos. El encabezado y el cuerpo comparten un contenedor de desplazamiento horizontal nativo. Los anchos resueltos definen su recorrido incluso sin datos. La pista vertical queda afuera. Su inicio sigue la altura física del encabezado.
- `columnGeometry` calcula los intervalos horizontales y el ancho congelado para las consultas y la navegación. CSS mantiene las mismas celdas en posición mediante `sticky`. La banda de relleno es hermana del host de filas y reutiliza las medidas de la ventana. Desplazarse sólo en horizontal no requiere volver a dibujarla.
- `verticalGeometry` compara cajas en el mismo espacio, descontando la barra horizontal. `viewport` resuelve la ventana local, reutiliza solapamientos y prueba posiciones candidatas al acercarse al final. Para investigar un salto, registrar la primera fila antes, al volver y tras presentar contenido. Contar bindings transitorios.
- La búsqueda usa cotas e historial local de alturas. `TRACKED_POSITIONS` acota el tratamiento de posiciones cercanas. Para una animación puede examinar declaraciones y una réplica inerte de la disposición. Esto evita desconectar contenido vivo sólo para saber si el achique sobreviviría al cambio de posición. Ver [limitaciones](BACKLOG.md).
- `geometryScheduler` reúne avisos de `ResizeObserver` en un frame y reconsidera ajustes diferidos al terminar animaciones o transiciones. La raíz recibe el foco de navegación. `focusInput` distingue el destino del control, el origen del clic y el instante en que resulta seguro revelar el destino.
- La barra mide pista y deslizador físicos al presionar. Conserva escala y propietario hasta terminar. El dibujo puede usar el borde inferior como referencia directa. Una diferencia diminuta puede ser recorrido real, por lo que un umbral absoluto eliminaría gestos válidos.

## Adaptador y cooperación privada

El [componente](../packages/kdatagrid-react/src/index.tsx) conecta props confirmados, refs y callbacks. [rootStyle](../packages/kdatagrid-react/src/internal/rootStyle.ts) traduce estilos React a propiedades del DOM. [reactRenderer](../packages/kdatagrid-react/src/reactRenderer.ts) describe contenido reutilizable y lo vincula al registro de portales del montaje.

El [registro](../packages/kdatagrid-react/src/internal/reactCellRegistry.ts) conserva entradas por montaje. [Los portales](../packages/kdatagrid-react/src/internal/reactCellPortals.tsx) observan la colección y aíslan cada entrada para que cambiar la lista conserve celdas comunes. Al confirmar la presentación, el adaptador permite presentar también las entradas que hagan falta durante una corrección. El core conserva destino, identidad y causa y vuelve a medir. Así se evita aplicar dos veces un paso relativo.

Los símbolos compartidos de `constants.ts` permiten cooperar a entradas ESM y CommonJS evaluadas por separado. Cada grilla conserva sus servicios, la generación lógica de las acciones y su canal privado con el adaptador. El marcador DOM de controles propios tiene una limitación registrada en pendientes.

## Manual

El [README del sitio](../docs/README.md) describe el catálogo, la fuente de firmas, la publicación estática y los recursos para asistentes. Para investigar un ejemplo, empezar por su entrada del catálogo y comparar el código mostrado, los archivos importados y el resultado en la vista dedicada. Para el configurador, seguir la configuración compartida entre controles, operaciones y código copiable.
