import { itemKeys } from './equivalence';
import { addEntry, listEntries } from './list';
import { findMissing } from './missing';
import type { Data, MonthKey } from './types';

export function usualItems(data: Data, month: MonthKey): string[] {
  const { canon } = itemKeys(data);
  const listed = new Set(listEntries(data).map((entry) => canon(entry.id)));
  return findMissing(data, month)
    .items.filter((item) => !listed.has(item.key))
    .map((item) => item.name);
}

export function addUsualItems(data: Data, month: MonthKey, now = Date.now()): Data {
  return usualItems(data, month).reduce((next, name) => addEntry(next, name, now), data);
}

const NUDGE_ABOVE = 5;

export function nudgeDue(missingCount: number, itemCount: number): boolean {
  return missingCount > 0 && itemCount > NUDGE_ABOVE;
}
