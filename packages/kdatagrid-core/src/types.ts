// Contrato en ../../../engineering/specs/README.md

/** Acceso síncrono por índice de origen. Mantené los datos estables hasta la próxima asignación. */
export interface Dataset<T> {
  readonly rowCount: number;
  getRow(sourceIndex: number): T;
}

export interface RendererContext<T> {
  row: T;
  sourceIndex: number;
  columnIndex: number;
  wrapMode: WrapMode;
  resolvedStyle?: GridVisualStyle;
}

/** Con logicalCell la instancia acompaña a la celda mientras permanezca montada en la misma vista. */
export type RendererLifetime = 'slot' | 'logicalCell';

/** El contenido pertenece al host recibido. Devolvé una función para liberar los recursos de esa vinculación. */
export interface Renderer<T> {
  render(contentHost: HTMLElement, displayValue: unknown, context: RendererContext<T>): (() => void) | void;
  lifetime?: RendererLifetime;
  /** Ancho total en píxeles, incluidos padding y bordes. Devolvé undefined si no hay medida disponible. */
  getPreferredWidth?(displayValue: unknown, context: RendererContext<T>): number | undefined;
  activate?(displayValue: unknown, context: RendererContext<T>): void;
}

export type WrapMode = 'none' | 'word' | 'anywhere';

export type AutoSizeMode =
  | 'notSet'
  | 'none'
  | 'columnHeader'
  | 'allCellsExceptHeader'
  | 'allCells'
  | 'displayedCellsExceptHeader'
  | 'displayedCells'
  | 'fill';

export type SortDirection = 'asc' | 'desc';

/** Compará en la dirección recibida. El signo del resultado ya expresa el orden final. */
export type SortComparator<T> = (a: T, b: T, direction: SortDirection) => number;

/** Parche por propiedad. Las propiedades ausentes conservan el aporte de las otras capas. */
export interface GridVisualStyle {
  backgroundColor?: string;
  color?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  textDecoration?: string;
  textAlign?: string;
}

/** Contexto de la vinculación actual. La posición de vista puede cambiar al ordenar. */
export interface RowContext<T> {
  row: T;
  sourceIndex: number;
  viewIndex: number;
}

export type SelectionState = 'none' | 'partial' | 'all';

/** Captura inmutable. Sólo se restaura en la misma grilla y generación de datos. */
export interface SelectionSnapshot {
  readonly count: number;
  isSelected(sourceIndex: number): boolean;
  /** Enumera la selección por índice de origen. Para contar usá count. */
  sourceIndices(): Iterable<number>;
}

export interface GridSelectionApi {
  isSelected(sourceIndex: number): boolean;
  getCount(): number;
  getState(): SelectionState;
  /** Captura la selección sin enumerar sus filas. */
  getSnapshot(): SelectionSnapshot;

  select(sourceIndex: number): boolean;
  select(sourceIndices: Iterable<number>): boolean;
  deselect(sourceIndex: number): boolean;
  deselect(sourceIndices: Iterable<number>): boolean;
  toggle(sourceIndex: number): boolean;
  selectAll(): boolean;
  clear(): boolean;

  replace(snapshot: SelectionSnapshot): boolean;
  replace(sourceIndices: Iterable<number>): boolean;
}

/** La pertenencia usa índices de origen. El ancla y el extremo de un rango usan posiciones de vista. */
export interface SelectionService extends GridSelectionApi {
  readonly multiSelect: boolean;
  selectOnly(sourceIndex: number): boolean;
  setAnchor(viewIndex: number): void;
  selectRangeTo(targetViewIndex: number): boolean;
  subscribe(listener: () => void): () => void;
}

export interface ColumnExtensionServices {
  selection: SelectionService;
  currentCell: {
    moveTo(viewIndex: number, columnIndex: number): void;
  };
}

/** Una instancia por columna presentada. Liberá cada vinculación en unbindCell y los recursos comunes en destroy. */
export interface ColumnExtensionInstance<T> {
  mountHeader?(headerHost: HTMLElement): void;
  bindCell(cellHost: HTMLElement, rowContext: RowContext<T>): void;
  unbindCell(cellHost: HTMLElement): void;
  activateViaKeyboard?(rowContext: RowContext<T>, modifiers: { shiftKey: boolean }): void;
  destroy(): void;
}

export interface ColumnExtensionDefinition<T> {
  create(services: ColumnExtensionServices, columnIndex: number): ColumnExtensionInstance<T>;
}

export interface ExtensionColumnDefinition<T> {
  /** Mantener la columna a la izquierda mientras haya espacio para desplazarse. */
  frozen?: boolean;
  header: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  visible?: boolean;
  resizable?: boolean;
  reorderable?: boolean;
  cellClassName?: string | ((row: T) => string | undefined);
  cellStyle?: GridVisualStyle | ((row: T) => GridVisualStyle | undefined);
  headerClassName?: string;
  headerStyle?: GridVisualStyle;
  extension: ColumnExtensionDefinition<T>;
}

