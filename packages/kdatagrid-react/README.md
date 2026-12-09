# KDataGrid para React

Grilla de datos con filas virtualizadas de altura variable, orden múltiple y navegación por teclado. Podés mostrar componentes React en las celdas y acceder a la API de la grilla mediante `apiRef`.

![La misma grilla de proyectos con el tema Moderno claro y oscuro](https://raw.githubusercontent.com/KirillBorounovUAI/KDataGrid/v0.6.1/engineering/assets/kdatagrid.png)

[Manual y ejemplos](https://github.com/KirillBorounovUAI/KDataGrid/tree/v0.6.1#abrir-la-documentación) · [Ejemplo completo](https://github.com/KirillBorounovUAI/KDataGrid/tree/v0.6.1/docs/src/examples/first-grid/react/src) · [Motor para JavaScript y TypeScript](https://www.npmjs.com/package/kdatagrid-core)

## Instalar

En una aplicación con React y React DOM 18 o posteriores, ejecutá

```sh
npm install --save-exact kdatagrid-react@0.6.1
```

npm instala la versión correspondiente de `kdatagrid-core`. Durante la serie `0.x`, revisá los cambios de API antes de actualizar.

## Mostrar una grilla

```tsx
import { KDataGrid, type ColumnDefinition } from 'kdatagrid-react';

const productos = [
  { nombre: 'Teclado', stock: 18 },
  { nombre: 'Monitor', stock: 7 },
];

const columnas: ColumnDefinition<(typeof productos)[number]>[] = [
  { header: 'Producto', valueAccessor: p => p.nombre },
  { header: 'Stock', valueAccessor: p => p.stock },
];

export function Inventario() {
  return (
    <div style={{ height: 320 }}>
      <KDataGrid dataset={productos} columns={columnas} />
    </div>
  );
}
```

El contenedor necesita una altura disponible. React libera la grilla al desmontar el componente.

Licencia MIT · © 2026 Kirill Borounov
