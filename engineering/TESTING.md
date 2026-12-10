# Verificación

El 8 de diciembre de 2026 se verificó `0.2.0` (core `ff01a128a6f9`, React `abc9a0b2a79b`, SHA-256 abreviado) en Windows con Chromium 158.0.8127.108. Pasaron las pruebas de interacción y ancho. Ctrl y Meta cubren selección completa, cancelación, edición en el encabezado y el ciclo de orden múltiple. Meta se simuló con Playwright.

El [control del configurador](../docs/scripts/check-theme-builder.mjs) comparó los temas del catálogo con su CSS exportado en claro y oscuro. Se comprobó el cambio de acento heredado, la prioridad del fondo explícito de selección y la recuperación de la paleta al retirar el acento.

**TL;DR** — Elegí el recorrido según el cambio. Los comandos del repositorio comprueban tipos, compilación y manual. Los escenarios de navegador requieren una ejecución adicional. Abajo se distingue la evidencia disponible de las instrucciones para repetirla.

## Base reproducible

Desde la raíz, instalar con `npm ci`. Ejecutar `npm run typecheck` y `npm run build`. Para revisar la salida estática usar `npm run preview`. Los scripts de las baterías históricamente ejecutadas en laboratorios externos no forman parte del checkout. Los recorridos están descritos aquí y en las especificaciones para poder recrearlos sin depender de una ruta local.

Registrar fecha, revisión y cambios sin commit o huella del artefacto, navegador y versión, plataforma, DPR, geometría útil, versiones de paquetes y modo de React. Para interacciones usar eventos reales de navegador cuando importan foco, captura, Tab o layout. Separar lo observado al retornar, al presentar contenido, tras microtareas y después de frames estables. Recoger errores y liberar cada instancia. No usar una captura de pantalla como única medida geométrica.

