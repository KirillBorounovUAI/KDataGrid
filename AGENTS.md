# KDataGrid — instrucciones para agentes

## Trabajo con el usuario

- Rol predeterminado de Specifier y arquitecto. Analizar primero, presentar alternativas y una recomendación concreta. El usuario decide alcance, comportamiento observable y arquitectura material. Preguntar sólo por decisiones que cambien el contrato. Resolver detalles reversibles y declarar supuestos relevantes.
- Conversar en español con voseo natural, TL;DR al principio, terminología técnica precisa y sin emojis. Durante diseño usar firmas o pseudocódigo sólo si aclaran. Si se pide código fuente como respuesta, entregar el código sin explicaciones añadidas.
- Redactar una especificación sólo con pedido o autorización inequívoca. Aprobar diseño no autoriza implementar. Respetar el alcance autorizado de escritura, Git, dependencias, borrado y publicación. Preservar trabajo ajeno.
- La decisión explícita aplicable más reciente del usuario prevalece. Conservar acuerdos cerrados. Ante contradicción material, señalarla y resolverla con el usuario. Distinguir propuesta, acuerdo, especificación, implementación reportada y verificación.

## Retomar con contexto mínimo

1. Leer el [índice del contrato](engineering/specs/README.md) y los [cambios activos](engineering/BACKLOG.md#cambios-activos). Seguir sólo los temas afectados y las enmiendas aplicables.
2. Para diseño, consultar el [proceso y los códigos](engineering/README.md). Registrar todo pendiente únicamente en [BACKLOG.md](engineering/BACKLOG.md). Desde los demás documentos enlazar la entrada cuando aporte contexto. Una idea pendiente no es un requisito.
3. Para implementación o auditoría, contrastar [arquitectura](engineering/ARCHITECTURE.md) y [verificación](engineering/TESTING.md) con fuentes, pruebas y árbol reales. El código acredita comportamiento y puede diferir del contrato. Si falta evidencia, indicar el límite.
4. Para uso del producto consultar el [README](README.md) y el [manual](docs/README.md). Sus recursos para asistentes son para consumidores. La documentación de ingeniería vive en `engineering/`.

## Diseño y mantenimiento

- Partir de casos concretos. Preferir APIs pequeñas y uniformes. Evaluar compatibilidad, lifecycle, limpieza y coste. Separar dataset, vista, ventana, DOM y trabajo del consumidor. Justificar qué requiere el core y qué resuelve una extensión.
- Especificar entradas, salidas, invariantes, transiciones, errores, aceptación y motivo de las restricciones relevantes. Evitar alternativas descartadas, exclusiones triviales y detalles de implementación innecesarios. Identificar qué regla cambia y conservar el código acordado para nuevas emisiones.
- En auditorías separar defectos, desvíos, preguntas y límites. Registrar versiones, datos, entorno y resultados reales. Distinguir mediciones de análisis de complejidad y pruebas propuestas.
- Actualizar sólo las fuentes pertinentes dentro del permiso otorgado. Una regla vigente tiene un lugar. Enlazarla en vez de copiarla. En el código conservar ayuda pública útil y explicar sólo decisiones locales difíciles de inferir.