export type AnyColumnDefinition<T> = ColumnDefinition<T> | ExtensionColumnDefinition<T>;

/** El índice de definición identifica la columna aunque se oculte o cambie de posición. */
export interface ColumnDefinition<T> {
  /** Mantener la columna a la izquierda mientras haya espacio para desplazarse. */
  frozen?: boolean;
  header: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  maxAutoSizeWidth?: number;
  visible?: boolean;
  wrapMode?: WrapMode;
  /** Obtiene el valor bruto. El formateador sólo afecta la presentación. */
  valueAccessor: (row: T) => unknown;
  displayFormatter?: (value: unknown, row: T) => unknown;
  renderer?: Renderer<T>;

  resizable?: boolean;
  reorderable?: boolean;
  sortable?: boolean;
  autoSizeMode?: AutoSizeMode;
  fillWeight?: number;
  /** Clave de orden alternativa al valor bruto. */
  sortValueAccessor?: (row: T) => unknown;
  comparator?: SortComparator<T>;

  cellClassName?: string | ((row: T) => string | undefined);
  cellStyle?: GridVisualStyle | ((row: T) => GridVisualStyle | undefined);
  headerClassName?: string;
  headerStyle?: GridVisualStyle;
}

export interface WheelAccelerationOptions {
  pixelThreshold?: number;
  fastMultiplier?: number;
  fastThreshold?: number;
  maxRowsPerEvent?: number;
}

export interface TouchOptions {
  pixelThreshold?: number;
  rowsPerStep?: number;
  activationThreshold?: number;
}

export interface DefaultColumnOptions {
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  maxAutoSizeWidth?: number;
  autoSizeMode?: AutoSizeMode;
  wrapMode?: WrapMode;
  visible?: boolean;
  sortable?: boolean;
  reorderable?: boolean;
  resizable?: boolean;
}

/** El esquema se fija al montar. Para cambios en la instancia usá GridApi. */
export interface GridOptions<T> {
  dataset: Dataset<T> | readonly T[];
  columns: AnyColumnDefinition<T>[];
  defaultColumn?: DefaultColumnOptions;
  /** Primeras filas de la vista que se suman a las visibles en los modos displayedCells. Por defecto, 0. */
  autoSizeSampleRows?: number;
  multiSelect?: boolean;
  minRowHeight?: number;
  wheelRows?: number;
  wheelAcceleration?: WheelAccelerationOptions;
  touch?: TouchOptions;

  className?: string;
  style?: Partial<CSSStyleDeclaration>;
  /** Relleno visual del espacio libre. Por defecto, 'plain'. */
  emptyArea?: 'plain' | 'rows';
  /** Cuándo dibujar el contorno de la celda actual. Por defecto, siempre. */
  currentCellIndicator?: 'always' | 'keyboard' | 'never';
  /** En auto, oculta la barra si el contorno ocupa la primera columna visible. Por defecto, siempre. */
  currentRowIndicator?: 'always' | 'auto' | 'never';
  rowClassName?: string | ((row: T) => string | undefined);
  rowStyle?: GridVisualStyle | ((row: T) => GridVisualStyle | undefined);

  on?: GridEventHandlers<T>;
}

/** Índices de origen y de definición, independientes del orden visible. */
export interface CellRef {
  readonly sourceIndex: number;
  readonly columnIndex: number;
}

export interface VisibleRowRef {
  readonly sourceIndex: number;
  readonly viewIndex: number;
}

export interface SortDescriptor {
  readonly columnIndex: number;
  readonly direction: SortDirection;
}

export type SortModel = readonly SortDescriptor[];

/** displayIndex cuenta también las columnas ocultas. */
export interface ColumnModel<T> {
  readonly columnIndex: number;
  readonly displayIndex: number;
  readonly kind: 'data' | 'extension';
  readonly header: string;
  readonly visible: boolean;
  readonly width: number;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly maxAutoSizeWidth: number;
  readonly autoSizeMode: AutoSizeMode;
  readonly wrapMode: WrapMode;
  readonly sortable: boolean;
  readonly reorderable: boolean;
  /** Configuración de la columna, incluso si temporalmente no cabe. */
  readonly frozen: boolean;
  readonly resizable: boolean;
  readonly definition: AnyColumnDefinition<T>;
}

