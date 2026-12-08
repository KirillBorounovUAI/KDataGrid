// Contrato en ../../../../engineering/specs/02-data-and-sorting.md

import type { Dataset } from '../types';

function isDataset<T>(value: Dataset<T> | readonly T[]): value is Dataset<T> {
  return typeof (value as Dataset<T>).getRow === 'function';
}

export function toDataset<T>(input: Dataset<T> | readonly T[]): Dataset<T> {
  if (isDataset(input)) return input;
  const rows = input;
  return {
    rowCount: rows.length,
    getRow: (sourceIndex: number) => rows[sourceIndex],
  };
}
