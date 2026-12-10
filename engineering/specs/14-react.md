# Adaptador React

**TL;DR** — Una instancia del core por montaje. El esquema es fijo. Datos, presentación, callbacks y ref siguen los props confirmados. Las celdas React participan del árbol del consumidor. Ver [referencia](../../docs/src/content/docs/referencia/react.mdx).

## Componente y props públicos

El punto de entrada es `<KDataGrid dataset={…} columns={…} />`. Ambos props son obligatorios. `T` representa el tipo de fila. Las formas siguientes describen el contrato del consumidor y dejan libre la implementación de las declaraciones TypeScript.

| Prop | Forma pública | Momento de aplicación |
|---|---|---|
| `columns` | `readonly AnyColumnDefinition<T>[]` | Al crear la instancia. Admite columnas de datos y de extensión. |
| `defaultColumn`, `multiSelect`, `minRowHeight` | `DefaultColumnOptions`, `boolean`, `number` | Al crear la instancia. Rigen los defaults e invariantes del core. |
| `autoSizeSampleRows` | [Muestra del ajuste de columnas](03-columns.md#autosize-como-operación-puntual) | Al montar y en cada actualización. Se aplica al siguiente ajuste sin modificar los anchos actuales. |
| `wheelRows`, `wheelAcceleration`, `touch` | `number`, `WheelAccelerationOptions`, `TouchOptions` | Al crear la instancia. |
| `dataset` | `Dataset<T>` o `readonly T[]` | Al crear la instancia y al confirmar un cambio de referencia. |
| `className`, `style` | `string`, `React.CSSProperties` | En el montaje y al actualizar la presentación de la raíz. |
| `emptyArea` | [Espacio libre](10-styling.md#espacio-libre) | Al montar y en cada actualización, conservando la instancia. |
| `currentCellIndicator`, `currentRowIndicator` | [Indicadores de posición](10-styling.md#indicadores-de-posición) | Al montar y en cada actualización, conservando la instancia. |
| `rowClassName`, `rowStyle` | Clase o estilo visual, estáticos o resueltos por fila | La regla vigente se evalúa en el próximo binding o refresh. |
| `on<EventName>` | Handler tipado para el evento correspondiente de `GridEventMap<T>` | Desde la inicialización. Se usa el callback vigente cuando se entrega el evento. |
| `apiRef` | `React.Ref<GridApi<T>>` | Al entregar la instancia, al sustituir el ref y al desmontar. |

Un *render confirmado* es aquel cuyos props React aplicó al componente en un commit. Un render tentativo que React descarta carece de efectos observables sobre la instancia, sus callbacks y sus reglas de estilo.

## Esquema fijo y layout en runtime

Cada `columnIndex` identifica una columna dentro de la colección asignada al crear el grid. Las definiciones iniciales determinan su tipo, accessors, renderer o extensión y configuración de partida. El adaptador acepta arrays mutables y de sólo lectura. El consumidor trata las definiciones como configuración inicial.

Al confirmar renders posteriores de la misma instancia, se conserva la colección original. Esto vale aunque el padre construya otro array, cambie su longitud o entregue otras definiciones. El contrato tampoco depende de que el consumidor memorice el array, sus objetos o sus funciones con `useMemo`. Una modificación *in place* del array carece de semántica de actualización.

El ancho, el autosize, el orden y la visibilidad se administran con las operaciones de `api.columns` del [contrato de columnas](03-columns.md). Un render del padre conserva los cambios de layout realizados por el usuario o por la API. Quedan fuera del contrato público la inserción, eliminación y sustitución de definiciones durante la vida de la instancia, incluida `api.columns.setDefinitions()`.

Para cambiar de esquema se crea una instancia nueva. En React el consumidor puede cambiar la `key` de `<KDataGrid>`. El nuevo grid recibe los props de ese montaje, su propia `GridApi` y el estado inicial correspondiente. Una colección inicialmente vacía permanece vacía durante esa instancia. Una colección con todas sus columnas ocultas permite volver a mostrarlas con `setVisible()`, según el mismo contrato.

## Reemplazo de datos

El adaptador compara la referencia de `dataset` con la del último prop aplicado. En el primer montaje asigna el dataset una sola vez. En la misma instancia, otra referencia produce un reemplazo con la semántica de `api.data.setDataset()`, incluso si contiene filas equivalentes. Las filas del dataset asignado se consideran inmutables durante su generación.

El reemplazo abre una generación de dataset, invalida los snapshots anteriores para restauración y reinicia el estado dependiente de filas según [datos](02-data-and-sorting.md). La selección queda vacía, se reinicia la posición vertical y se establece la celda actual inicial cuando hay una celda disponible. Se conservan el esquema, el ancho, el orden y la visibilidad de columnas.

Si un commit entrega otro `dataset` y otro `columns` bajo la misma `key`, se aplican los nuevos datos al esquema inicial. Es responsabilidad del consumidor proporcionar filas compatibles con sus accessors. Al pasar, por ejemplo, de productos a eventos con esquemas diferentes, el cambio de `key` permite instalar el par de datos y columnas de eventos desde el primer binding de la nueva instancia.

## Presentación de GridRoot

`className` y `style` se aplican al `GridRoot` real. Cada actualización refleja las clases y propiedades vigentes del consumidor. Si éste sustituye o retira un valor, el adaptador retira únicamente el aporte anterior de ese prop. Las clases estructurales, los estados del grid y las contribuciones de estilo administradas por el core se preservan.

El cambio de una clase de tema se resuelve por la cascada CSS. Se conserva el estado lógico y la identidad de las celdas que siguen vinculadas. La actualización de la raíz no requiere volver a evaluar reglas de fila o celda. Si cambia la geometría, el grid procesa el resultado mediante el mecanismo previsto en [estilos](10-styling.md).

## Reglas de estilo de fila y refresh

`rowClassName` acepta una cadena o una función de `row: T` que devuelve `string | undefined`. `rowStyle` acepta un `GridVisualStyle` o una función de `row: T` que devuelve `GridVisualStyle | undefined`. Se mantienen las propiedades controladas y la precedencia de [estilos](10-styling.md).

Un commit que agrega, sustituye o retira cualquiera de estos props establece la regla vigente para las evaluaciones posteriores. Las filas que reciben un nuevo binding usan esa regla. Las filas ya vinculadas, incluidas las retenidas, conservan el resultado que tenían. Cambiar de referencia por haber escrito una función inline no dispara por sí solo una pasada de estilos.

Para actualizar también las filas ya vinculadas, el consumidor llama a `api.styles.refresh()` después del commit. Se reevalúan los estilos del conjunto montado con las reglas vigentes al refrescar estilos. Un prop retirado deja de aportar sus clases o propiedades. Se preservan bindings, renderers, extensiones, selección y celda actual. La pasada del grid se limita al conjunto montado, incluidas las filas retenidas. El costo de cada regla depende de la lógica que aporte la aplicación.

Por ejemplo, al cambiar el umbral de stock de 10 a 20, un nuevo binding usa 20. Una fila ya vinculada con stock 15 recibe el resaltado al ejecutar el refresh. Las reglas de columna siguen siendo las de las definiciones iniciales. Si una de esas reglas consulta estado externo, el refresh reevalúa esa misma regla con el valor que lea en ese momento.

## Contenido React y columnas de extensión

`reactRenderer(renderFn, options?)` configura un renderer de lifetime `logicalCell`. La función recibe un `displayValue` opaco y un `RendererContext<T>` con la fila tipada, y devuelve contenido React. Se conservan las capacidades opcionales `getPreferredWidth` y `activate` del contrato de rendering.

Las celdas React participan del árbol y del contexto normales de la aplicación mediante portals. Mientras se mantenga el mismo binding lógico, un render del padre, un cambio de tema, el refresh de estilos o un cambio de ancho u orden conserva la instancia del componente de celda. La salida definitiva del conjunto montado o la invalidación de la generación de vista libera el binding al desmontarse.

Ocultar una columna libera el contenido montado de esa columna. Mostrarla crea el contenido que corresponda a la vista vigente. Lo mismo rige para la destrucción y creación de la instancia de una `ColumnExtension` al ocultarla. Una celda React de otra columna conserva su estado local mientras continúe vinculada.

## Eventos y orden observable

Cada evento público del core admite el prop `on<EventName>` correspondiente. Por ejemplo, `selectionChange` se recibe en `onSelectionChange`, y `contextMenu` en `onContextMenu`. El nombre determina el tipo del payload. El handler recibe el evento del grid con la misma `api`, target, semántica de cancelación y orden de entrega que en `api.on()`. En eventos de input se mantiene la distinción entre cancelar la acción del grid con `preventGridDefault()` y cancelar el comportamiento del navegador con `nativeEvent.preventDefault()`.

Los handlers declarados para el montaje están operativos cuando se entrega `onReady`. Si éste realiza una operación que cambia la selección, el `onSelectionChange` declarado recibe su notificación conforme a las reglas de entrega del core. Para ejecutar esa operación se puede usar directamente `event.api`.

La adición, sustitución o retirada de un callback surte efecto con el commit correspondiente. Si el mismo commit cambia el dataset y declara otro `onDatasetChange`, la notificación del reemplazo llega al handler nuevo. El adaptador conserva la entrega única por suscripción y el comportamiento bajo demanda del [despacho](13-events-and-lifecycle.md). Un evento sin prop asociado ni suscriptores imperativos conserva el coste previsto por el core.

## Entrega de la API y desmontaje

`apiRef` admite un ref de objeto o un callback ref. Ambos reciben la `GridApi<T>` de la instancia. Antes de llamar a `onReady`, el adaptador asigna el ref de objeto o invoca el callback ref con esa API. Si el callback actualiza estado React, el consumidor observará ese estado cuando React confirme el render correspondiente.

Al sustituir el ref A por el ref B en una instancia activa, primero se libera A y después se entrega a B la misma API. Al retirar el prop sólo corresponde liberar el ref anterior. Cambiar de ref no recrea el grid ni vuelve a producir `ready`.

Al desmontar se cumple el lifecycle de destrucción del core. El `onDestroy` vigente recibe la API de la instancia que termina. Al finalizar, el ref queda liberado y se han soltado los bindings, portals, instancias de extensión, listeners, observadores y suscripciones de esa instancia. En la forma de ref de objeto, liberar significa dejar `current` en `null`. En la forma de callback que recibe instancia o `null`, se le comunica `null`.

Las garantías de `ready` y `destroy` se cuentan **por instancia**. Un desmontaje y montaje posterior, incluido el ciclo de comprobación de desarrollo con Strict Mode, puede producir otro par de eventos y otra identidad de API. La instancia anterior debe completar su cleanup.

## TypeScript e imports

El consumidor obtiene `KDataGrid`, `reactRenderer`, los tipos de props, columna, renderer, evento y `GridApi<T>` desde `kdatagrid-react`. Los tipos y helpers compartidos, entre ellos `AnyColumnDefinition<T>` y `createSelectionCheckboxColumn`, son compatibles con los del core. Una toolbar puede conservar `GridApi<Producto> | null` en estado y usar su setter como `apiRef`.

Dado un `Dataset<T>` o un array de filas con tipo conocido, TypeScript debe conservar `T` en los accessors, en el contexto del renderer inline y en los eventos. La incorporación de un renderer a una columna escrita en JSX debe conservar la misma inferencia que la columna simple. El siguiente uso ilustra el contrato de consumo.

```tsx
import { KDataGrid, reactRenderer } from 'kdatagrid-react'

type Producto = { precio: number }

function ListaPrecios({ productos }: { productos: readonly Producto[] }) {
  return (
    <KDataGrid
      dataset={productos}
      columns={[{
        header: 'Precio',
        valueAccessor: producto => producto.precio,
        renderer: reactRenderer((_valor, { row }) => (
          <strong>{row.precio.toFixed(2)}</strong>
        )),
      }]}
    />
  )
}
```

Aquí tanto `producto` como `row` tienen el tipo `Producto`. El uso de un campo inexistente debe ser un error de tipos. `_valor` tiene tipo `unknown` porque el formatter puede producir distintas representaciones. Cuando se define un renderer o una colección fuera de un contexto que aporte el tipo de fila, el consumidor puede anotarlo explícitamente.

## Callbacks de React al entregar el ref

En un commit que entrega la API al callback `apiRef`, los handlers declarativos vigentes para ese commit ya deben poder observar los cambios de estado producidos desde ese callback. Se aplican las reglas de entrega del core. En el montaje se entrega el ref antes de `onReady`. Cuando se sustituye un ref, se libera el anterior y el nuevo recibe la misma instancia.

**Aceptación.** Usar una grilla con dos filas y `multiSelect: true`. Al montar, declarar `onSelectionChange` y seleccionar la fila 0 desde `apiRef`. Fuera de un batch, el handler recibe una vez el cambio de 0 a 1. En una instancia existente con una fila seleccionada, agregar el handler y sustituir el ref en el mismo commit. Si el nuevo ref selecciona la otra fila, el handler recibe una vez el cambio de 1 a 2.

## Estilo vigente de la raíz

Al sustituir el prop `style` del adaptador, el `GridRoot` real debe reflejar todos los aportes vigentes del consumidor. Al retirar una propiedad abreviada de CSS se retiran sus aportes y se preservan las propiedades individuales que el consumidor sigue declarando. Las clases estructurales y los estilos administrados por el core siguen participando en la cascada.

**Aceptación.** Pasar de `{padding: '10px', paddingLeft: '20px'}` a `{paddingLeft: '20px'}`. El valor calculado de `padding-left` en la raíz sigue siendo 20 px. En los otros lados vuelve a regir la cascada sin el aporte de 10 px. Las celdas que mantienen su binding conservan su identidad.

## Trabajo del renderer de React al desplazar una fila

Durante un scroll de una fila, el adaptador actualiza el contenido de los bindings que entran o salen del conjunto montado. Para cada binding React que continúa montado y cuyos datos siguen vigentes, el scroll por sí solo produce cero llamadas a la función que el consumidor pasó a `reactRenderer` y cero cleanups. El componente conserva su estado local y sigue recibiendo las actualizaciones de React debidas a su propio estado o contexto.

**Aceptación.** Con una columna React y suficientes filas para desplazar el viewport, registrar por celda las llamadas al renderer y las liberaciones. Después del montaje, desplazar una fila sin cambiar datos, props ni contexto. Comparar la identidad de los bindings antes y después. En cada binding común ambos contadores permanecen iguales. Los que salen efectivamente del conjunto montado completan su cleanup y los que entran muestran la fila correspondiente.

## Casos de aceptación del comportamiento

Ejecutar estos casos contra los dos paquetes de la misma distribución.

| Situación | Resultado observable |
|---|---|
| El usuario redimensiona y reordena una columna, ordena las filas y selecciona una. La toolbar recibe la API y provoca un render del padre con otro array de columnas y el mismo dataset. | Se mantienen la instancia, el layout elegido, el sorting, la selección y el estado local de una celda React que continúa vinculada. |
| El padre cambia props estructurales, incluso la longitud de `columns`, sin remontar. Luego cambia la `key`. | Hasta el desmontaje rige la configuración inicial. La nueva instancia arranca con la configuración nueva y recibe su propio `ready`. |
| Se monta una colección vacía y luego se pasa un array no vacío bajo la misma `key`. En otra instancia se ocultan y vuelven a mostrar sus columnas. | La primera conserva el esquema vacío. La segunda recupera la presentación de sus columnas al volver a mostrarlas. |
| Un commit reemplaza el dataset, recrea `columns` y cambia `onDatasetChange`. | Ocurre un solo reemplazo bajo el esquema inicial. El snapshot anterior deja de ser restaurable y el handler vigente recibe el evento. |
| Se cambia el tema y se retiran una clase y una propiedad de `style`. | `GridRoot` refleja el nuevo aporte del consumidor, conserva las clases estructurales y mantiene los bindings vigentes. Cambiar el tema por sí solo no ejecuta los resolvers de fila. |
| Cambia el umbral de una regla de fila. Se vincula una fila nueva y después se ejecuta `styles.refresh()`. Se repite retirando la regla. | El nuevo binding usa la regla vigente. Las filas ya vinculadas y las retenidas actualizan o limpian su estilo en el refresh. Sus componentes conservan el estado mientras continúe el binding. |
| En un grid con filas y selección vacía, `onReady` usa `event.api` para seleccionar una fila válida. | El ref ya recibió esa API. `onSelectionChange` observa el cambio una vez para ese prop. |
| Se cambia el ref y se sustituye el callback de un evento. Luego se entrega ese evento. | El ref anterior queda libre, el nuevo recibe la misma instancia y se ejecuta el último callback confirmado. Un render descartado no instala su callback. |
| Se oculta y vuelve a mostrar una columna junto a otra con un contador React. Finalmente se desmonta el grid. | La columna ocultada cumple su cleanup y remontaje. El contador vecino conserva su estado mientras esté vinculado. Al desmontar se libera el ref y los recursos de esa instancia. |

## Casos de aceptación del tipado

Las comprobaciones se hacen en un consumidor TypeScript con chequeo estricto a través del punto de entrada público del paquete.

1. Usar un array tipado de productos como `dataset` y una columna inline. Acceder a `producto.precio` en el accessor debe compilar sin indicar el genérico de `KDataGrid`. Repetir con un `Dataset<Producto>`.
2. Agregar el renderer inline del ejemplo de tipado. El acceso a `row.precio` debe seguir tipado como `number`. Probar también una propiedad inexistente para detectar una degradación silenciosa a `any`. Una operación específica de números sobre `displayValue` requiere conocer o acotar su tipo.
3. Pasar un `readonly AnyColumnDefinition<Producto>[]` que incluya una columna de datos y una de extensión. Debe aceptarse directamente, sin copiar la colección ni convertirla a mutable.
4. Conectar una toolbar mediante `apiRef` y un setter de estado de tipo `GridApi<Producto> | null`. El parámetro de `onSelectionChange` debe inferirse como `SelectionChangeEvent<Producto>` y su `api` conservar el mismo tipo de fila.
5. Consultar el tipo público `GridApi<Producto>` desde el core y desde el adaptador. En ambos, `columns.setVisible` permite cambiar el layout y una llamada a `columns.setDefinitions` debe ser un error de tipos.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
