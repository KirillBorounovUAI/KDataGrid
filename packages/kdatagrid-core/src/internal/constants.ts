// Contrato en ../../../../engineering/specs/11-extensions.md

export const SCROLLBAR_WIDTH_PX = 14;

export const SCROLLBAR_MIN_THUMB_PX = 24;

export const DEFAULT_MIN_ROW_HEIGHT_PX = 24;

export const EXTENSION_INTERACTIVE_ATTR = 'data-kdg-extension-interactive';

// Las entradas ESM y CJS pueden cargar copias distintas. Symbol.for comparte la clave, cada grilla conserva sus propios servicios.
export const RUN_EXTENSION_INTERACTION: unique symbol = Symbol.for('kdatagrid-core.runExtensionInteraction');

// La generación lógica cambia antes de retirar el DOM dentro de un batch.
export const EXTENSION_BINDING_GENERATION: unique symbol = Symbol.for('kdatagrid-core.extensionBindingGeneration');

// Canal privado compartido con el adaptador. Mantener la misma clave en ambos paquetes.
export const ADAPTER_PORT: unique symbol = Symbol.for('kdatagrid-core.adapterPort');
