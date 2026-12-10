// Contrato en ../../../engineering/specs/14-react.md

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { CSSProperties, JSX, Ref } from 'react';
import { createGrid } from 'kdatagrid-core';
import type {
  AnyColumnDefinition,
  Dataset,
  DefaultColumnOptions,
  ExtensionColumnDefinition,
  GridApi,
  GridEventHandler,
  GridEventName,
  GridOptions,
  GridVisualStyle,
  TouchOptions,
  WheelAccelerationOptions,
} from 'kdatagrid-core';
import { ReactCellRegistry } from './internal/reactCellRegistry';
import { ReactCellPortals } from './internal/reactCellPortals';
import { toRootStyle } from './internal/rootStyle';
import { isReactRendererDescriptor, bindReactRenderer } from './reactRenderer';

export type {
  Dataset,
  GridOptions,
  DefaultColumnOptions,
  WheelAccelerationOptions,
  TouchOptions,
  ColumnDefinition,
  ExtensionColumnDefinition,
  AnyColumnDefinition,
  WrapMode,
  AutoSizeMode,
  SortDirection,
  SortComparator,
  GridVisualStyle,
  Renderer,
  RendererContext,
  RendererLifetime,
  ImageDisplayValue,
  LinkDisplayValue,
  CellRef,
  VisibleRowRef,
  SortDescriptor,
  SortModel,
  ColumnModel,
  SelectionState,
  SelectionSnapshot,
  GridApi,
  GridDataApi,
  GridViewApi,
  GridSelectionApi,
  GridSortingApi,
  GridNavigationApi,
  GridViewportApi,
  GridColumnsApi,
  GridStylesApi,
  SetCurrentCellOptions,
  ScrollPageDirection,
  GridEventMap,
  GridEventName,
  GridEventHandler,
  GridEventHandlers,
  GridInputEvent,
  GridPointerEvent,
  GridKeyEvent,
  GridPointerTarget,
  CellTarget,
  RowTarget,
  ColumnHeaderTarget,
  GridTarget,
  ChangeEvent,
  ChangeReason,
  SelectionChangeEvent,
  CurrentCellChangeEvent,
  SortChangeEvent,
  FirstVisibleRowChangeEvent,
  ColumnWidthChangeEvent,
  ColumnResizeEndEvent,
  ColumnOrderChangeEvent,
  ColumnVisibilityChangeEvent,
  DatasetChangeEvent,
  GridLifecycleEvent,
  RowContext,
  SelectionService,
  ColumnExtensionServices,
  ColumnExtensionInstance,
  ColumnExtensionDefinition,
  RowCheckboxState,
  RowCheckboxActions,
  CheckboxInstance,
  RowCheckboxViewFactory,
  HeaderCheckboxState,
  HeaderCheckboxActions,
  HeaderCheckboxInstance,
  HeaderCheckboxViewFactory,
  SelectionCheckboxViewOptions,
  SelectionCheckboxColumnOptions,
} from 'kdatagrid-core';
export { textRenderer, imageRenderer, linkRenderer, createSelectionCheckboxColumn } from 'kdatagrid-core';
export { reactRenderer } from './reactRenderer';
export type { ReactRenderer, ReactRendererOptions } from './reactRenderer';

export type KDataGridEventProps<T> = {
  [K in GridEventName as `on${Capitalize<K>}`]?: GridEventHandler<T, K>;
};

export interface KDataGridProps<T> extends KDataGridEventProps<T> {
  dataset: Dataset<T> | readonly T[];
  columns: readonly AnyColumnDefinition<T>[];
  /** Recibe la API operativa y se libera al sustituir la referencia o desmontar. */
  apiRef?: Ref<GridApi<T>>;

  className?: string;
  style?: CSSProperties;
  emptyArea?: GridOptions<T>['emptyArea'];
  currentCellIndicator?: GridOptions<T>['currentCellIndicator'];
  currentRowIndicator?: GridOptions<T>['currentRowIndicator'];
  rowClassName?: string | ((row: T) => string | undefined);
  rowStyle?: GridVisualStyle | ((row: T) => GridVisualStyle | undefined);

  defaultColumn?: DefaultColumnOptions;
  /** Primeras filas que se suman a las visibles en el próximo ajuste. Por defecto, 0. */
  autoSizeSampleRows?: number;
  multiSelect?: boolean;
  minRowHeight?: number;
  wheelRows?: number;
  wheelAcceleration?: WheelAccelerationOptions;
  touch?: TouchOptions;
}

