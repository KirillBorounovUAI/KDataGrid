import { Component, StrictMode, useEffect, useRef, useState } from 'react';
import type { ErrorInfo, JSX, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { getExample, INTEGRATION_LABEL } from '../examples/catalog';
import type { ExampleEntry, Integration } from '../examples/catalog';
import { loadExample } from './exampleLoaders';
import type { LoadedExample, MountFunction } from './exampleLoaders';
import { INTEGRATION_EVENT, SANDBOX_RESTART_EVENT } from './events';


interface ExampleHostProps {
  /** Variantes del ejemplo (una o el par Vanilla / React). */
  ids: string[];
  /** `inline`: dentro de una guía, se ejecuta a pedido. `sandbox`: vista dedicada, se ejecuta al abrir. */
  mode: 'inline' | 'sandbox';
  /** Marcado HTML de cada variante `dom` que lo declara (región `markup`), leído en el build. */
  markups?: Record<string, string | undefined>;
}

/**
 * Visor de un ejemplo del catálogo. Cada ejecución es un montaje nuevo: al
 * reiniciar, detener, cambiar de integración, salir de la página o volver a
 * ella con el historial, el montaje anterior se desmonta (su cleanup o el
 * desmontaje de React) y el siguiente parte del estado inicial.
 */
export default function ExampleHost({ ids, mode, markups = {} }: ExampleHostProps): JSX.Element {
  const variants = ids.map((id) => getExample(id));
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeId, setActiveId] = useState(ids[0]);
  const [running, setRunning] = useState(mode === 'sandbox');
  const [attempt, setAttempt] = useState(0);
  const entry = variants.find((variant) => variant.id === activeId) ?? variants[0];

  const restart = (): void => {
    setRunning(true);
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    // Al salir, el montaje se libera de forma síncrona. Si el navegador
    // conserva la página en su caché de historial, al volver se monta de nuevo
    // desde el estado inicial en vez de reanudar temporizadores y estado viejos.
    const onPageHide = (): void => flushSync(() => setRunning(false));
    const onPageShow = (event: PageTransitionEvent): void => {
      if (event.persisted && mode === 'sandbox') restart();
    };
    const onRestart = (): void => restart();
    const choose = (integration: Integration): void => {
      const next = variants.find((variant) => variant.integration === integration);
      if (next) setActiveId(next.id);
    };
    const onIntegration = (event: Event): void => choose((event as CustomEvent<{ integration: Integration }>).detail.integration);

    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    if (mode === 'sandbox') window.addEventListener(SANDBOX_RESTART_EVENT, onRestart);
    if (variants.length > 1) {
      window.addEventListener(INTEGRATION_EVENT, onIntegration);
      // La integración elegida antes de que cargara esta isla está en su sección.
      const section = rootRef.current?.closest<HTMLElement>('[data-kdg-example]');
      const current = section?.dataset.integration;
      if (current === 'vanilla' || current === 'react') choose(current);
    }
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener(SANDBOX_RESTART_EVENT, onRestart);
      window.removeEventListener(INTEGRATION_EVENT, onIntegration);
    };
    // Las variantes son fijas durante la vida de la isla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const run = <Run key={`${entry.id}-${attempt}`} entry={entry} markup={markups[entry.id]} onRetry={restart} />;

  if (mode === 'inline') {
    return (
      <div ref={rootRef} className="kdg-example-host" data-example={entry.id}>
        <div className="kdg-example-toolbar">
          {running ? (
            <>
              <button type="button" onClick={restart}>
                Reiniciar
              </button>
              <button type="button" onClick={() => setRunning(false)}>
                Detener
              </button>
            </>
          ) : (
            <button type="button" className="kdg-example-run" onClick={restart}>
              Ejecutar el ejemplo
            </button>
          )}
          <span className="kdg-example-status" role="status">
            {running ? `Ejemplo ${INTEGRATION_LABEL[entry.integration]} en ejecución.` : 'Sin ejecutar: todavía no se creó ninguna grilla.'}
          </span>
        </div>
        {running && <div className="kdg-example-preview">{run}</div>}
      </div>
    );
  }

  if (!running) return <div ref={rootRef} className="kdg-sandbox-stopped" />;
  if (entry.fullPage) return run;
  return (
    <div ref={rootRef} className="kdg-demos-page">
      <div className="kdg-demos-page-header">
        <h2>{entry.title}</h2>
        <p>{entry.summary}</p>
      </div>
      <div className="kdg-demos-page-body kdg-sandbox-body">{run}</div>
    </div>
  );
}

function Run({ entry, markup, onRetry }: { entry: ExampleEntry; markup?: string; onRetry: () => void }): JSX.Element {
  const [loaded, setLoaded] = useState<LoadedExample | null>(null);
  const [failure, setFailure] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    loadExample(entry).then(
      (value) => active && setLoaded(value),
      (error: unknown) => {
        console.error(`[KDataGrid docs] No se pudo cargar el ejemplo "${entry.id}".`, error);
        if (active) setFailure(error);
      },
    );
    return () => {
      active = false;
    };
  }, [entry]);

  if (failure) return <Failure entry={entry} error={failure} onRetry={onRetry} />;
  if (!loaded) return <p className="kdg-example-loading">Cargando el ejemplo…</p>;
  return (
    <StrictMode>
      <Boundary entry={entry} onRetry={onRetry}>
        {loaded.kind === 'react' ? <loaded.Component /> : <DomMount entry={entry} markup={markup} mount={loaded.mount} />}
      </Boundary>
    </StrictMode>
  );
}

/** Monta un ejemplo sin framework: el ejemplo recibe su contenedor y devuelve cómo desmontarse. */
function DomMount({ entry, markup, mount }: { entry: ExampleEntry; markup?: string; mount: MountFunction }): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failure, setFailure] = useState<unknown>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let dispose: (() => void) | undefined;
    try {
      // El marcado es una fuente del propio ejemplo, leída en el build.
      if (markup !== undefined) container.innerHTML = markup;
      dispose = mount(container);
    } catch (error) {
      container.replaceChildren();
      setFailure(error);
      return undefined;
    }
    return () => {
      dispose?.();
      container.replaceChildren();
    };
  }, [markup, mount]);

  if (failure) throw failure;
  const className = [entry.containerClass, entry.fullPage ? 'kdg-demos-page-host' : undefined].filter(Boolean).join(' ');
  return <div ref={containerRef} className={className || undefined} />;
}

class Boundary extends Component<{ entry: ExampleEntry; onRetry: () => void; children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown): { error: unknown } {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(`[KDataGrid docs] El ejemplo "${this.props.entry.id}" falló al montarse.`, error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.error) return <Failure entry={this.props.entry} error={this.state.error} onRetry={this.props.onRetry} />;
    return this.props.children;
  }
}

function Failure({ entry, error, onRetry }: { entry: ExampleEntry; error: unknown; onRetry: () => void }): JSX.Element {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  return (
    <div className="kdg-example-error" role="alert">
      <p>
        <strong>El ejemplo «{entry.title}» no pudo iniciarse.</strong> Se liberó lo que había montado.
      </p>
      <p className="kdg-example-error-message">{message}</p>
      {stack && (
        <details>
          <summary>Detalle para diagnóstico</summary>
          <pre>{stack}</pre>
        </details>
      )}
      <p className="kdg-example-error-actions">
        <button type="button" onClick={onRetry}>
          Volver a intentar
        </button>
        <a href="/galeria/">Ver los ejemplos</a>
        <a href="/">Volver al manual</a>
      </p>
    </div>
  );
}
