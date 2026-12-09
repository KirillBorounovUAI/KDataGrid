# Coste y límites de trabajo

**TL;DR** — Una operación local paga por la ventana, las columnas y los cambios efectivos. Recorrer el dataset requiere una operación que realmente dependa de sus valores. Las cotas describen trabajo. Para tiempos medidos y condiciones ver [verificación](../TESTING.md).

## Magnitudes

Sea N la cantidad de filas, M las montadas, C las columnas visibles configuradas, K las claves de ordenamiento y R los intervalos de la representación de selección. Distinguir trabajo interno, accesos a datos, DOM, callbacks del consumidor y layout del navegador. El coste de una función del consumidor depende de su implementación.

| Operación | Presupuesto y excepción |
|---|---|
| Vista natural | Traducir índices directamente. Evitar materializar N filas al montar. |
| Vista ordenada | Se admite construir índices proporcionales a N, ordenar por comparación con hasta K criterios por par y mantener inversa para consultas frecuentes. |
| Presentación | DOM proporcional a M × C más encabezados, barra y auxiliares acotados. El mínimo de fila limita la ventana. |
| Paso o salto | Trabajo local de presentación, mediciones y búsqueda del límite. Independiente de la distancia recorrida. Nunca visitar todas las filas intermedias para saltar. |
| Cambio geométrico | Reutilizar montajes, agrupar lecturas y escrituras, evitar invalidar toda la vista. Un sondeo local puede medir disposiciones distintas. |
| Selección global | Seleccionar todo en O(1) para el modelo de la vista completa. Representar todo y excepciones de forma compacta. Evitar enumerar N para seleccionar todo, vaciar, contar, consultar agregado, capturar o notificar. |
| Captura y comparación | Pagar por estructura compartida o comprimida según estrategia. Conservar independencia sin copiar una lista plana por aviso. Comparar extremos netos sólo si hace falta. |
| Rango | Un intervalo natural puede ser compacto. Un tramo ordenado puede dispersarse por todo el origen. El coste puede crecer con su longitud y fragmentación R. |
| Enumeración | El consumidor que pide todos los índices paga al menos por la salida. |
| Estilos y selección visual | Actualizar lo montado afectado y agregados. Hover por CSS. Mover la actual normal sólo modifica indicadores afectados y el trabajo de revelado necesario. |
| Autosize | Los modos visibles miden la ventana y la muestra opcional, sin duplicados. Los globales pueden recorrer N por columna. Detener la medición al alcanzar el límite de ancho. Evitar montar filas adicionales para medir. |
| Eventos | Sin observadores evitar materializar payloads, filas, capturas y diffs costosos sólo para despacho. Mantener lo necesario para suscripciones admitidas durante batch. |
| React | Observar altas y bajas de celdas. Preservar instancias comunes y evitar renders causados por cambios ajenos a su contenido. |

Las [pruebas de continuidad](04-virtualization.md) fijan las ventanas y el coste admisible de los saltos.

## Qué medir

Instrumentar por separado consultas al dataset, invocaciones del renderer, montajes efectivos, liberaciones, elementos retenidos, lecturas de layout, avisos y trabajo de la aplicación. Contar también trabajo transitorio dentro de una operación y después de presentar portales. Comparar ventana con solapamiento, disjunta y límite final. Para el arrastre medir por muestra aceptada y por gesto. Ver [continuidad](04-virtualization.md), [geometría](05-scrolling-and-geometry.md) y [React](14-react.md).

Usar datasets por índice de tamaños muy distintos con el mismo contenido visible. Contrastar con y sin oyentes, orden activo, selección dispersa y callbacks caros por separado. La memoria de índices, cachés, capturas conservadas y aplicación debe informarse aparte de la cantidad de nodos. No deducir fluidez universal de una traza ni imponer una estructura de datos si otra satisface los mismos límites.

---

[Índice del contrato](README.md) · [Pendientes](../BACKLOG.md) · [Verificación](../TESTING.md)
