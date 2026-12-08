# Ingeniería de KDataGrid

**TL;DR** — Empezá por el [contrato del tema](specs/README.md) y consultá los [cambios activos](BACKLOG.md#cambios-activos). Para integrar la biblioteca en una aplicación consultá el [producto](../README.md).

El motor, el adaptador React y el manual están implementados. Los dos paquetes comparten la [versión de trabajo](../package.json) y se distribuyen en [dist/](../dist/). El [catálogo de verificación](TESTING.md) indica qué se comprobó y en qué entorno.

| Necesito | Leer |
|---|---|
| Entender qué debe ocurrir y por qué | [Especificaciones](specs/README.md) y enmiendas activas |
| Encontrar el código responsable | [Arquitectura](ARCHITECTURE.md) |
| Reproducir una comprobación o medir coste | [Verificación](TESTING.md) y la matriz del tema |
| Revisar trabajo activo, diferencias de implementación, decisiones abiertas o ideas diferidas | [Pendientes](BACKLOG.md) |
| Mantener el sitio de producto | [Manual](../docs/README.md) |
| Preparar, versionar y compartir los paquetes | [Publicación](RELEASING.md) |
| Retomar una conversación de diseño | [Instrucciones para agentes](../AGENTS.md) |

## Autoridad

Una decisión explícita aplicable del usuario prevalece sobre una propuesta. El contrato consolidado y los cambios aprobados activos definen lo exigible. Un cambio activo precisa qué regla modifica. Si una decisión posterior entra en conflicto material con el texto, señalar la diferencia y reconciliarla antes de darla por resuelta.

El código, sus declaraciones y las pruebas describen la implementación observada. Las guías públicas documentan el producto disponible. Un ejemplo, una elección local de implementación o un número medido sólo son requisitos si así se acordó.

## Cómo mantenerlo compacto

1. Usar [BACKLOG.md](BACKLOG.md) como único registro del trabajo pendiente. Incluir diferencias frente al contrato, preguntas abiertas y acuerdos por redactar. Conservar el impacto y el criterio de cierre. Desde otros documentos enlazar la entrada.
2. Cuando se pida una especificación incremental, crear el documento en `changes/` (crear la carpeta al necesitarla). Identificar alcance, reglas afectadas, motivo, resultado íntegro del cambio, casos de aceptación y cuestiones que queden fuera. Enlazarlo desde cambios activos con su condición real. Un borrador sigue siendo propuesta.
3. Distinguir acuerdo, emisión, implementación reportada, observación en el árbol y verificación reproducible. Registrar entorno y límites. Una aprobación de diseño no implica autorización de ejecución.
4. Al cerrar, integrar el resultado vigente por tema, ajustar arquitectura, pruebas y manual según corresponda y retirar el pendiente resuelto y el incremental dentro del alcance autorizado. Revisar los enlaces afectados. Evitar acumular revisiones y bitácoras.
5. Usar encabezados descriptivos y enlaces relativos. Una definición se mantiene en un solo lugar. En un tema largo separar la matriz de pruebas. En código explicar decisiones locales difíciles y apuntar al contrato estable. Evitar referencias a líneas, revisiones retiradas o rutas de una máquina.

Para una consulta asistida suele bastar con un tema, sus pendientes y los archivos indicados en arquitectura. Incluir la matriz sólo al diseñar o verificar casos de borde. El índice para asistentes del sitio está dirigido a quienes consumen el producto.

## Códigos de futuras especificaciones

Usar `KDG-{AREA}-{NN}-R{NN} — Technical Title.md`. El área expresa la función, el ordinal identifica el bloque dentro del área y la revisión conserva esa identidad. Para ampliar el mismo bloque incrementar la revisión. Para otro bloque usar el siguiente ordinal de su área y empezar en R01. Elegir el área según alcance. Los números de los archivos de consulta sólo ordenan la lectura.

Últimas emisiones reservadas para evitar reutilización. Actualizar esta tabla al emitir, incluso cuando el cambio pase al contrato consolidado.

| Área | Bloques y última revisión emitida |
|---|---|
| CORE | KDG-CORE-01-R01 |
| REND | KDG-REND-01-R01 |
| STYLE | KDG-STYLE-01-R02 |
| EXT | KDG-EXT-01-R01 |
| API | KDG-API-01-R02 · KDG-API-02-R17 |
| INT | KDG-INT-01-R01 |
| DOC | KDG-DOC-01-R05 |

Otras áreas previstas incluyen DATA, COL, VIRT, SEL, NAV, EDIT, A11Y y PERF. La lista orienta la clasificación y no fija un orden de desarrollo.
