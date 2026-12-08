import type { EventLogRecord } from './eventLogData';

const STATUS_LABEL: Record<EventLogRecord['status'], string> = {
  OK: '✓ OK',
  Alerta: '⚠ Alerta',
  Error: '✕ Error',
  Pendiente: '… Pendiente',
};

/**
 * Las ocho columnas del registro de eventos: otro tipo de fila, con otras
 * columnas, para mostrar una grilla distinta sobre otros datos.
 */
export const eventLogColumns = [
  {
    header: 'ID',
    width: 60,
    minWidth: 50,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.id,
    displayFormatter: (value: unknown) => String(value),
  },
  {
    header: 'Código',
    width: 90,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.code,
  },
  {
    header: 'Estado',
    width: 100,
    minWidth: 80,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.status,
    displayFormatter: (value: unknown) => STATUS_LABEL[value as EventLogRecord['status']],
  },
  {
    header: 'Prioridad',
    width: 90,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.priority,
  },
  {
    header: 'Cantidad',
    width: 90,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.count,
  },
  {
    header: 'Porcentaje',
    width: 100,
    minWidth: 80,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.percent,
    displayFormatter: (value: unknown) => (typeof value === 'number' ? `${value.toFixed(1)}%` : ''),
  },
  {
    header: 'Activo',
    width: 80,
    minWidth: 70,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.active,
    displayFormatter: (value: unknown) => (value ? 'Sí' : 'No'),
  },
  {
    header: 'Actualizado',
    width: 100,
    minWidth: 80,
    wrapMode: 'none' as const,
    valueAccessor: (row: EventLogRecord) => row.updatedAt,
  },
];