export interface ImageDisplayValue {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface LinkDisplayValue {
  text: string;
  href: string;
  target?: string;
  rel?: string;
}

export interface CellTarget {
  readonly kind: 'cell';
  readonly sourceIndex: number;
  readonly columnIndex: number;
}

export interface RowTarget {
  readonly kind: 'row';
  readonly sourceIndex: number;
}

export interface ColumnHeaderTarget {
  readonly kind: 'columnHeader';
  readonly columnIndex: number;
}

export interface GridTarget {
  readonly kind: 'grid';
}

export type GridPointerTarget = CellTarget | RowTarget | ColumnHeaderTarget | GridTarget;

export interface GridInputEvent<TNativeEvent, TRow = any> {
  readonly api: GridApi<TRow>;
  readonly nativeEvent: TNativeEvent;
  /** Cancela la acción de la grilla durante la entrega síncrona. El navegador se controla con nativeEvent. */
  preventGridDefault(): void;
}

export interface GridPointerEvent<TRow = any> extends GridInputEvent<MouseEvent, TRow> {
  readonly target: GridPointerTarget;
}

export interface GridKeyEvent<TRow = any> extends GridInputEvent<KeyboardEvent, TRow> {
  readonly currentCell: CellRef | null;
}

export type ChangeReason =
  | 'pointer'
  | 'keyboard'
  | 'wheel'
  | 'touch'
  | 'checkbox'
  | 'extension'
  | 'api'
  | 'sort'
  | 'filter'
  | 'dataset'
  | 'columns'
  | 'layout';

export interface ChangeEvent<TValue, TRow = any> {
  readonly api: GridApi<TRow>;
  readonly previous: TValue;
  readonly current: TValue;
  readonly reason: ChangeReason;
}

export type SelectionChangeEvent<TRow = any> = ChangeEvent<SelectionSnapshot, TRow>;
export type CurrentCellChangeEvent<TRow = any> = ChangeEvent<CellRef | null, TRow>;
export type SortChangeEvent<TRow = any> = ChangeEvent<SortModel, TRow>;
export type FirstVisibleRowChangeEvent<TRow = any> = ChangeEvent<VisibleRowRef | null, TRow>;
export type ColumnOrderChangeEvent<TRow = any> = ChangeEvent<readonly number[], TRow>;
export type DatasetChangeEvent<TRow = any> = ChangeEvent<Dataset<TRow>, TRow>;

export interface ColumnWidthChangeEvent<TRow = any> extends ChangeEvent<number, TRow> {
  readonly columnIndex: number;
}

export interface ColumnVisibilityChangeEvent<TRow = any> extends ChangeEvent<boolean, TRow> {
  readonly columnIndex: number;
}

export interface ColumnResizeEndEvent<TRow = any> {
  readonly api: GridApi<TRow>;
  readonly columnIndex: number;
  readonly initialWidth: number;
  readonly finalWidth: number;
}

export interface GridLifecycleEvent<TRow = any> {
  readonly api: GridApi<TRow>;
}

export interface GridEventMap<TRow = any> {
  click: GridPointerEvent<TRow>;
  doubleClick: GridPointerEvent<TRow>;
  contextMenu: GridPointerEvent<TRow>;
  keyDown: GridKeyEvent<TRow>;

  selectionChange: SelectionChangeEvent<TRow>;
  currentCellChange: CurrentCellChangeEvent<TRow>;
  sortChange: SortChangeEvent<TRow>;
  firstVisibleRowChange: FirstVisibleRowChangeEvent<TRow>;
  columnWidthChange: ColumnWidthChangeEvent<TRow>;
  columnResizeEnd: ColumnResizeEndEvent<TRow>;
  columnOrderChange: ColumnOrderChangeEvent<TRow>;
  columnVisibilityChange: ColumnVisibilityChangeEvent<TRow>;
  datasetChange: DatasetChangeEvent<TRow>;

