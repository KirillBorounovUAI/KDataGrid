import { blank, modes, variables, type Project } from './model';

// Sólo se interpretan las hojas del catálogo. Los proyectos externos pasan por readProject.
export function preset(id: string, css: string): Project {
  const p = blank(id);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  const rules = [...sheet.cssRules] as CSSStyleRule[];
  const part = (suffix: string) =>
    rules.find((r) =>
      r.selectorText
        .split(', ')
        .some((s) => s === '.tema-' + id + suffix || s === '.kdg-root.tema-' + id + suffix),
    )?.style;
  const root = part('')!;
  const header = part(' .kdg-header-cell'),
    cell = part(' .kdg-cell'),
    current = part(' .kdg-cell-current');
  const handle = part(' .kdg-resize-handle'),
    glyph = part(' .kdg-sort-glyph');
  const variable = (k: string) => root.getPropertyValue(k).trim();
  for (const m of modes) {
    const v = p[m];
    const aliases = new Map<string, string>();
    function read(key: string, expr: string): string {
      // El editor parte de los colores del tema cuando la aplicación no aporta una marca.
      const inherited = expr.match(/^var\(--(?:kdg-accent-color|tema-seleccion),\s*(.*)\)$/);
      if (inherited) return read(key, inherited[1]);
      const ref = expr.match(/^var\((--[\w-]+)\)$/)?.[1];
      if (ref) {
        if (aliases.has(ref)) return '@' + aliases.get(ref);
        const result = read(key, variable(ref));
        if (['bg', 'text', 'accent', 'border', 'headerText'].includes(key)) aliases.set(ref, key);
        return result;
      }
      if (expr.startsWith('color-mix(') && expr.includes('16%')) return '@tint';
      const pair = expr.match(/light-dark\(\s*(#[\da-f]{6}),\s*(#[\da-f]{6})\s*\)/i);
      if (!pair) throw Error('Color sin interpretar en ' + id + ' · ' + key + ' · ' + expr);
      return pair[m === 'light' ? 1 : 2];
    }
    for (const [key, name] of Object.entries(variables)) v[key] = read(key, variable('--kdg-' + name));
    const number = (k: string, s?: string) => {
      if (s) v[k] = String(Math.abs(parseFloat(s)));
    };
    number('radius', root.borderRadius);
    number('size', root.fontSize);
    number('spacing', root.letterSpacing);
    if (root.fontFamily) v.font = root.fontFamily;
    if (root.fontVariantNumeric === 'tabular-nums') v.tabular = 'sí';
    if (root.boxShadow) v.shadow = 'Material';
    number('headerSize', header?.fontSize);
    number('headerWeight', header?.fontWeight);
    if (header?.letterSpacing) v.headerSpacing = String(parseFloat(header.letterSpacing) - Number(v.spacing));
    if (header?.color) v.headerText = read('headerText', header.color);
    number('hy', header?.paddingTop);
    number('hx', header?.paddingLeft);
    number('y', cell?.paddingTop);
    number('x', cell?.paddingLeft);
    if (cell?.lineHeight) number(cell.lineHeight.endsWith('px') ? 'linePx' : 'line', cell.lineHeight);
    number('hLine', header?.borderRightWidth);
    number('cols', cell?.borderRightWidth);
    number('rail', part(' .kdg-vscrollbar-track')?.borderLeftWidth);
    number('hBottom', part(' .kdg-header-spacer')?.borderBottomWidth);
    if (glyph?.color) v.sort = read('sort', glyph.color);
    if (glyph?.opacity) v.sortOpacity = String(+glyph.opacity * 100);
    if (handle) {
      v.mark = 'sí';
      v.grip = read('grip', handle.cssText.match(/var\(--[\w-]+\)/)![0]);
    }
    number('corner', current?.borderRadius);
    number('inset', current?.outlineOffset);
    number('stroke', current?.outlineWidth);
    number('bar', part(' .kdg-row-current::after')?.width);
    if (part(' .kdg-selection-checkbox')) v.native = 'no';
    const focus = part(':focus');
    if (part(':focus-visible')) {
      v.focus = 'Halo';
      number('focusWidth', part(':focus-visible')!.boxShadow.match(/(\d+)px color-mix/)?.[1] ?? '3');
    } else number('focusWidth', focus?.outlineWidth);
  }
  return p;
}
