// Contrato en ../../../engineering/specs/14-react.md

import type { ReactNode } from 'react';
import type { Renderer, RendererContext } from 'kdatagrid-core';
import type { ReactCellRegistry } from './internal/reactCellRegistry';

const DESCRIPTOR_TAG: unique symbol = Symbol('kdatagrid-react.reactRendererDescriptor');

export interface ReactRendererOptions<T> {
  getPreferredWidth?(displayValue: unknown, context: RendererContext<T>): number | undefined;
  activate?(displayValue: unknown, context: RendererContext<T>): void;
}

export interface ReactRenderer<T> extends Renderer<T> {
  (displayValue: unknown, context: RendererContext<T>): ReactNode;
}

/** Crea un renderer para KDataGrid que comparte el árbol React del consumidor. */
export function reactRenderer<T>(
  renderFn: (displayValue: unknown, context: RendererContext<T>) => ReactNode,
  options?: ReactRendererOptions<T>,
): ReactRenderer<T> {
  const descriptor = ((displayValue: unknown, context: RendererContext<T>) => renderFn(displayValue, context)) as ReactRendererDescriptor<T>;
  descriptor[DESCRIPTOR_TAG] = true;
  descriptor.lifetime = 'logicalCell';
  descriptor.getPreferredWidth = options?.getPreferredWidth;
  descriptor.activate = options?.activate;
  descriptor.render = () => {
    throw new Error(
      'kdatagrid-react: reactRenderer() sólo puede usarse dentro de <KDataGrid> — ' +
        'necesita resolverse contra el registro de portals de una instancia concreta. ' +
        'Si estás usando kdatagrid-core directamente (sin <KDataGrid>), usá un renderer DOM plano.',
    );
  };
  return descriptor;
}

interface ReactRendererDescriptor<T> extends ReactRenderer<T> {
  [DESCRIPTOR_TAG]: true;
}

export function isReactRendererDescriptor<T>(renderer: Renderer<T>): renderer is ReactRendererDescriptor<T> {
  return (renderer as Partial<ReactRendererDescriptor<T>>)[DESCRIPTOR_TAG] === true;
}

// Resolver el descriptor reutilizable contra el registro de este montaje.
export function bindReactRenderer<T>(descriptor: ReactRenderer<T>, registry: ReactCellRegistry): Renderer<T> {
  return {
    lifetime: 'logicalCell',
    getPreferredWidth: descriptor.getPreferredWidth,
    activate: descriptor.activate,
    render(contentHost, displayValue, context) {
      const mountId = registry.mount(contentHost, () => descriptor(displayValue, context));
      return () => registry.unmount(mountId);
    },
  };
}
