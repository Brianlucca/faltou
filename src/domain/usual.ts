import { monthsOf, purchasesOf } from './data';
import { addEntry, listEntries } from './list';
import { findMissing } from './missing';
import { itemKey } from './normalize';
import type { Data, MonthKey } from './types';

export function usualItems(data: Data, month: MonthKey): string[] {
  const listed = new Set(listEntries(data).map((entry) => entry.id));
  return findMissing(data, month)
    .items.filter((item) => !listed.has(itemKey(item.name)))
    .map((item) => item.name);
}

export function addUsualItems(data: Data, month: MonthKey, now = Date.now()): Data {
  return usualItems(data, month).reduce((next, name) => addEntry(next, name, now), data);
}

const LATEST_NUDGE = 15;
const EARLIEST_NUDGE = 3;

export function nudgeAt(data: Data, month: MonthKey): number {
  const sizes = monthsOf(data)
    .filter((key) => key < month)
    .flatMap((key) => purchasesOf(data, key))
    .map((purchase) => purchase.items.length)
    .filter((size) => size > 0)
    .slice(-6)
    .sort((a, b) => a - b);
  if (!sizes.length) return LATEST_NUDGE;
  const typical = sizes[Math.floor(sizes.length / 2)]!;
  return Math.min(LATEST_NUDGE, Math.max(EARLIEST_NUDGE, Math.ceil(typical * 0.7)));
}
