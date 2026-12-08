import { EXAMPLE_THEMES } from '../../examples/themes';

export const modes = ['light', 'dark'] as const;
export type Mode = (typeof modes)[number];
export const groups = [
  'Paleta principal',
  'Superficie',
  'Tipografía',
  'Encabezados',
  'Filas y celdas',
  'Selección y foco',
  'Separadores',
  'Barra vertical',
];
export const variables: Record<string, string> = {
  bg: 'bg-color',
  text: 'fg-color',
  accent: 'current-accent-color',
  border: 'border-color',
  soft: 'border-color-soft',
  header: 'header-bg-color',
  alternate: 'row-alternate-bg',
  hover: 'row-hover-bg',
  selected: 'row-selected-bg',
  track: 'scrollbar-track-color',
  thumb: 'scrollbar-thumb-color',
  thumbHover: 'scrollbar-thumb-hover-color',
};
export interface Field {
  group: number;
  label: string;
  css: string;
  initial: string;
  dark?: string;
  kind: 'color' | 'number' | 'select' | 'font' | 'toggle';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: string[];
}
const color = (group: number, label: string, initial: string, dark?: string, css = ''): Field => ({
  group,
  label,
  initial,
  dark,
  css,
  kind: 'color',
});
const num = (
  group: number,
  label: string,
  css: string,
  initial: number,
  max: number,
  min = 0,
  step = 1,
  unit = 'px',
): Field => ({ group, label, css, initial: String(initial), min, max, step, unit, kind: 'number' });
const choice = (group: number, label: string, css: string, options: string[]): Field => ({
  group,
  label,
  css,
  initial: options[0],
  options,
  kind: 'select',
});
const toggle = (group: number, label: string, css: string, initial = 'no'): Field => ({
  group,
  label,
  css,
  initial,
  kind: 'toggle',
});
export const systemFont = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const font = (group: number, initial: string): Field => ({
  group,
  label: 'Familia',
  css: 'font-family',
  initial,
  kind: 'font',
});
const borders = ['solid', 'dashed', 'dotted', 'none'];
// Valores de partida del paquete. Las hojas de ejemplo se leen por separado.
export const fields: Record<string, Field> = {
  bg: color(0, 'Fondo', '#ffffff', '#16181c'),
  text: color(0, 'Texto', '#1a1a1a', '#e6e8eb'),
  accent: color(0, 'Acento', '#2563eb', '#60a5fa'),
  border: color(0, 'Bordes', '#d0d5dd', '#3a3f46'),
  edge: num(1, 'Borde exterior', 'border-width', 1, 8),
  edgeStyle: choice(1, 'Trazo exterior', 'border-style', borders),
  radius: num(1, 'Esquinas', 'border-radius', 0, 32),
  shadow: choice(1, 'Sombra', 'box-shadow', ['Ninguna', 'Suave', 'Material', 'Profunda', 'Personalizada']),
  shadowX: num(1, 'Desplazamiento lateral', 'box-shadow', 0, 40, -40),
  shadowY: num(1, 'Desplazamiento vertical', 'box-shadow', 4, 40, -40),
  blur: num(1, 'Difusión', 'box-shadow', 12, 64),
  spread: num(1, 'Expansión', 'box-shadow', 0, 24, -12),
  shade: color(1, 'Color de sombra', '#000000', undefined, 'box-shadow'),
  opacity: num(1, 'Opacidad de sombra', 'box-shadow', 18, 100, 0, 1, '%'),
  font: font(2, systemFont),
  size: num(2, 'Tamaño', 'font-size', 13, 36, 9),
  weight: num(2, 'Peso', 'font-weight', 400, 900, 100, 100, ''),
  spacing: num(2, 'Espaciado de letras', 'letter-spacing', 0, 4, -1, 0.05),
  tabular: toggle(2, 'Números de ancho uniforme', 'font-variant-numeric'),
  header: color(3, 'Fondo del encabezado', '#f2f4f7', '#1f2227'),
  headerText: color(3, 'Texto del encabezado', '@text', undefined, 'color'),
  headerFont: font(3, 'inherit'),
  headerSize: num(3, 'Tamaño del encabezado', 'font-size', 0, 36),
  headerWeight: num(3, 'Peso del encabezado', 'font-weight', 600, 900, 100, 100, ''),
  headerSpacing: num(3, 'Espaciado adicional', 'letter-spacing', 0, 4, -1, 0.05),
  align: choice(3, 'Alineación', 'text-align', ['left', 'center', 'right']),
  hy: num(3, 'Relleno vertical', 'padding-block', 8, 32),
  hx: num(3, 'Relleno horizontal', 'padding-inline', 10, 36),
  hLine: num(3, 'Divisiones verticales', 'border-right-width', 1, 6),
  hBottom: num(3, 'Borde inferior', 'border-bottom-width', 1, 8),
  hStyle: choice(3, 'Trazo', 'border-style', borders),
  sort: color(3, 'Indicador de orden', '@headerText', undefined, 'color'),
  sortOpacity: num(3, 'Opacidad del indicador', 'opacity', 80, 100, 0, 1, '%'),
  alternate: color(4, 'Fila alternada', '#f8fafc', '#1b1e23'),
  hover: color(4, 'Bajo el puntero', '#eef2f6', '#22262c'),
  soft: color(4, 'Divisiones', '#eaecf0', '#2c3036'),
  y: num(4, 'Relleno vertical', 'padding-block', 6, 32),
  x: num(4, 'Relleno horizontal', 'padding-inline', 10, 36),
  line: num(4, 'Interlineado', 'line-height', 1.4, 4, 1, 0.05, '×'),
  linePx: num(4, 'Altura de línea fija', 'line-height', 0, 64),
  rows: num(4, 'Líneas horizontales', 'border-bottom-width', 1, 6),
  cols: num(4, 'Líneas verticales', 'border-right-width', 1, 6),
  lines: choice(4, 'Trazo', 'border-style', borders),
  selected: color(5, 'Fondo seleccionado', '#dbeafe', '#1e3a5f'),
  selectedText: color(5, 'Texto seleccionado', '@text', undefined, 'color'),
  current: color(5, 'Celda actual', '@accent', undefined, 'outline-color'),
  stroke: num(5, 'Contorno de celda', 'outline-width', 2, 8),
  inset: num(5, 'Margen interior del contorno', 'outline-offset', 2, 10),
  corner: num(5, 'Esquinas de celda', 'border-radius', 0, 24),
  bar: num(5, 'Barra de fila actual', 'width', 3, 10),
  focus: choice(5, 'Foco de teclado', 'outline', ['Contorno', 'Halo']),
  focusWidth: num(5, 'Grosor del foco', 'outline-width / box-shadow', 2, 8, 1),
  halo: num(5, 'Intensidad del halo', 'box-shadow', 35, 100, 5, 1, '%'),
  native: toggle(5, 'Color nativo de casillas', 'accent-color', 'sí'),
  check: color(5, 'Casillas marcadas', '@accent', undefined, 'accent-color'),
  mark: toggle(6, 'Marca en reposo', 'background'),
  grip: color(6, 'Color de la marca', '@border', undefined, 'background'),
  gripWidth: num(6, 'Grosor de la marca', 'background-size', 1, 5, 1),
  gripHeight: num(6, 'Altura de la marca', 'background-size', 40, 100, 5, 1, '%'),
  highlight: toggle(6, 'Resaltar al arrastrar', '--kdg-current-accent-color', 'sí'),
  drag: color(6, 'Resaltado', '@accent', undefined, '--kdg-current-accent-color'),
  track: color(7, 'Pista', '#f2f4f7', '#1f2227'),
  thumb: color(7, 'Deslizador', '#98a2b3', '#4b5158'),
  thumbHover: color(7, 'Deslizador bajo el puntero', '#667085', '#6b7280'),
  rail: num(7, 'Borde de la pista', 'border-left-width', 1, 6),
};
export type Values = Record<string, string>;
export const colors = Object.keys(fields).filter((k) => fields[k].kind === 'color');
export const links = ['bg', 'text', 'accent', 'border'];
export const mixes: Record<string, number> = {
  '@tint': 0.16,
  '@wash': 0.08,
  '@stripe': 0.035,
  '@line': 0.16,
  '@muted': 0.45,
};
export const sources = (key: string) =>
  links.includes(key) ? [] : [...links, ...(['sort', 'grip'].includes(key) ? ['headerText'] : [])];