| Si cambia | Ejecutar |
|---|---|
| Modelo, vista, columnas | [Datos](specs/02-data-and-sorting.md), [columnas](specs/03-columns.md), incluidos fallos del comparador, cero visibles y autosize fraccionario. |
| Selección, snapshots y extensiones | [Selección](specs/07-selection.md) y [extensiones](specs/11-extensions.md). Mezclar ESM y CommonJS en ambos sentidos y repetir tras reasignar el mismo objeto dentro de un batch. |
| Eventos o encabezados | [Entrega](specs/13-events-and-lifecycle.md) y [gestos](specs/09-interactions.md). Probar cancelación, varios punteros, destrucción reentrante y cambios desde un handler. |
| Teclado, clic o foco | [Matriz de foco](checks/focus.md), navegación por extremos y [regresión de interacción](#teclado-selección-y-extensiones). |
| Ventana, medida, desplazamiento o barra | [Matriz de geometría](checks/geometry.md), [continuidad](specs/04-virtualization.md) y [animaciones](checks/animation.md). Probar ambas integraciones. |
| Renderer, estilos o React | [Renderizado](specs/06-rendering.md), [temas](specs/10-styling.md) y [React](specs/14-react.md). Incluir tipos que deben compilar y controles que deben fallar. |
| Producto, empaquetado o sitio | [Matriz del manual](checks/manual.md) y [procedimiento de mantenimiento](../docs/README.md). |
| Coste o fluidez | [Presupuestos de trabajo](specs/15-performance.md), contadores del recorrido y traza comparable. |

### Controles transversales

- Ejecutar en dos instancias con estilos distintos. Destruir una durante un gesto o montaje pendiente. Comprobar que la otra sigue operativa y que las acciones antiguas no se transfieren.
- Contar por identidad altas, renders, liberaciones y avisos. Para medir React usar producción. Probar aparte los montajes adicionales de desarrollo. Distinguir llamada al descriptor, render de un hijo con estado y montaje del portal.
- Instrumentar `getRow` y los resolutores. Comparar sin suscripciones, con observadores vacíos y con consumidores que enumeran. En conjuntos grandes usar datos por índice. Separar montaje, asignación, ordenamiento, selección masiva y navegación.
- Empaquetar desde el checkout, instalar archivos locales en un consumidor limpio, compilar los ejemplos del README y comprobar montaje, interacción y liberación. Para Vanilla verificar también una aplicación sin React. Para cambios de tipos comparar exports y miembros del paquete construido con la referencia.

## Desplazamiento y columnas congeladas

Después de compilar el motor, ejecutá `node docs/scripts/check-scroll.mjs` con Playwright y Chromium. Para usar Chrome instalado definí `CHROME_CHANNEL=chrome`. La [prueba](../docs/scripts/check-scroll.mjs) comprueba el desplazamiento sin registros, la selección desde el extremo derecho, los límites del reordenamiento, el ajuste de anchos y la recuperación del congelado al ensanchar el contenedor. También verifica los colores y el doble clic en el relleno, el conteo de filas de altura fraccionaria, el avance de página y el extremo de la barra vertical.

Para comparar con una versión anterior, repetí los mismos tamaños de ventana y alturas de fila con y sin desbordamiento horizontal. Contrastá la primera fila, el conteo de filas completas, los límites y la posición de la barra. Medí aparte el trabajo del desplazamiento horizontal con dos columnas congeladas y sin ellas.

El 10 de diciembre de 2026 se comparó el cambio sobre `60fe8e4` (ESM del motor `ec146547ae73`, SHA-256 abreviado) con 0.6.1 en Windows, Chrome 158.0.8127.108 y Firefox 162.0. Una prueba adicional recorrió 99 estados por navegador y por modo (`plain` y `rows`), incluidas alturas fraccionarias y filas más altas que el área visible. Coincidieron las medidas verticales y la posición de la barra en las 396 comparaciones. En Chrome se repitieron otros 198 casos con escala de 75 % y 125 % y DPR 1,5, también sin diferencias. Con gestos táctiles simulados se comprobó el desplazamiento con y sin registros.

En Chrome, con 50.000 filas y 40 columnas, se midieron 48 eventos de desplazamiento horizontal por configuración (cero o dos congeladas). No se observaron lecturas adicionales de registros, recálculos de anchos ni desfase entre el encabezado y la celda medidos.

## Ajuste del ancho

El 9 de diciembre de 2026 pasó la regresión de 0.6.0 en Windows con Chromium 158.0.8127.108, viewport de 1200 × 600 y DPR 1 (SHA-256 abreviado del motor `4cbb6a29fc92`). Cubre filas que aparecen al reducirse la altura del encabezado, subconjuntos de columnas, avisos netos y muestreo en una vista de 20.000 filas. Comprueba orden, desplazamiento, doble clic, corte al alcanzar el máximo y ausencia de montajes adicionales para la muestra.

Después de compilar el motor, ejecutá `node docs/scripts/check-autosize.mjs` con Playwright y Chromium. Para usar Chrome instalado, definí `CHROME_CHANNEL=chrome`. La [regresión](../docs/scripts/check-autosize.mjs) mide títulos con la grilla vacía, orden múltiple, casillas, cambios de densidad, tipografía por registro y doble clic. También comprueba los anchos de los renderers y cuenta lecturas de estilo al ajustar una columna de 10.000 filas.

El 8 de diciembre de 2026 pasó en Windows con Chromium 158.0.8127.108, viewport de 1200 × 600 y DPR 1. Con el motor 0.1.1 (SHA-256 del paquete abreviado `735896b277e6`), el ajuste global de esa columna consultó dos veces los estilos de celda y mantuvo siete filas montadas. El contador mide llamadas a `getComputedStyle` sobre la celda y su host de contenido.

## Teclado, selección y extensiones

Desde la raíz, después de compilar, ejecutá `node docs/scripts/check-interactions.mjs` con Playwright y Chromium en el entorno de prueba. Para usar Chrome instalado definí `CHROME_CHANNEL=chrome`. El [script](../docs/scripts/check-interactions.mjs) sirve en memoria la entrada ESM del core y las vistas del manual compilado.

Para los encabezados comprueba el tinte, la prioridad del agarre y sus siete píxeles interactivos después de ocultar y reordenar columnas. Verifica bordes de 0, 1 y 3 px y el arrastre en el extremo derecho. El 9 de diciembre de 2026 pasó en Windows con Chromium 158.0.8127.108 y el motor 0.5.0 (SHA-256 abreviado `a88d3a9102e2`). Una prueba adicional comparó los anchos desplazables de encabezado y cuerpo con DPR 1, 1,25, 1,5 y 2, y zoom CSS de 100 %, 125 % y 150 %. Coincidieron en todos los casos.

Para los indicadores comprueba entrada con Tab y Shift+Tab, navegación cancelada y en el límite, clic sobre la misma celda, toque simulado, pérdida de foco, reordenamiento y visibilidad de la casilla. También recorre los ejemplos de foco de Vanilla y React. El 9 de diciembre de 2026 pasó en Windows con Chromium 158.0.8127.108 y el motor 0.4.0 (SHA-256 abreviado del paquete `dc6777a71d06`).

También verifica el grosor visible de la barra vertical, el arrastre desde el margen transparente y la conservación del desplazamiento horizontal al recorrer la vista hasta ambos extremos. El 8 de diciembre de 2026 pasó en Windows con Chromium 158.0.8127.108 y el motor 0.3.0 (SHA-256 abreviado del paquete `b94334bb54ea`).

El 7 de diciembre de 2026, sobre `ff62c10` con las correcciones locales, pasaron en Windows y Chromium 158.0.8127.108 las comprobaciones de F3, selección con Ctrl o Meta y las extensiones de ficha, favoritos y subtotal en Vanilla y React. Se probó Meta mediante Playwright. Falta [contrastar Command en macOS](BACKLOG.md#otros-límites-y-cuestiones-abiertas).

Se reconstruyó la distribución local `0.1.0` con Node 24.21.0 y npm 11.19.0. La huella SHA-256 abreviada del paquete core corregido es `b7fced1b20c3`. Las entradas ESM, CommonJS y declaraciones de ambos paquetes coincidieron con los archivos compilados. Esta regresión puntual no repite toda la matriz histórica.

## Evidencia al 4 de diciembre de 2026

### Distribución 0.1.0

Con Node 24.21.0 y npm 11.19.0 en Windows se preparó la [distribución](RELEASING.md). Pasaron la comprobación de tipos, la compilación y los controles del manual. Se verificaron 196 páginas, 11.484 enlaces internos, 191 archivos de texto con 1.709 enlaces y 226 símbolos públicos.

- En una copia limpia se ejecutó `npm ci`. En Chromium 153.0.8010.12 se descargaron los archivos desde las dos guías de inicio, tanto en desarrollo como en el sitio compilado. Coincidieron byte a byte con los de la raíz. También se verificaron los enlaces Markdown y una búsqueda en la salida estática.
- En dos consumidores se instalaron los archivos y se repitió la instalación con `npm ci` sin red. El proyecto Vanilla recibió sólo el motor. Con React 18.3.1, npm resolvió una sola copia del motor para la aplicación y el adaptador. Funcionaron las entradas ESM y CommonJS, el tipado estricto y los ejemplos del README en Chromium. Se reprodujeron los problemas de F3 y Meta+clic, corregidos en la [revisión posterior](#teclado-selección-y-extensiones).
- En una copia aislada se ensayó el paso a 0.1.1. Se comprobaron los manifiestos, la dependencia exacta, el lockfile, los enlaces y el reemplazo del par de archivos. La herramienta rechazó una versión anterior y una con sufijo. Ante un error de tipos deliberado se conservaron las huellas de los archivos de distribución y metadatos previos.
- La validación del manual detuvo una reconstrucción cuando Pagefind no pudo escribir el índice. Al repetir con permisos de escritura, `npm run dist` completó el sitio y produjo dos archivos idénticos a los de la primera compilación de 0.1.0 en este entorno.

El ensayo de versión no constituye una entrega adicional. La comprobación de enlaces de GitHub requiere un remoto publicado. Para repetir las pruebas de comportamiento de la grilla, elegir las matrices indicadas arriba.

### Consolidación documental y comentarios

Se compararon los 51 archivos TS y TSX de las dos bibliotecas con sus fuentes previas mediante el impresor de TypeScript sin comentarios. Para la hoja embebida se compararon además las reglas parseadas con PostCSS, sin comentarios ni formato. Se compararon las declaraciones públicas `index.d.ts` compiladas de ambas bibliotecas sin comentarios. Coincidieron. También se comprobó equivalencia de los cuatro archivos de mantenimiento del manual cuyos comentarios se ajustaron.

Pasaron typecheck y build. El control del sitio examinó 196 páginas, 11.481 enlaces internos, 191 recursos de texto con 1.706 enlaces y 226 símbolos públicos, incluidos 86 exports. El build omite el sitemap al no tener URL de publicación configurada.

Comprobar también que Pagefind termina de escribir el índice. Un fallo de permisos puede dejar la búsqueda incompleta aunque npm devuelva éxito. En la salida final se verificó en Chromium el montaje del configurador y que las búsquedas de `setVisible` y `selectionChange` devuelven primero la página de referencia correspondiente.

Se empaquetaron ambas bibliotecas. Los fragmentos del README compilaron con TypeScript estricto y se ejecutaron en Chromium con los paquetes locales, usando React y las herramientas del workspace. Se comprobaron dos filas, clic y desmontaje en ambas variantes, sin errores de página. La prueba de interacción adicional reprodujo los dos desvíos de esa fecha. Este control no repitió toda la matriz previa ni una instalación desde un registro remoto.

### Navegación, foco y barra antes de la limpieza editorial

Árbol sobre `38333f2` con cambios locales, incluido el ajuste de recorrido nulo. Huellas SHA-256 abreviadas del módulo de barra `070924b840bd` y bundles de prueba Vanilla `079430a519d4` y React `3245f9f7eb36`. Windows 10.0.26300, Chromium 153.0.8010.12 sin interfaz, React 18.3.1 de producción, Node 24.21.0 y esbuild 0.27.7.

| Grupo en la misma candidata | Pasaron |
|---|---:|
| Recorrido nulo y precisión, casos I–L | 24 |
| Variantes de precisión con recorrido | 4 |
| Capacidad y propietario, F–H | 34 |
| Destinos y barra, A–E | 152 |
| Presentación diferida, interrupciones y matrices de alturas | 194 |
| Foco, Tab y transferencia durante clic | 147 |
| Ciclo de vida y pulso | 550 |
| **Total sin fallos** | **1.105** |

Además pasaron 28 combinaciones con DPR emulado de 1,25 y 2. Con la pista ocupada, en las 64 alturas fraccionarias de Chromium hubo cero diferencias de borde en ambas integraciones. En el pulso independiente de posición, con 179 px útiles, se observó un solo ajuste 95 → 94 por layout, con primera alineada y continuidad del nodo y la animación. El extremo de la última fila varió entre 174 y 180 px. El muestreo por frames puede omitir el máximo exacto. Para diagnosticar, contrastar con el tiempo de la animación y verificar sus extremos por separado.

### Referencia de rendimiento

Usar la vista dedicada `/sandbox/react-dynamic-content/` con 100.000 productos, cuarto modo (pulso CSS de altura) y Ctrl+End. Ajustar hasta obtener 477 px útiles y seis filas montadas al final. En el sitio actual se obtiene con ventana de 1366 × 705. La medición de referencia usó la demo equivalente con 1366 × 768. Confirmar área y contenido antes de comparar.

Medición sobre el mismo core previo a la limpieza, en el entorno anterior, Ryzen 7 7735HS y ralentización de CPU 4×. Se usó la demo de referencia de `570c2f4` con el motor bajo prueba. Dejar estabilizar 3,2 s, registrar 6 s, repetir cuatro rondas alternando el orden de las variantes y sin otras baterías simultáneas. Separar trabajo del hilo principal por intervalo, tiempo entre callbacks de frame, intervalos largos y rotación de filas.

- Trabajo por intervalo de las cuatro corridas de la candidata en ms — 7,28 / 7,31 / 7,64 / 7,28. Mediana aproximada de 7,30 ms.
- Percentil 95 entre callbacks de 31,8 a 32,0 ms. Un intervalo de 767 superó 50 ms.
- Seis filas al comenzar y terminar, sin altas ni bajas durante las muestras.

Es una referencia para comparar en condiciones equivalentes. La carga del consumidor, el motor, el equipo y el modo de presentación cambian los tiempos. Falta cobertura comparable de otros navegadores y equipos.
