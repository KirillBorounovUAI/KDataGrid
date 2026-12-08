import { useLayoutEffect, useState } from 'react';
import { shadow } from './css';
import {
  blank,
  colors,
  fields,
  groups,
  links,
  mix,
  mixes,
  modes,
  resolve,
  sources,
  systemFont,
  validFont,
  variables,
  type Mode,
  type Project,
  type Values,
} from './model';

export const modeLabel = { light: 'Claro', dark: 'Oscuro' };
export type Change = (p: Project, key?: string) => void;
export function edit(p: Project, m: Mode, changes: Values) {
  const next = { ...p, light: { ...p.light }, dark: { ...p.dark } };
  for (const [k, v] of Object.entries(changes)) {
    next[m][k] = v;
    if (!colors.includes(k) || p.linked.includes(k)) next[m === 'light' ? 'dark' : 'light'][k] = v;
  }
  return next;
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const cssName = (k: string) => (variables[k] ? '--kdg-' + variables[k] : fields[k].css);
const mixLabels: Values = {
  '@tint': 'Acento al 16 %',
  '@wash': 'Acento al 8 %',
  '@stripe': 'Acento al 3,5 %',
  '@line': 'Texto al 16 %',
  '@muted': 'Texto al 45 %',
};
const labels: Values = {
  solid: 'Continua',
  dashed: 'Guiones',
  dotted: 'Puntos',
  none: 'Sin línea',
  left: 'Izquierda',
  center: 'Centro',
  right: 'Derecha',
};
const hints: Values = {
  accent: 'Se usa para la celda actual, el foco, el reordenamiento y el ajuste de ancho.',
  headerSize: 'Con cero se usa el tamaño general.',
  headerSpacing: 'Se suma al espaciado general.',
  linePx: 'Con cero se usa el interlineado proporcional. La grilla también respeta minRowHeight.',
  bar: 'Indicador lateral de la fila actual.',
  grip: 'Marca que indica dónde arrastrar el borde de una columna.',
  track: 'La barra horizontal la dibuja el navegador.',
  font: 'Usá una fuente disponible en tu aplicación o una lista de alternativas.',
  selectedText: 'Podés darle un color propio al texto seleccionado.',
  native: 'Desactivá esta opción para elegir el acento de las casillas.',
};
const dormant = (k: string, v: Values) =>
  (['shadowX', 'shadowY', 'blur', 'spread', 'shade', 'opacity'].includes(k) && v.shadow !== 'Personalizada') ||
  (k === 'halo' && v.focus !== 'Halo') ||
  (k === 'check' && v.native === 'sí') ||
  (['grip', 'gripWidth', 'gripHeight'].includes(k) && v.mark === 'no') ||
  (k === 'drag' && v.highlight === 'no');
function Input({
  value,
  label,
  accept,
  commit,
  type = 'text',
  min,
  max,
  step,
  list,
}: {
  value: string;
  label: string;
  accept: (s: string) => boolean;
  commit: (s: string) => void;
  type?: string;
  min?: number;
  max?: number;
  step?: number;
  list?: string;
}) {
  const [draft, set] = useState<string | null>(null);
  return (
    <input
      type={type}
      aria-label={label}
      value={draft ?? value}
      min={min}
      max={max}
      step={step}
      list={list}
      aria-invalid={draft !== null && !accept(draft)}
      onChange={(e) => {
        const s = e.target.value;
        set(s);
        if (accept(s)) commit(s);
      }}
      onBlur={() => set(null)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
export function Editor({
  p,
  base,
  m,
  setMode,
  change,
  jump,
}: {
  p: Project;
  base: Project;
  m: Mode;
  setMode: (m: Mode) => void;
  change: Change;
  jump: { key: string; id: number } | null;
}) {
  const [search, find] = useState(''),
    [only, filter] = useState(false),
    [open, expand] = useState([0]);
  const [axes, pair] = useState<number[]>([]);
  const v = p[m],
    other = m === 'light' ? 'dark' : 'light';
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (!jump) return;
    find('');
    filter(false);
    expand([fields[jump.key].group]);
    setPendingFocus(jump.key);
  }, [jump]);
  // La sección elegida puede haber estado cerrada o excluida por la búsqueda.
  useLayoutEffect(() => {
    if (!pendingFocus) return;
    const el = document.getElementById('tb-' + pendingFocus);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest' });
    setPendingFocus(null);
  }, [pendingFocus]);
  const modified = (k: string) => modes.some((mode) => p[mode][k] !== base[mode][k]) || p.linked.includes(k);
  function restore(keys: string[], source = base) {
    const next = {
      ...p,
      linked: p.linked.filter((k) => !keys.includes(k)),
      light: { ...p.light },
      dark: { ...p.dark },
    };
    for (const k of keys) for (const mode of modes) next[mode][k] = source[mode][k];
    change(next);
  }
  function put(k: string, value: string, grouped = false) {
    const changes: Values = { [k]: value };
    if (axes.includes(fields[k].group)) {
      const twin: Values = { x: 'y', y: 'x', hx: 'hy', hy: 'hx' };
      if (twin[k]) changes[twin[k]] = String(Math.min(+value, fields[twin[k]].max!));
    }
    change(edit(p, m, changes), grouped ? k : undefined);
  }
  function control(k: string) {
    const f = fields[k],
      value = v[k],
      label = f.label;
    switch (f.kind) {
      case 'toggle':
        return (
          <input
            type="checkbox"
            role="switch"
            aria-label={label}
            checked={value === 'sí'}
            onChange={(e) => put(k, e.target.checked ? 'sí' : 'no')}
          />
        );
      case 'select':
        if (k !== 'focus')
          return (
            <div className="tb-options" role="group" aria-label={label}>
              {f.options!.map((o) => (
                <button key={o} aria-pressed={o === value} onClick={() => put(k, o)}>
                  {k === 'shadow' ? (
                    <span className="tb-swatch" style={{ boxShadow: shadow(edit(p, m, { shadow: o })) }} />
                  ) : k === 'align' ? (
                    <svg
                      width="40"
                      height="20"
                      viewBox="0 0 40 20"
                      aria-hidden="true"
                      style={{ display: 'block', margin: 'auto' }}
                    >
                      <path
                        d={'M3 4h34 M' + (o === 'left' ? 3 : o === 'center' ? 10 : 17) + ' 10h20 M3 16h34'}
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    </svg>
                  ) : (
                    <span className="tb-stroke" style={{ borderTop: '2px ' + o + ' currentColor' }} />
                  )}
                  {labels[o] ?? o}
                </button>
              ))}
            </div>
          );
        return (
          <select aria-label={label} value={value} onChange={(e) => put(k, e.target.value)}>
            {f.options!.map((o) => (
              <option key={o} value={o}>
                {labels[o] ?? o}
              </option>
            ))}
          </select>
        );
      case 'font':
        return (
          <>
            <Input
              value={value}
              label={label}
              list="tb-fonts"
              accept={validFont}
              commit={(s) => put(k, s, true)}
            />
            <div style={{ fontFamily: value === 'inherit' ? v.font : value, fontSize: '1.1rem' }}>
              Producto · Ágil 0123456789
            </div>
          </>
        );
      case 'number':
        return (
          <div className="tb-range">
            <input
              type="range"
              aria-label={'Ajustar ' + label}
              min={f.min}
              max={f.max}
              step={f.step}
              value={value}
              onChange={(e) => put(k, e.target.value, true)}
            />
            <Input
              type="number"
              label={label}
              min={f.min}
              max={f.max}
              step={f.step}
              value={value}
              accept={(s) => s !== '' && Number.isFinite(+s) && +s >= f.min! && +s <= f.max!}
              commit={(s) => put(k, String(+s), true)}
            />
            <span>{f.unit}</span>
          </div>
        );
      case 'color': {
        const effective = resolve(v, k),
          linked = p.linked.includes(k);
        return (
          <>
            <div className="tb-color">
              <input
                type="color"
                value={effective}
                aria-label={'Elegir ' + label}
                onChange={(e) => put(k, e.target.value, true)}
              />
              <Input
                value={effective}
                label={label}
                accept={(s) => /^#[\da-f]{6}$/i.test(s)}
                commit={(s) => put(k, s, true)}
              />
              <button
                aria-pressed={linked}
                title="Usar la misma definición en claro y oscuro"
                onClick={() => {
                  const next = { ...p, linked: linked ? p.linked.filter((x) => x !== k) : [...p.linked, k] };
                  change(edit(next, m, { [k]: value }));
                }}
              >
                {linked ? 'Vinculados' : 'Vincular'}
              </button>
            </div>
            {!links.includes(k) && (
              <select
                aria-label={'Origen de ' + label}
                value={value.startsWith('@') ? value : ''}
                onChange={(e) => put(k, e.target.value || effective)}
              >
                <option value="">Color propio</option>
                {sources(k).map((x) => (
                  <option key={x} value={'@' + x}>
                    Usar {fields[x].label.toLowerCase()}
                  </option>
                ))}
                {Object.keys(mixes).map((x) => (
                  <option key={x} value={x}>
                    {mixLabels[x]} sobre fondo
                  </option>
                ))}
              </select>
            )}
          </>
        );
      }
    }
  }
  const matching = Object.keys(fields).filter(
    (k) =>
      (!only || modified(k)) &&
      normalize([fields[k].label, groups[fields[k].group], cssName(k)].join(' ')).includes(
        normalize(search.trim()),
      ),
  );
  return (
    <aside className="tb-editor" aria-label="Propiedades del tema">
      <div className="tb-tools">
        <div className="tb-row">
          <strong>Editar colores</strong>
          <div className="tb-seg">
            {modes.map((mode) => (
              <button key={mode} aria-pressed={mode === m} onClick={() => setMode(mode)}>
                {modeLabel[mode]}
              </button>
            ))}
          </div>
        </div>
        <input
          type="search"
          aria-label="Buscar propiedad"
          placeholder="Buscar propiedad o variable CSS"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        <label>
          <input type="checkbox" checked={only} onChange={(e) => filter(e.target.checked)} /> Sólo modificaciones
        </label>
      </div>
      <datalist id="tb-fonts">
        {[
          systemFont,
          'Arial, sans-serif',
          'Georgia, serif',
          'Inter, system-ui, sans-serif',
          'Roboto, sans-serif',
          'Consolas, monospace',
          'inherit',
        ].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </datalist>
      {!matching.length && <p>Sin propiedades que coincidan.</p>}
      {groups.map((title, i) => {
        const keys = matching.filter((k) => fields[k].group === i),
          all = Object.keys(fields).filter((k) => fields[k].group === i);
        if (!keys.length) return null;
        const visible = !!search || only || open.includes(i);
        return (
          <section key={i}>
            <button
              className="tb-heading"
              aria-expanded={visible}
              onClick={() => {
                find('');
                filter(false);
                expand(visible ? open.filter((n) => n !== i) : [...open, i]);
              }}
            >
              <span>
                {title}
                {all.some(modified) ? ' ·' : ''}
              </span>
              <span>{visible ? '−' : '+'}</span>
            </button>
            {visible && (
              <div className="tb-fields">
                {i === 0 && (
                  <>
                    <small>
                      Los colores se editan por esquema. Vincular copia el valor actual al otro esquema y mantiene
                      ambos unidos.
                    </small>
                    <div className="tb-row">
                      <button
                        onClick={() =>
                          change(
                            edit(p, m, {
                              header: '@wash',
                              alternate: '@stripe',
                              hover: '@wash',
                              selected: '@tint',
                              soft: '@line',
                              track: '@bg',
                              thumb: '@muted',
                              thumbHover: '@accent',
                              check: '@accent',
                              native: 'no',
                            }),
                          )
                        }
                      >
                        Derivar del acento y fondo
                      </button>
                      <button
                        onClick={() => change(edit(p, other, Object.fromEntries(colors.map((k) => [k, v[k]]))))}
                      >
                        Copiar a {modeLabel[other].toLowerCase()}
                      </button>
                      <button
                        onClick={() => {
                          const dark: Values = {
                            ...blank().dark,
                            bg: mix(p.light.accent, '#121417', 0.08),
                            text: mix(p.light.bg, '#ffffff', 0.18),
                            accent: mix(p.light.accent, '#ffffff', 0.58),
                            border: mix(p.light.accent, '#454a53', 0.24),
                            header: '@wash',
                            alternate: '@stripe',
                            hover: '@wash',
                            selected: '@tint',
                            soft: '@line',
                            track: '@bg',
                          };
                          const changes = Object.fromEntries(
                            colors.filter((k) => !p.linked.includes(k)).map((k) => [k, dark[k]]),
                          );
                          change(edit(p, 'dark', changes));
                          setMode('dark');
                        }}
                      >
                        Sugerir paleta oscura
                      </button>
                    </div>
                  </>
                )}
                {i === 4 && (
                  <>
                    <div className="tb-row">
                      {[
                        ['Compacta', '2', '6'],
                        ['Normal', '6', '10'],
                        ['Aireada', '14', '16'],
                      ].map(([label, y, x]) => (
                        <button
                          key={label}
                          onClick={() => change(edit(p, m, { y, x, hy: String(+y + 2), hx: x }))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <label>
                      <input
                        type="checkbox"
                        checked={v.alternate !== '@bg'}
                        onChange={(e) => put('alternate', e.target.checked ? '@stripe' : '@bg')}
                      />{' '}
                      Alternar filas
                    </label>
                  </>
                )}
                {(i === 3 || i === 4) && (
                  <label>
                    <input
                      type="checkbox"
                      checked={axes.includes(i)}
                      onChange={(e) => pair(e.target.checked ? [...axes, i] : axes.filter((n) => n !== i))}
                    />{' '}
                    Ajustar ambos rellenos juntos
                  </label>
                )}
                {keys.map((k) => (
                  <div
                    key={k}
                    id={'tb-' + k}
                    tabIndex={-1}
                    className={'tb-field' + (modified(k) ? ' changed' : '')}
                    hidden={dormant(k, v) && !search && !only && jump?.key !== k}
                  >
                    <div className="tb-row">
                      <span title={cssName(k)}>{fields[k].label}</span>
                      <button
                        className="tb-reset"
                        disabled={!modified(k)}
                        aria-label={'Restablecer ' + fields[k].label}
                        title="Restablecer ambos esquemas"
                        onClick={() => restore([k])}
                      >
                        ↶
                      </button>
                    </div>
                    {control(k)}
                    {hints[k] && <small>{hints[k]}</small>}
                    <small className="tb-property">{cssName(k)}</small>
                  </div>
                ))}
                <div className="tb-row">
                  <button onClick={() => restore(all)}>Restablecer sección</button>
                  <button onClick={() => restore(all, blank())}>Usar valores del paquete</button>
                </div>
              </div>
            )}
          </section>
        );
      })}
    </aside>
  );
}
