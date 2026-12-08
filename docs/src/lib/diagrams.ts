// Datos de los diagramas del manual. El componente visual y la versión
// Markdown leen lo mismo, así que la relación que muestra el dibujo también
// queda escrita en texto.

export interface PrecedenceLayer {
  /** Capa: valor incorporado, defaultColumn o la definición de la columna. */
  layer: string;
  /** Valor que aporta la capa a cada columna, o `null` si no lo define. */
  values: { name: string | null; category: string | null };
}

export const COLUMN_PRECEDENCE = {
  caption:
    'Cada propiedad se resuelve por separado: valor incorporado → `defaultColumn` → definición de la columna. Gana la capa más específica que define la propiedad.',
  code: `defaultColumn: { minWidth: 80, wrapMode: 'none' },
columns: [
  { header: 'Nombre', minWidth: 160, valueAccessor: (p) => p.name },
  { header: 'Categoría', valueAccessor: (p) => p.category },
]`,
  properties: [
    {
      property: 'minWidth',
      layers: [
        { layer: 'Valor incorporado', values: { name: '40', category: '40' } },
        { layer: 'defaultColumn', values: { name: '80', category: '80' } },
        { layer: 'Definición de la columna', values: { name: '160', category: null } },
      ] as PrecedenceLayer[],
      result: { name: '160', category: '80' },
    },
    {
      property: 'wrapMode',
      layers: [
        { layer: 'Valor incorporado', values: { name: "'word'", category: "'word'" } },
        { layer: 'defaultColumn', values: { name: "'none'", category: "'none'" } },
        { layer: 'Definición de la columna', values: { name: null, category: null } },
      ] as PrecedenceLayer[],
      result: { name: "'none'", category: "'none'" },
    },
  ],
  columns: ['Propiedad', 'Valor incorporado', '`defaultColumn`', 'Nombre', 'Categoría'],
  rows: [
    ['`minWidth`', '40', '80', '**160**: lo define su columna', '**80**: lo toma de `defaultColumn`'],
    ['`wrapMode`', "`'word'`", "`'none'`", "**`'none'`**: lo toma de `defaultColumn`", "**`'none'`**: lo toma de `defaultColumn`"],
  ],
  conclusion:
    'Nombre tiene un ancho mínimo de 160 px porque su definición fija `minWidth`, que gana sobre `defaultColumn`. Categoría no lo define y toma los 80 px de `defaultColumn`, que a su vez gana sobre los 40 incorporados. Ninguna de las dos define `wrapMode`, así que ambas heredan `\'none\'` de `defaultColumn`: definir `minWidth` en Nombre no cambia cómo se resuelven sus otras propiedades.',
};
