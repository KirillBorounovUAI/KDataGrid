import { blank, mixes, resolve, slug, variables, type Project } from './model';

const defaults = blank();
const pair = (a: string, b: string) => (a === b ? a : 'light-dark(' + a + ', ' + b + ')');
const tint = (color: string, percent: string) => 'color-mix(in srgb, ' + color + ' ' + percent + '%, transparent)';
export function paint(p: Project, k: string) {
  // Si los dos esquemas comparten una relación, también se puede editar en el CSS.
  const source = p.light[k];
  const ref = (key: string) => {
    const fallback = pair(resolve(p.light, key), resolve(p.dark, key));
    const value = key === 'accent' ? 'var(--kdg-accent-color, ' + fallback + ')' : fallback;
    return 'var(--kdg-' + variables[key] + (p.minimal ? ', ' + value : '') + ')';
  };
  if (k !== 'drag' && k !== 'grip' && source === p.dark[k] && source.startsWith('@')) {
    if (source in mixes) {
      const foreground = source === '@line' || source === '@muted' ? 'text' : 'accent';
      return (
        'color-mix(in srgb, ' +
        ref(foreground) +
        ' ' +
        Number((100 * mixes[source]).toFixed(2)) +
        '%, ' +
        ref('bg') +
        ')'
      );
    }
    const key = source.slice(1);
    if (variables[key]) return ref(key);
  }
  const value = pair(resolve(p.light, k), resolve(p.dark, k));
  return k === 'accent' ? 'var(--kdg-accent-color, ' + value + ')' : value;
}
export function shadow(p: Project) {
  const v = p.light;
  switch (v.shadow) {
    case 'Suave':
      return '0 2px 8px rgb(0 0 0 / 12%)';
    case 'Material':
      return '0 1px 2px rgb(0 0 0 / 30%), 0 1px 3px 1px rgb(0 0 0 / 15%)';
    case 'Profunda':
      return '0 8px 28px rgb(0 0 0 / 24%)';
    case 'Personalizada':
      return (
        [v.shadowX, v.shadowY, v.blur, v.spread].map((x) => x + 'px').join(' ') +
        ' ' +
        tint(paint(p, 'shade'), v.opacity)
      );
    default:
      return 'none';
  }
}
function focusShadow(p: Project) {
  return (
    '0 0 0 ' +
    p.light.focusWidth +
    'px ' +
    tint(paint(p, 'accent'), p.light.halo) +
    (shadow(p) === 'none' ? '' : ', ' + shadow(p))
  );
}
export function generate(p: Project, base: Project, name = slug(p.name)) {
  const root = '.kdg-root.' + name,
    v = p.light;
  const changed = (k: string) => v[k] !== defaults.light[k] || p.dark[k] !== defaults.dark[k];
  const blocks: string[] = ['/* ' + name + ' · Aplicá la clase a la grilla mediante className. */'];
  const rule = (parts: string[], props: Record<string, string | false>, label = '') => {
    const lines = Object.entries(props)
      .filter(([, value]) => value)
      .map(([k, value]) => '  ' + k + ': ' + value + ';');
    if (lines.length)
      blocks.push(
        (label ? '/* ' + label + ' */\n' : '') +
          parts.map((s) => root + s).join(',\n') +
          ' {\n' +
          lines.join('\n') +
          '\n}',
      );
  };
  const palette: Record<string, string> = {};
  const fromBase = (key: string) => p.light[key] === base.light[key] && p.dark[key] === base.dark[key];
  for (const [k, variable] of Object.entries(variables)) {
    const value = paint(p, k);
    if (p.minimal && value === paint(defaults, k) && (k !== 'selected' || fromBase(k))) continue;
    if (k === 'selected' && fromBase(k) && v.selected !== '@tint') {
      const bg = 'var(--kdg-bg-color, ' + paint(p, 'bg') + ')';
      palette['--tema-seleccion'] = 'color-mix(in srgb, var(--kdg-accent-color) 16%, ' + bg + ')';
      palette['--kdg-row-selected-bg'] = 'var(--tema-seleccion, ' + value + ')';
    } else {
      palette['--kdg-' + variable] = value;
    }
  }
  const size = (k: string) => changed(k) && v[k] + 'px';
  rule(
    [''],
    {
      'color-scheme': p.scheme !== 'inherit' && p.scheme,
      ...palette,
      '--kdg-empty-row-border-width': size('rows'),
      'font-family': changed('font') && v.font,
      'font-size': size('size'),
      'letter-spacing': size('spacing'),
      'font-variant-numeric': v.tabular === 'sí' && 'tabular-nums',
      'border-radius': size('radius'),
      'border-width': size('edge'),
      'border-style': changed('edgeStyle') && v.edgeStyle,
      'box-shadow': changed('shadow') && shadow(p),
    },
    'Paleta y superficie',
  );
  rule(
    [' .kdg-header-cell'],
    {
      color: changed('headerText') && paint(p, 'headerText'),
      'font-family': changed('headerFont') && v.headerFont,
      'font-size': size('headerSize'),
      'font-weight': changed('headerWeight') && v.headerWeight,
      'letter-spacing': changed('headerSpacing') && (+v.spacing + +v.headerSpacing).toFixed(2) + 'px',
      'text-align': changed('align') && v.align,
      'padding-block': size('hy'),
      'padding-inline': size('hx'),
      'border-right-width': size('hLine'),
      'border-right-style': changed('hStyle') && v.hStyle,
    },
    'Encabezados',
  );
  rule([' .kdg-sort-glyph'], {
    color: changed('sort') && paint(p, 'sort'),
    opacity: changed('sortOpacity') && String(+v.sortOpacity / 100),
  });
  rule(
    [' .kdg-cell'],
    {
      'font-weight': changed('weight') && v.weight,
      'line-height': size('linePx') || (changed('line') && v.line),
      'padding-block': size('y'),
      'padding-inline': size('x'),
      'border-right-width': size('cols'),
      'border-right-style': changed('lines') && v.lines,
    },
    'Celdas',
  );
  if (+v.x > 10 || +v.hx > 10)
    rule([' .kdg-cell:has(.kdg-selection-checkbox)', ' .kdg-header-cell:has(.kdg-selection-checkbox)'], {
      'padding-inline': '0',
    });
  rule([' .kdg-empty-column'], { 'border-right-width': size('cols'), 'border-right-style': changed('lines') && v.lines });
  rule([' .kdg-row'], { 'border-bottom-width': size('rows'), 'border-bottom-style': changed('lines') && v.lines });
  rule([' .kdg-vscrollbar-track', ' .kdg-header-spacer'], { 'border-left-width': size('rail') });
  rule(
    [' .kdg-resize-handle'],
    {
      background:
        v.mark === 'sí' &&
        'linear-gradient(' +
          paint(p, 'grip') +
          ', ' +
          paint(p, 'grip') +
          ') center / ' +
          v.gripWidth +
          'px ' +
          v.gripHeight +
          '% no-repeat',
      '--kdg-current-accent-color': v.highlight === 'no' ? 'transparent' : changed('drag') && paint(p, 'drag'),
    },
    'Separador redimensionable',
  );
  rule([' .kdg-row-selected .kdg-cell'], { color: changed('selectedText') && paint(p, 'selectedText') });
  rule([' .kdg-selection-checkbox'], { 'accent-color': v.native === 'no' && paint(p, 'check') });
  rule(
    [' .kdg-cell-current'],
    {
      'outline-width': size('stroke'),
      'outline-offset': changed('inset') && -Number(v.inset) + 'px',
      'outline-color': changed('current') && paint(p, 'current'),
      'border-radius': size('corner'),
    },
    'Celda actual',
  );
  // Las mismas partes de dibujo que usan Material y Alto contraste.
  const compat = 'Revisá este selector al actualizar KDataGrid. Depende del dibujo interno.';
  if (changed('hBottom') || changed('hStyle'))
    rule(
      [' .kdg-header-viewport', ' .kdg-header-spacer'],
      {
        'border-bottom-width': size('hBottom'),
        'border-bottom-style': changed('hStyle') && v.hStyle,
      },
      compat,
    );
  rule([' .kdg-row-current::after'], { width: size('bar') }, compat);
  if (v.focus === 'Halo') {
    rule([':focus'], { outline: 'none' });
    rule([':focus::after'], { content: 'none' }, compat);
    rule([':focus-visible'], { 'border-color': paint(p, 'accent'), 'box-shadow': focusShadow(p) });
  } else if (changed('focusWidth')) {
    rule([':focus'], { 'outline-width': v.focusWidth + 'px', 'outline-offset': '-' + v.focusWidth + 'px' });
    rule([':focus::after'], { 'border-width': Math.max(1, +v.focusWidth - 1) + 'px' }, compat);
  }
  return blocks.join('\n\n') + '\n';
}

