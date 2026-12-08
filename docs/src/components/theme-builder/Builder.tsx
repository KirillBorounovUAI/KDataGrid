import { useEffect, useMemo, useRef, useState } from 'react';
import { EXAMPLE_THEMES } from '../../examples/themes';
import { blank, readProject, slug, type Mode, type Project } from './model';
import { preset } from './presets';
import { generate } from './css';
import { Editor, type Change } from './Editor';
import { Audit, Dialog, Export } from './Panels';
import { Preview, scenarios } from './Preview';
import { download } from './files';
import './builder.css';

const storage = 'kdg.theme.project.v1';
const catalog = [
  { id: 'none', label: 'Desde cero', summary: 'Valores predeterminados de KDataGrid.' },
  ...EXAMPLE_THEMES,
];
const views = { light: 'Claro', dark: 'Oscuro', both: 'Ambos', system: 'Sistema' };
type View = keyof typeof views;
const simulations = {
  hover: 'Puntero',
  selection: 'Selección',
  current: 'Celda actual',
  focus: 'Foco',
  resize: 'Separador',
};
function start(bases: Record<string, Project>) {
  const id = new URLSearchParams(location.search).get('tema');
  let saved: Project | undefined,
    notice = '';
  try {
    const raw = localStorage.getItem(storage);
    if (raw) saved = readProject(raw);
  } catch {
    notice = 'No se pudo recuperar el borrador local. Guardá una copia en JSON.';
  }
  const chosen = catalog.some((t) => t.id === id) ? bases[id!] : undefined;
  return {
    p: chosen ?? saved ?? bases.none,
    past: saved && chosen ? [saved] : ([] as Project[]),
    future: [] as Project[],
    choose: !chosen && !saved,
    notice,
  };
}
export default function Builder({ sheets }: { sheets: Record<string, string> }) {
  const bases = useMemo(
    () => Object.fromEntries(catalog.map((t) => [t.id, t.id === 'none' ? blank() : preset(t.id, sheets[t.id])])),
    [sheets],
  );
  const [history, setHistory] = useState(() => start(bases));
  const { p, past, future } = history;
  const [dialog, show] = useState(history.choose ? 'choose' : ''),
    [message, say] = useState(history.notice);
  const [mode, setMode] = useState<Mode>('light'),
    [view, setView] = useState<View>('light');
  const [scenario, scene] = useState(0),
    [states, simulate] = useState<string[]>([]);
  const [compare, original] = useState(false),
    [inspect, pick] = useState(false);
  const [jump, target] = useState<{ key: string; id: number } | null>(null);
  const file = useRef<HTMLInputElement>(null),
    last = useRef({ key: '', time: 0 });
  const base = bases[p.base],
    shown = compare ? { ...base, name: p.name } : p;
  useEffect(() => {
    if (location.search.includes('tema='))
      window.history.replaceState(null, '', location.pathname + location.hash);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(p));
    } catch {
      say('No se pudo guardar en este navegador. Descargá el proyecto JSON.');
    }
  }, [p]);
  const change: Change = (next, key = '') => {
    if (JSON.stringify(next) === JSON.stringify(p)) return;
    const now = Date.now(),
      merge = key && last.current.key === key && now - last.current.time < 850;
    last.current = { key, time: now };
    setHistory({ ...history, p: next, past: merge ? past : [...past.slice(-79), p], future: [] });
    original(false);
  };
  function travel(back: boolean) {
    last.current.key = '';
    original(false);
    if (back && past.length)
      setHistory({ ...history, p: past[past.length - 1], past: past.slice(0, -1), future: [p, ...future] });
    if (!back && future.length)
      setHistory({ ...history, p: future[0], past: [...past, p], future: future.slice(1) });
  }
  function choose(next: Project) {
    change(next);
    show('');
    original(false);
    pick(false);
    target({ key: 'bg', id: Date.now() });
  }
  async function load(f: File) {
    try {
      if (f.size > 100000) throw Error();
      choose(readProject(await f.text()));
      say('Proyecto abierto.');
    } catch {
      say('No se pudo abrir ese archivo. Elegí un JSON generado por el constructor.');
      show('');
    }
  }
  function editMode(m: Mode) {
    setMode(m);
    if (view !== 'both') setView(m);
  }
  function go(key: string, m = mode) {
    editMode(m);
    pick(false);
    original(false);
    target({ key, id: Date.now() });
  }
  const openFile = <button onClick={() => file.current?.click()}>Abrir proyecto</button>;
  return (
    <div className="tb" data-pagefind-ignore>
      <input
        hidden
        type="file"
        accept=".json,application/json"
        ref={file}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
          e.target.value = '';
        }}
      />
      <div className="tb-bar">
        <button onClick={() => show('choose')}>Base · {catalog.find((t) => t.id === p.base)?.label} ▾</button>
        <label>
          Nombre{' '}
          <input maxLength={64} value={p.name} onChange={(e) => change({ ...p, name: e.target.value }, 'name')} />
        </label>
        <div className="tb-seg">
          <button disabled={!past.length} onClick={() => travel(true)}>
            Deshacer
          </button>
          <button disabled={!future.length} onClick={() => travel(false)}>
            Rehacer
          </button>
        </div>
        <div className="tb-spacer" />
        {openFile}
        <button onClick={() => download(slug(p.name) + '.json', JSON.stringify(p, null, 2) + '\n')}>
          Guardar JSON
        </button>
        <button className="tb-primary" onClick={() => show('export')}>
          Exportar
        </button>
      </div>
      {message && (
        <p role="status">
          {message} <button onClick={() => say('')}>Cerrar</button>
        </p>
      )}
      <div className="tb-work">
        <Editor p={p} base={base} m={mode} setMode={editMode} change={change} jump={jump} />
        <section className="tb-stage" aria-label="Vista previa">
          <div className="tb-row">
            <strong>Vista previa</strong>
            <div className="tb-seg">
              {(Object.keys(views) as View[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={view === k}
                  onClick={() => {
                    setView(k);
                    if (k === 'light' || k === 'dark') setMode(k);
                  }}
                >
                  {views[k]}
                </button>
              ))}
            </div>
          </div>
          <div className="tb-row">
            <select
              aria-label="Escenario"
              value={scenario}
              onChange={(e) => {
                const n = +e.target.value;
                scene(n);
                simulate(n === 3 ? Object.keys(simulations) : []);
              }}
            >
              {scenarios.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
            <button aria-pressed={inspect} onClick={() => pick(!inspect)}>
              {inspect ? 'Elegí una parte de la grilla…' : 'Seleccionar elemento'}
            </button>
            <button aria-pressed={compare} onClick={() => original(!compare)}>
              {compare ? 'Volver al diseño' : 'Comparar original'}
            </button>
          </div>
          {compare && <strong>Viendo el tema de partida. La exportación conserva tu diseño.</strong>}
          <div className={'tb-surfaces' + (inspect ? ' inspecting' : '')}>
            {(view === 'both' ? ['light', 'dark'] : [view === 'system' ? 'light dark' : view]).map((scheme, i) => (
              <div className="tb-surface" key={i}>
                {view === 'both' && <strong>{i ? 'Oscuro' : 'Claro'}</strong>}
                <Preview
                  project={shown}
                  base={base}
                  scheme={scheme}
                  scenario={scenario}
                  states={states}
                  inspect={
                    inspect
                      ? (k) => go(k, scheme === 'dark' ? 'dark' : scheme === 'light' ? 'light' : mode)
                      : undefined
                  }
                />
              </div>
            ))}
          </div>
          <div className="tb-pins">
            <strong>Mostrar estados</strong>
            {Object.entries(simulations).map(([k, label]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={states.includes(k)}
                  onChange={(e) => simulate(e.target.checked ? [...states, k] : states.filter((x) => x !== k))}
                />
                {label}
              </label>
            ))}
          </div>
          <Audit p={p} change={change} go={go} />
          <details>
            <summary>CSS generado · {slug(p.name)}.css</summary>
            <pre>{generate(p, base)}</pre>
            <button onClick={() => show('export')}>Copiar o descargar</button>
          </details>
          <small>
            El borrador se guarda en este navegador. La vista previa prueba cada esquema independientemente del
            elegido para exportar. <a href="/estilos/constructor/">Guía del constructor</a>
          </small>
        </section>
      </div>
      {dialog === 'choose' && (
        <Dialog title="Elegí un punto de partida" close={() => show('')}>
          <p>Podés cambiar de base y volver con Deshacer. Para continuar un diseño guardado, abrí su JSON.</p>
          <div className="tb-cards">
            {catalog.map((t) => (
              <div key={t.id} className="tb-card">
                <div
                  ref={(el) => {
                    if (el) el.inert = true;
                  }}
                >
                  <Preview
                    project={bases[t.id]}
                    base={bases[t.id]}
                    scheme={mode}
                    scenario={0}
                    states={[]}
                    mini={'tb-sample-' + t.id}
                  />
                </div>
                <button onClick={() => choose(bases[t.id])}>{t.label}</button>
                <small>{t.summary}</small>
              </div>
            ))}
          </div>
          {openFile}
        </Dialog>
      )}
      {dialog === 'export' && (
        <Dialog title="Exportar tema" close={() => show('')}>
          <Export p={p} base={base} change={change} />
        </Dialog>
      )}
    </div>
  );
}
