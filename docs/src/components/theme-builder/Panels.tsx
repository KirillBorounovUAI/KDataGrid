import { useEffect, useRef, useState, type ReactNode } from 'react';
import { contrast, correction, fields, modes, resolve, slug, type Mode, type Project } from './model';
import { edit, modeLabel, type Change } from './Editor';
import { download, files, zip } from './files';

export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <div className="tb-row">
        <strong className="tb-title">{title}</strong>
        <button onClick={close}>Cerrar</button>
      </div>
      {children}
    </dialog>
  );
}
const checks = [
  ['Texto', 'text', 'bg'],
  ['Encabezado', 'headerText', 'header'],
  ['Alternancia', 'text', 'alternate'],
  ['Puntero', 'text', 'hover'],
  ['Selección', 'selectedText', 'selected'],
];
export function Audit({ p, change, go }: { p: Project; change: Change; go: (key: string, m: Mode) => void }) {
  const rows = modes.flatMap((m) =>
    checks.map(([label, k, b]) => {
      const fg = resolve(p[m], k),
        bg = resolve(p[m], b);
      return { m, label, k, ratio: contrast(fg, bg), suggest: correction(fg, bg) };
    }),
  );
  const warnings = modes.flatMap((m) => {
    const v = p[m],
      list: string[] = [];
    if (['bg', 'selected', 'header'].some((k) => contrast(v.accent, resolve(v, k)) < 3))
      list.push('Revisá el acento del foco sobre los fondos de la grilla.');
    if (+v.stroke === 0 || ['bg', 'selected'].some((k) => contrast(resolve(v, 'current'), resolve(v, k)) < 3))
      list.push('Revisá el contorno de la celda actual.');
    const line = +v.hLine > 0 && v.hStyle !== 'none' && contrast(v.border, resolve(v, 'header')) >= 1.5;
    if (!line && (v.mark === 'no' || contrast(resolve(v, 'grip'), resolve(v, 'header')) < 1.5))
      list.push('El borde para ajustar el ancho puede ser difícil de encontrar.');
    return list.map((s) => modeLabel[m] + ' · ' + s);
  });
  const count = rows.filter((r) => r.ratio < 4.5).length + warnings.length;
  return (
    <details className="tb-audit">
      <summary>
        Contraste y visibilidad{' '}
        <span className={count ? 'tb-warn' : 'tb-ok'}>{count ? count + ' avisos' : 'Sin avisos'}</span>
      </summary>
      <p>
        Texto sobre cinco fondos en ambos esquemas. Objetivo mínimo de 4,5 a 1. Las sugerencias ajustan el texto y
        pueden afectar otros fondos vinculados.
      </p>
      {rows.map((r) => (
        <div key={r.m + r.k + r.label} className="tb-row">
          <button onClick={() => go(r.k, r.m)}>
            {modeLabel[r.m]} · {r.label} · {fields[r.k].label}
          </button>
          <span>{r.ratio.toFixed(2)} a 1</span>
          {r.ratio < 4.5 && (
            <button onClick={() => change(edit(p, r.m, { [r.k]: r.suggest }))}>Usar {r.suggest}</button>
          )}
        </div>
      ))}
      {warnings.map((s) => (
        <p key={s}>{s}</p>
      ))}
      <small>
        Estas comprobaciones orientativas no cubren estilos por dato, contenido propio ni todos los estados de
        teclado.
      </small>
    </details>
  );
}
export function Export({ p, base, change }: { p: Project; base: Project; change: Change }) {
  const [tab, set] = useState(0),
    [notice, say] = useState('');
  const all = files(p, base),
    file = all[tab];
  const code = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(file.text);
      say('Copiado.');
    } catch {
      code.current?.select();
      say('Texto seleccionado. Usá el comando Copiar de tu navegador.');
    }
  }
  return (
    <>
      <p>
        Importá la hoja en tu aplicación y pasá <code>{slug(p.name)}</code> en <code>className</code>. Los ejemplos
        incluyen datos de muestra. El JSON sirve para volver a editar.
        Para usar el color de marca, definí <code>--kdg-accent-color</code> en el contenedor.
        Si elegiste un fondo de selección propio, se conserva.
      </p>
      <div className="tb-row">
        <label>
          CSS{' '}
          <select
            value={p.minimal ? 'min' : 'all'}
            onChange={(e) => change({ ...p, minimal: e.target.value === 'min' })}
          >
            <option value="all">Paleta completa</option>
            <option value="min">Mínimo sobre el paquete</option>
          </select>
        </label>
        <label>
          Esquema en la aplicación{' '}
          <select value={p.scheme} onChange={(e) => change({ ...p, scheme: e.target.value as Project['scheme'] })}>
            <option value="inherit">Heredar de la aplicación</option>
            <option value="light dark">Seguir al sistema</option>
            <option value="light">Fijar claro</option>
            <option value="dark">Fijar oscuro</option>
          </select>
        </label>
      </div>
      {p.scheme === 'inherit' && (
        <p>
          Declará <code>color-scheme</code> en tu aplicación. Si todavía no lo hacés, elegí «Seguir al sistema»
          para resolverlo en la propia grilla.
        </p>
      )}
      <div className="tb-row">
        {all.map((f, i) => (
          <button
            key={f.name}
            aria-pressed={tab === i}
            onClick={() => {
              set(i);
              say('');
            }}
          >
            {['CSS', 'Vanilla', 'React', 'Proyecto'][i]}
          </button>
        ))}
      </div>
      <strong>{file.name}</strong>
      <textarea aria-label="Contenido del archivo" ref={code} readOnly value={file.text} spellCheck={false} />
      <div className="tb-row">
        <button onClick={copy}>Copiar archivo</button>
        <button onClick={() => download(file.name, file.text)}>Descargar archivo</button>
        <button className="tb-primary" onClick={() => download(slug(p.name) + '.zip', zip(all))}>
          Descargar todo en ZIP
        </button>
      </div>
      <span role="status">{notice}</span>
    </>
  );
}
