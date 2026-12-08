/**
 * Temas de ejemplo. Cada tema es una hoja de estilos y una clase que va en
 * `className`. Los usan la galería de temas y «Probar la grilla».
 */
export interface ExampleTheme {
  id: string;
  label: string;
  /** Clase que recibe la grilla en `className`. */
  className: string;
  /** Hoja de estilos del tema, en esta carpeta. */
  file: string;
  /** Qué lo distingue, en una oración. */
  summary: string;
}

export const EXAMPLE_THEMES: readonly ExampleTheme[] = [
  { id: 'basico', label: 'Básico', className: 'tema-basico', file: 'tema-basico.css', summary: 'Sólo los colores de ambos esquemas. El punto de partida para un tema propio.' },
  { id: 'material', label: 'Material', className: 'tema-material', file: 'tema-material.css', summary: 'Superficie elevada, encabezados chicos, filas aireadas y foco propio.' },
  { id: 'moderno', label: 'Moderno', className: 'tema-moderno', file: 'tema-moderno.css', summary: 'Esquinas redondeadas, sólo líneas horizontales y un color de acento.' },
  { id: 'compacto', label: 'Compacto', className: 'tema-compacto', file: 'tema-compacto.css', summary: 'Letra chica y relleno mínimo, para ver muchas filas.' },
  { id: 'arena', label: 'Arena', className: 'tema-arena', file: 'tema-arena.css', summary: 'Colores cálidos y tipografía con serifas.' },
  { id: 'contraste', label: 'Alto contraste', className: 'tema-contraste', file: 'tema-contraste.css', summary: 'Texto y líneas bien marcados y señales de foco más gruesas.' },
];
