/** Lecturas de sensores sin un código propio: dos filas pueden ser iguales. */
export interface Reading {
  sensor: string;
  value: number;
  time: string;
}

export const readings: Reading[] = [
  { sensor: 'Norte', value: 21.4, time: '08:00' },
  { sensor: 'Sur', value: 19.8, time: '08:00' },
  { sensor: 'Este', value: 23.1, time: '08:00' },
  { sensor: 'Oeste', value: 18.2, time: '08:00' },
  { sensor: 'Norte', value: 22.0, time: '09:00' },
  { sensor: 'Sur', value: 20.5, time: '09:00' },
  { sensor: 'Este', value: 24.6, time: '09:00' },
  { sensor: 'Oeste', value: 18.2, time: '09:00' },
  { sensor: 'Norte', value: 22.9, time: '10:00' },
  { sensor: 'Sur', value: 21.1, time: '10:00' },
];

/** Otro conjunto de lecturas, sin relación con el anterior. */
export const otherReadings: Reading[] = [
  { sensor: 'Galpón 1', value: 15.2, time: '11:00' },
  { sensor: 'Galpón 2', value: 16.8, time: '11:00' },
  { sensor: 'Galpón 3', value: 14.9, time: '11:00' },
  { sensor: 'Galpón 1', value: 15.6, time: '12:00' },
  { sensor: 'Galpón 2', value: 17.3, time: '12:00' },
];

export const describeReading = (row: Reading): string => `${row.sensor} ${row.time} (${row.value})`;