  ready: GridLifecycleEvent<TRow>;
  destroy: GridLifecycleEvent<TRow>;
}

export type GridEventName = keyof GridEventMap;

export type GridEventHandler<TRow, K extends GridEventName> = (event: GridEventMap<TRow>[K]) => void;

export type GridEventHandlers<TRow = any> = { [K in GridEventName]?: GridEventHandler<TRow, K> };

export interface GridDataApi<T> {
  getDataset(): Dataset<T>;
  /** Cada asignación inicia otra generación, incluso con la misma referencia. */
  setDataset(dataset: Dataset<T> | readonly T[]): void;
  getRowCount(): number;
  getRow(sourceIndex: number): T;
  getValue(cell: CellRef): unknown;
  getDisplayValue(cell: CellRef): unknown;
}

export interface GridViewApi {
  getRowCount(): number;
  contains(sourceIndex: number): boolean;
  getSourceIndex(viewIndex: number): number;
  getViewIndex(sourceIndex: number): number | null;
}

export interface GridSortingApi {
  get(): SortModel;
  set(sortModel: SortModel): boolean;
  clear(): boolean;
}

export interface SetCurrentCellOptions {
  /** Permite cambiar la celda actual sin desplazar la ventana cuando vale false. */
  ensureVisible?: boolean;
}

export interface GridNavigationApi {
  getCurrentCell(): CellRef | null;
  setCurrentCell(cell: CellRef, options?: SetCurrentCellOptions): boolean;
  clearCurrentCell(): boolean;
}

export type ScrollPageDirection = 'up' | 'down';

export interface GridViewportApi {
  getFirstVisibleRow(): VisibleRowRef | null;
  /** Pide una fila por origen. El ajuste al final de la vista puede dejar otra primera. */
  setFirstVisibleRow(sourceIndex: number): boolean;
  /** Revela por índice de origen con el menor desplazamiento necesario. */
  ensureRowVisible(sourceIndex: number): boolean;
  ensureCellVisible(cell: CellRef): boolean;
  scrollRows(offset: number): boolean;
  scrollPage(direction: ScrollPageDirection): boolean;
  /** Cuenta filas completas en el eje vertical. */
  getFullyVisibleRowCount(): number;
  isRowVisible(sourceIndex: number): boolean;
  isCellVisible(cell: CellRef): boolean;
  getRowRect(sourceIndex: number): DOMRect | null;
  getCellRect(cell: CellRef): DOMRect | null;
}

export interface GridColumnsApi<T> {
  get(columnIndex: number): ColumnModel<T>;

  getWidth(columnIndex: number): number;
  setWidth(columnIndex: number, width: number): boolean;

  getOrder(): number[];
  setOrder(columnIndices: readonly number[]): boolean;
  move(columnIndex: number, displayIndex: number): boolean;

  isVisible(columnIndex: number): boolean;
  setVisible(columnIndex: number, visible: boolean): boolean;
  /** Índices de definición en orden de presentación, sin columnas ocultas. */
  getVisibleOrder(): number[];

  autoSize(columnIndex: number, mode?: AutoSizeMode): boolean;
  /** Ajusta en conjunto todas las columnas elegibles o sólo los índices de definición indicados. */
  autoSizeAll(mode?: AutoSizeMode, columnIndices?: readonly number[]): boolean;

  getHeaderRect(columnIndex: number): DOMRect | null;
}

export interface GridStylesApi {
  /** Reevalúa las reglas de estilo de las filas montadas. */
  refresh(): void;
}

/** API de una instancia montada. Los métodos de fila usan índices de origen salvo indicación expresa. */
export interface GridApi<T> {
  readonly data: GridDataApi<T>;
  readonly view: GridViewApi;
  readonly selection: GridSelectionApi;
  readonly sorting: GridSortingApi;
  readonly navigation: GridNavigationApi;
  readonly viewport: GridViewportApi;
  readonly columns: GridColumnsApi<T>;
  readonly styles: GridStylesApi;

  /** Devuelve una función para retirar la suscripción. */
  on<K extends GridEventName>(eventName: K, handler: GridEventHandler<T, K>): () => void;
  /** Agrupa trabajo y notificaciones síncronas. Si el callback falla se conservan los cambios aplicados. */
  batch<R>(callback: () => R): R;
  focus(): void;
  destroy(): void;
}

export interface RowCheckboxState {
  checked: boolean;
}

export interface RowCheckboxActions {
  activate(modifiers?: { shiftKey?: boolean }): void;
}

export interface CheckboxInstance {
  update(state: RowCheckboxState): void;
  destroy(): void;
}

/** Marcá el control con data-kdg-extension-interactive y comunicá la activación mediante actions. */
export interface RowCheckboxViewFactory {
  create(host: HTMLElement, actions: RowCheckboxActions): CheckboxInstance;
}

export type HeaderCheckboxState = 'unchecked' | 'checked' | 'indeterminate';

export interface HeaderCheckboxActions {
  activate(): void;
}

export interface HeaderCheckboxInstance {
  update(state: HeaderCheckboxState): void;
  destroy(): void;
}

/** Marcá el control con data-kdg-extension-interactive y representá también el estado parcial. */
export interface HeaderCheckboxViewFactory {
  create(host: HTMLElement, actions: HeaderCheckboxActions): HeaderCheckboxInstance;
}

export interface SelectionCheckboxViewOptions {
  row?: RowCheckboxViewFactory;
  header?: HeaderCheckboxViewFactory;
}

export interface SelectionCheckboxColumnOptions<T> {
  /** Mantener la columna a la izquierda mientras haya espacio para desplazarse. */
  frozen?: boolean;
  header?: string;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  resizable?: boolean;
  reorderable?: boolean;
  cellClassName?: string | ((row: T) => string | undefined);
  cellStyle?: GridVisualStyle | ((row: T) => GridVisualStyle | undefined);
  headerClassName?: string;
  headerStyle?: GridVisualStyle;
  checkboxView?: SelectionCheckboxViewOptions;
}