// Estas reglas viven únicamente en la demo. Nunca se agregan al archivo del tema.
export function simulation(p: Project, states: string[]) {
  const v = p.light,
    r = '.tb-demo .kdg-root.' + slug(p.name);
  return [
    states.includes('selection') &&
      r +
        ' .kdg-row:nth-child(2) .kdg-cell {background:' +
        paint(p, 'selected') +
        ';color:' +
        paint(p, 'selectedText') +
        '}',
    states.includes('current') &&
      r +
        ' .kdg-row:first-child .kdg-cell:nth-child(3) {outline:' +
        v.stroke +
        'px solid ' +
        paint(p, 'current') +
        ';outline-offset:-' +
        v.inset +
        'px;border-radius:' +
        v.corner +
        'px}',
    states.includes('hover') &&
      r + ' .kdg-row:nth-child(3):not(.kdg-row-selected) .kdg-cell {background:' + paint(p, 'hover') + '}',
    states.includes('resize') &&
      v.highlight === 'sí' &&
      r +
        ' .kdg-header-cell:nth-child(2) .kdg-resize-handle {background:linear-gradient(' +
        paint(p, 'drag') +
        ', ' +
        paint(p, 'drag') +
        ') center / 3px 100% no-repeat}',
    states.includes('focus') &&
      (v.focus === 'Halo'
        ? r + ' {border-color:' + paint(p, 'accent') + ';box-shadow:' + focusShadow(p) + '}'
        : r +
          ' {outline:' +
          v.focusWidth +
          'px solid ' +
          paint(p, 'accent') +
          ';outline-offset:-' +
          v.focusWidth +
          'px}'),
  ]
    .filter(Boolean)
    .join('\n');
}