type RootProps = Pick<KDataGridProps<unknown>, 'className' | 'style' | 'emptyArea' | 'currentCellIndicator' | 'currentRowIndicator'>;

interface GridAdapterPort {
  setAutoSizeSampleRows(count?: number): void;
  setRootPresentation(options: Omit<RootProps, 'style'> & { style?: Readonly<Record<string, string>> }): void;
  contentDeferred(): void;
  contentPresented(present: () => void): void;
}
// Canal privado compartido con el adaptador. Mantener la misma clave en ambos paquetes.
const ADAPTER_PORT = Symbol.for('kdatagrid-core.adapterPort');

function adapterPort<T>(api: GridApi<T>): GridAdapterPort {
  const port = (api as unknown as Record<symbol, GridAdapterPort | undefined>)[ADAPTER_PORT];
  if (!port) throw new Error('kdatagrid-react: la versión instalada de kdatagrid-core no es compatible con este adaptador.');
  return port;
}

const ON_DEMAND_EVENTS: readonly GridEventName[] = [
  'click',
  'doubleClick',
  'contextMenu',
  'keyDown',
  'selectionChange',
  'currentCellChange',
  'sortChange',
  'firstVisibleRowChange',
  'columnWidthChange',
  'columnResizeEnd',
  'columnOrderChange',
  'columnVisibilityChange',
  'datasetChange',
];

function eventPropName(eventName: GridEventName): string {
  return `on${eventName.charAt(0).toUpperCase()}${eventName.slice(1)}`;
}

type AnyHandler = ((event: unknown) => void) | undefined;

function handlerOf(props: object, eventName: GridEventName): AnyHandler {
  const handler = (props as Record<string, unknown>)[eventPropName(eventName)];
  return typeof handler === 'function' ? (handler as (event: unknown) => void) : undefined;
}

function attachRef<V>(ref: Exclude<Ref<V>, null>, value: V): () => void {
  if (typeof ref === 'function') {
    const cleanup: unknown = ref(value);
    return typeof cleanup === 'function' ? (cleanup as () => void) : () => void ref(null);
  }
  const target = ref as { current: V | null };
  target.current = value;
  return () => {
    target.current = null;
  };
}

function isExtensionColumn<T>(column: AnyColumnDefinition<T>): column is ExtensionColumnDefinition<T> {
  return 'extension' in column;
}

function resolveColumns<T>(columns: readonly AnyColumnDefinition<T>[], registry: ReactCellRegistry): AnyColumnDefinition<T>[] {
  return columns.map((column) => {
    if (isExtensionColumn(column)) return column;
    if (!column.renderer || !isReactRendererDescriptor(column.renderer)) return column;
    return { ...column, renderer: bindReactRenderer(column.renderer, registry) };
  });
}

interface GridInstance<T> extends RootProps {
  api: GridApi<T>;
  autoSizeSampleRows?: number;
  dataset: Dataset<T> | readonly T[];
  apiRef: Exclude<Ref<GridApi<T>>, null> | undefined;
  releaseApiRef: (() => void) | undefined;
  subscriptions: Map<GridEventName, () => void>;
}

// Liberar el ref anterior antes de entregar el nuevo. El callback puede operar sobre la grilla de inmediato.
function syncApiRef<T>(instance: GridInstance<T>, apiRef: Ref<GridApi<T>> | undefined): void {
  const next = apiRef ?? undefined;
  if (instance.apiRef === next) return;
  instance.releaseApiRef?.();
  instance.releaseApiRef = undefined;
  instance.apiRef = next;
  if (next) instance.releaseApiRef = attachRef(next, instance.api);
}

function syncSubscriptions<T>(instance: GridInstance<T>, committed: { readonly current: object }): void {
  for (const name of ON_DEMAND_EVENTS) {
    const wanted = handlerOf(committed.current, name) !== undefined;
    const unsubscribe = instance.subscriptions.get(name);
    if (wanted && !unsubscribe) {
      instance.subscriptions.set(
        name,
        instance.api.on(name, (event) => handlerOf(committed.current, name)?.(event)),
      );
    } else if (!wanted && unsubscribe) {
      unsubscribe();
      instance.subscriptions.delete(name);
    }
  }
}

const useCommitEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** Una instancia por montaje. Para cambiar el esquema recreá el componente con otra key. */
export function KDataGrid<T>(props: KDataGridProps<T>): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [registry] = useState(() => new ReactCellRegistry());
  const [, renderPortals] = useReducer((count: number) => count + 1, 0);
  const instanceRef = useRef<GridInstance<T> | null>(null);

  const presented = useCallback((present: () => void) => {
    const instance = instanceRef.current;
    if (instance) adapterPort(instance.api).contentPresented(present);
  }, []);

  // Un render descartado no debe cambiar los callbacks ni las reglas que observa la grilla viva.
  const committedRef = useRef(props);
  useCommitEffect(() => {
    committedRef.current = props;
  });

  useCommitEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const initial = committedRef.current;

    registry.onDeferredContent = () => {
      const instance = instanceRef.current;
      if (instance) adapterPort(instance.api).contentDeferred();
    };

    const api = createGrid<T>(container, {
      dataset: initial.dataset,
      columns: resolveColumns(initial.columns, registry),
      defaultColumn: initial.defaultColumn,
      autoSizeSampleRows: initial.autoSizeSampleRows,
      multiSelect: initial.multiSelect,
      minRowHeight: initial.minRowHeight,
      wheelRows: initial.wheelRows,
      wheelAcceleration: initial.wheelAcceleration,
      touch: initial.touch,
      className: initial.className,
      currentCellIndicator: initial.currentCellIndicator,
      emptyArea: initial.emptyArea,
      currentRowIndicator: initial.currentRowIndicator,
      style: toRootStyle(initial.style) as Partial<CSSStyleDeclaration> | undefined,
      rowClassName: (row) => {
        const rule = committedRef.current.rowClassName;
        return typeof rule === 'function' ? rule(row) : rule;
      },
      rowStyle: (row) => {
        const rule = committedRef.current.rowStyle;
        return typeof rule === 'function' ? rule(row) : rule;
      },
      on: {
        ready: (event) => {
          const instance: GridInstance<T> = {
            api: event.api,
            dataset: initial.dataset,
            autoSizeSampleRows: initial.autoSizeSampleRows,
            className: initial.className,
            style: initial.style,
            currentCellIndicator: initial.currentCellIndicator,
            emptyArea: initial.emptyArea,
            currentRowIndicator: initial.currentRowIndicator,
            apiRef: undefined,
            releaseApiRef: undefined,
            subscriptions: new Map(),
          };
          instanceRef.current = instance;
          syncSubscriptions(instance, committedRef);
          syncApiRef(instance, committedRef.current.apiRef);
          committedRef.current.onReady?.(event);
        },
        destroy: (event) => committedRef.current.onDestroy?.(event),
      },
    });

    if (registry.getSnapshot().length > 0) renderPortals();

    const instance = instanceRef.current;
    return () => {
      instanceRef.current = null;
      registry.onDeferredContent = null;
      api.destroy();
      instance?.releaseApiRef?.();
    };
  }, [registry]);

  useCommitEffect(() => {
    const instance = instanceRef.current;
    if (!instance) return;

    syncSubscriptions(instance, committedRef);

    if (instance.autoSizeSampleRows !== props.autoSizeSampleRows) {
      adapterPort(instance.api).setAutoSizeSampleRows(props.autoSizeSampleRows);
      instance.autoSizeSampleRows = props.autoSizeSampleRows;
    }
    syncApiRef(instance, props.apiRef);

    const { className, style, emptyArea, currentCellIndicator, currentRowIndicator } = props;
    if (instance.className !== className || instance.style !== style ||
        instance.emptyArea !== emptyArea || instance.currentCellIndicator !== currentCellIndicator || instance.currentRowIndicator !== currentRowIndicator) {
      instance.className = className;
      instance.style = style;
      instance.currentCellIndicator = currentCellIndicator;
      instance.emptyArea = emptyArea;
      instance.currentRowIndicator = currentRowIndicator;
      adapterPort(instance.api).setRootPresentation({ className, style: toRootStyle(style), emptyArea, currentCellIndicator, currentRowIndicator });
    }

    if (instance.dataset !== props.dataset) {
      instance.dataset = props.dataset;
      instance.api.data.setDataset(props.dataset);
    }
  });

  return (
    <>
      { }
      <div ref={containerRef} style={{ height: '100%' }} />
      <ReactCellPortals registry={registry} onPresented={presented} />
    </>
  );
}
