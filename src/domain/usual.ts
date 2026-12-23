import { addEntry, listEntries } from './list';
import { findMissing } from './missing';
import { itemKey } from './normalize';
import type { Data, MonthKey } from './types';

/** Itens de costume que ainda não estão na lista nem foram comprados no mês. */
export function usualItems(data: Data, month: MonthKey): string[] {
  const listed = new Set(listEntries(data).map((entry) => entry.id));
  return findMissing(data, month)
    .items.filter((item) => !listed.has(itemKey(item.name)))
    .map((item) => item.name);
}

export function addUsualItems(data: Data, month: MonthKey, now = Date.now()): Data {
  return usualItems(data, month).reduce((next, name) => addEntry(next, name, now), data);
}