export interface Project {
  version: 1;
  name: string;
  base: string;
  light: Values;
  dark: Values;
  linked: string[];
  scheme: 'inherit' | 'light dark' | Mode;
  minimal: boolean;
}
export function blank(base = 'none'): Project {
  const values = (mode: Mode) =>
    Object.fromEntries(
      Object.entries(fields).map(([k, f]) => [k, mode === 'dark' ? (f.dark ?? f.initial) : f.initial]),
    );
  return {
    version: 1,
    name: 'Mi tema',
    base,
    light: values('light'),
    dark: values('dark'),
    linked: [],
    scheme: 'inherit',
    minimal: false,
  };
}
export const slug = (name: string) =>
  'tema-' +
  (name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'personal');
export const validFont = (s: string) => /^[\p{L}\p{N} '"_,.-]{1,180}$/u.test(s) && CSS.supports('font-family', s);
export function readProject(raw: string): Project {
  const p = JSON.parse(raw);
  const fail = (): never => {
    throw Error('El archivo no es un proyecto de temas válido o usa otra versión.');
  };
  if (
    p?.version !== 1 ||
    typeof p.name !== 'string' ||
    p.name.length > 64 ||
    !(p.base === 'none' || EXAMPLE_THEMES.some((t) => t.id === p.base)) ||
    !['inherit', 'light dark', 'light', 'dark'].includes(p.scheme) ||
    typeof p.minimal !== 'boolean' ||
    !Array.isArray(p.linked) ||
    !p.linked.every((k: string) => colors.includes(k))
  )
    return fail();
  const result = blank(p.base);
  for (const m of modes)
    for (const [k, f] of Object.entries(fields)) {
      const v = p[m]?.[k];
      if (typeof v !== 'string') return fail();
      switch (f.kind) {
        case 'color':
          if (
            !/^#[\da-f]{6}$/i.test(v) &&
            !(v.startsWith('@') && sources(k).includes(v.slice(1))) &&
            !(Object.keys(mixes).includes(v) && !links.includes(k))
          )
            return fail();
          break;
        case 'number':
          if (!/^-?\d+(\.\d+)?$/.test(v) || +v < f.min! || +v > f.max!) return fail();
          break;
        case 'font':
          if (!validFont(v)) return fail();
          break;
        case 'toggle':
          if (!['sí', 'no'].includes(v)) return fail();
          break;
        case 'select':
          if (!f.options!.includes(v)) return fail();
          break;
      }
      if (m === 'dark' && (f.kind !== 'color' || p.linked.includes(k)) && v !== p.light[k]) return fail();
      result[m][k] = v;
    }
  return { ...result, name: p.name, linked: p.linked, scheme: p.scheme, minimal: p.minimal };
}
export const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const hex = (c: number[]) => '#' + c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => hex(rgb(a).map((n, i) => n * t + rgb(b)[i] * (1 - t)));
export function resolve(v: Values, k: string): string {
  const s = v[k];
  if (s in mixes) return mix(v[s === '@line' || s === '@muted' ? 'text' : 'accent'], v.bg, mixes[s]);
  return s.startsWith('@') ? resolve(v, s.slice(1)) : s;
}
export function contrast(a: string, b: string) {
  const lum = (s: string) =>
    rgb(s).reduce((sum, n, i) => {
      const x = n / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    }, 0);
  const x = lum(a) + 0.05,
    y = lum(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}
export function correction(fg: string, bg: string) {
  const end = contrast('#ffffff', bg) > contrast('#000000', bg) ? '#ffffff' : '#000000';
  for (let i = 1; i <= 100; i++) {
    const c = mix(end, fg, i / 100);
    if (contrast(c, bg) >= 4.5) return c;
  }
  return end;
}
