// Contrato en ../../../../engineering/specs/14-react.md

import { memo, useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { createPortal, flushSync } from 'react-dom';
import type { JSX } from 'react';
import type { ReactCellEntry, ReactCellRegistry } from './reactCellRegistry';

// La entrada conserva su identidad mientras sigue montada. Cambiar la lista de portales no debe ejecutar todas las celdas.
const ReactCell = memo(function ReactCell({ entry }: { entry: ReactCellEntry }): JSX.Element {
  return <>{entry.render()}</>;
});

// Vaciar las actualizaciones de portales antes de que el core mida otra ventana durante la misma corrección.
function presentNow(): void {
  flushSync(() => {});
}

const useCommitEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export function ReactCellPortals({ registry, onPresented }: { registry: ReactCellRegistry; onPresented: (present: () => void) => void }): JSX.Element {
  const entries = useSyncExternalStore(registry.subscribe, registry.getSnapshot);
  useCommitEffect(() => {
    if (entries === registry.getSnapshot()) onPresented(presentNow);
  }, [entries, registry, onPresented]);
  return <>{entries.map((entry) => createPortal(<ReactCell entry={entry} />, entry.host, entry.mountId))}</>;
}
