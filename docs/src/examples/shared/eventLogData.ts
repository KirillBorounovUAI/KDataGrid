import { createSeededRandom, pick, intBetween, floatBetween, chance, randomAlnum } from './random';

export interface EventLogRecord {
  id: number;
  code: string;
  status: 'OK' | 'Alerta' | 'Error' | 'Pendiente';
  /** 1 a 5. */
  priority: number;
  count: number;
  /** 0 a 100. */
  percent: number;
  active: boolean;
  /** `HH:MM:SS`. */
  updatedAt: string;
}

const STATUSES = ['OK', 'Alerta', 'Error', 'Pendiente'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function buildTime(rng: () => number): string {
  return `${pad2(intBetween(rng, 0, 23))}:${pad2(intBetween(rng, 0, 59))}:${pad2(intBetween(rng, 0, 59))}`;
}

/**
 * Registro de eventos de ejemplo, distinto del catálogo de productos: otras
 * columnas y otros tipos de dato (código, estado, prioridad, porcentaje, sí o
 * no, hora). Todos los valores son cortos, así que ninguna fila es alta.
 * El mismo `seed` genera siempre los mismos registros.
 */
export function generateEventLogDataset(rowCount: number, seed = 771020): EventLogRecord[] {
  const rng = createSeededRandom(seed);
  const rows: EventLogRecord[] = new Array(rowCount);

  for (let i = 0; i < rowCount; i++) {
    rows[i] = {
      id: i + 1,
      code: randomAlnum(rng, 6),
      status: pick(rng, STATUSES),
      priority: intBetween(rng, 1, 5),
      count: intBetween(rng, 0, 9999),
      percent: floatBetween(rng, 0, 100, 1),
      active: chance(rng, 0.7),
      updatedAt: buildTime(rng),
    };
  }

  return rows;
}
