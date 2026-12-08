# Contrato vigente

**TL;DR** — Para una tarea puntual elegí el tema y seguí sólo sus dependencias. El [registro de pendientes](../BACKLOG.md) indica enmiendas activas y diferencias de implementación. La [guía de ingeniería](../README.md) define autoridad y mantenimiento.

| Tema | Consultar para |
|---|---|
| [Modelo del core](01-core.md) | Índices, generaciones, fronteras y estado vacío. Incluye el vocabulario común. |
| [Datos, identidad y ordenamiento](02-data-and-sorting.md) | Asignación, modelos, comparadores, empates y errores. |
| [Columnas, visibilidad y tamaño](03-columns.md) | Esquema fijo, defaults, orden, ocultación, fill y autosize. |
| [Virtualización y continuidad del contenido](04-virtualization.md) | Ventana, retención, reciclado, medición y conservación de celdas. |
| [Desplazamiento y geometría](05-scrolling-and-geometry.md) | Visibilidad, límite final, destino pendiente, barra y precisión. |
| [Renderizado de celdas](06-rendering.md) | Hosts, lifetimes, limpieza, contenido integrado y activación. |
| [Selección por fila](07-selection.md) | Ancla, rangos, selección masiva, estados y capturas. |
| [Navegación, teclado y foco](08-navigation-and-focus.md) | Celda actual, teclado, Tab, controles internos y transferencia de foco. |
| [Puntero, rueda, tacto y encabezados](09-interactions.md) | Rueda, tacto, clic y propiedad de gestos del encabezado. |
| [Estilos y temas](10-styling.md) | Clases, variables, precedencia, contraste y actualización. |
| [Extensiones de columna](11-extensions.md) | Servicios, vinculación, columna de selección y vistas propias. |
| [API pública](12-public-api.md) | Entrada, grupos de métodos, tipos y consumidores externos. |
| [Eventos, agrupación y ciclo de vida](13-events-and-lifecycle.md) | Cancelación, batching, causas, reentrada y destrucción. |
| [Adaptador React](14-react.md) | Props, ref, callbacks, portales, identidad e inferencia. |
| [Coste y límites de trabajo](15-performance.md) | Costes del modelo, del montaje y del consumidor. |
| [Manual, ejemplos y configurador](16-documentation.md) | Producto, ejemplos, configurador, referencia y recursos para asistentes. |

## Recorridos frecuentes

- **Se corta una fila al enfocar.** Empezar por foco, seguir por geometría y comprobar la [matriz de clic](../checks/focus.md).
- **Una celda pierde estado.** Leer continuidad, identificar quién posee el contenido y revisar el ciclo del renderer, extensión o portal.
- **Un cambio genera dos avisos.** Revisar la unidad de modificación, la cola y si hay un gesto o ajuste de presentación independiente.
- **Una animación cambia la altura.** Separar el ajuste al límite de la navegación explícita y ejecutar la [prueba de continuidad](../checks/animation.md).
- **Una opción parece ignorada.** Distinguir configuración de montaje, estado vivo, permiso de interacción y capa visual.

Los casos de aceptación concretan la regla. Las cifras de un montaje de prueba describen ese escenario. Consultá [arquitectura](../ARCHITECTURE.md) para localizar mecanismos sustituibles y [pendientes](../BACKLOG.md) para ver dónde el contrato deja una decisión abierta.
