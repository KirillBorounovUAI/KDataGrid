/**
 * Mediciones de la demo de rendimiento. No son parte de la grilla: usan
 * `performance.now()` y `requestAnimationFrame`, como podrías hacer en tu
 * aplicación.
 */

const nextFrame = (): Promise<number> => new Promise((resolve) => requestAnimationFrame(resolve));

// #region operation
/** Se resuelve cuando lo que se acaba de cambiar ya está en pantalla: dos cuadros después. */
export async function painted(): Promise<void> {
  await nextFrame();
  await nextFrame();
}

/**
 * Ejecuta `action` y devuelve los milisegundos hasta que su resultado está en
 * pantalla: el tiempo de la llamada más lo que tarda el navegador en dibujar.
 * Antes espera un cuadro, para que se vea el aviso de que la operación empezó.
 */
export async function timeUntilPainted(action: () => void): Promise<number> {
  await nextFrame();
  const start = performance.now();
  action();
  await painted();
  return performance.now() - start;
}
// #endregion operation

export interface FrameStats {
  frames: number;
  /** Promedio de milisegundos entre un cuadro y el siguiente. */
  average: number;
  /** El intervalo más largo. */
  slowest: number;
}

// #region frames
/**
 * Llama a `step` en cada cuadro durante `duration` milisegundos, con el avance
 * de 0 a 1, y mide el tiempo entre cuadros. A 60 cuadros por segundo, un
 * cuadro dura 16,7 ms: un promedio mayor dice que el trabajo de cada cuadro no
 * entró en ese tiempo. `cancel` lo detiene; el resultado es `null`.
 */
export function runFrames(duration: number, step: (progress: number) => void): { done: Promise<FrameStats | null>; cancel: () => void } {
  let cancelled = false;
  const run = async (): Promise<FrameStats | null> => {
    const start = await nextFrame();
    let previous = start;
    let frames = 0;
    let slowest = 0;
    while (previous - start < duration) {
      step(Math.min(1, (previous - start) / duration));
      const now = await nextFrame();
      if (cancelled) return null;
      slowest = Math.max(slowest, now - previous);
      previous = now;
      frames++;
    }
    step(1);
    return { frames, average: (previous - start) / frames, slowest };
  };
  return {
    done: run(),
    cancel: () => {
      cancelled = true;
    },
  };
}
// #endregion frames

const milliseconds = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

export const formatMs = (value: number): string => `${milliseconds.format(value)} ms`;

export const formatFrames = (stats: FrameStats): string =>
  `${stats.frames} cuadros · ${formatMs(stats.average)} por cuadro · el más lento, ${formatMs(stats.slowest)}`;
