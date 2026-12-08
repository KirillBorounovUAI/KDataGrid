/** Registros con un código propio, para la receta de selección por código. */
export interface Item {
  code: string;
  name: string;
}

const item = (code: string, name = `Producto ${code}`): Item => ({ code, name });

/** El código de un registro, o `undefined` si no lo tiene. */
export const codeOf = (row: Item): string | undefined => row.code || undefined;

/** Datos de partida. */
export const ORIGIN: Item[] = [item('A'), item('B'), item('C')];

/** Selección de partida: A y C (índices de origen 0 y 2). */
export const START = [0, 2];

/** Reemplazos para probar: reordenado, con menos registros, sin coincidencias y con un código repetido y otro vacío. */
export const TARGETS: { label: string; rows: Item[] }[] = [
  { label: '[C, A, D]', rows: [item('C'), item('A'), item('D')] },
  { label: '[D, A]', rows: [item('D'), item('A')] },
  { label: '[D, E] sin coincidencias', rows: [item('D'), item('E')] },
  { label: '[A, A′, C, sin código]', rows: [item('A'), item('A', 'Producto A′ (mismo código)'), item('C'), item('', 'Registro sin código')] },
];
