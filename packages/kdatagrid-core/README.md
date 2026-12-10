# KDataGrid para JavaScript y TypeScript

Grilla de datos para el navegador, independiente del framework. Virtualiza filas de altura variable y permite ordenar por varias columnas, seleccionar filas con el teclado y personalizar las celdas.

![La misma grilla de proyectos con el tema Moderno claro y oscuro](https://raw.githubusercontent.com/KirillBorounovUAI/KDataGrid/v0.7.0/engineering/assets/kdatagrid.png)

[Manual y ejemplos](https://github.com/KirillBorounovUAI/KDataGrid/tree/v0.7.0#abrir-la-documentación) · [Ejemplo completo](https://github.com/KirillBorounovUAI/KDataGrid/tree/v0.7.0/docs/src/examples/first-grid/vanilla/src) · [Paquete para React](https://www.npmjs.com/package/kdatagrid-react)

## Instalar

```sh
npm install --save-exact kdatagrid-core@0.7.0
```

Durante la serie `0.x`, revisá los cambios de API antes de actualizar.

## Mostrar una grilla

Dale altura al contenedor, por ejemplo con `<div id="productos" style="height: 320px"></div>`. Ejecutá este código cuando el elemento esté disponible.

```ts
import { createGrid } from 'kdatagrid-core';

const grid = createGrid(document.getElementById('productos')!, {
  dataset: [
    { nombre: 'Teclado', stock: 18 },
    { nombre: 'Monitor', stock: 7 },
  ],
  columns: [
    { header: 'Producto', valueAccessor: p => p.nombre },
    { header: 'Stock', valueAccessor: p => p.stock },
  ],
});

grid.columns.autoSizeAll('displayedCells');
```

Cuando retires la vista, llamá a `grid.destroy()` para liberar la instancia.

Licencia MIT · © 2026 Kirill Borounov
