import { monthItems, monthsOf } from './data';
import { itemKey } from './normalize';
import type { Data, Item, MonthKey } from './types';

const WINDOW_SIZE = 3;

export type MissingItem = Pick<Item, 'name' | 'quantityMilli' | 'unit' | 'unitCents'> & {
  key: string;
  frequency: number;
};

export type Missing = {
  items: MissingItem[];
  monthsUsed: MonthKey[];
};

function windowBefore(data: Data, target: MonthKey): MonthKey[] {
  return monthsOf(data)
    .filter((key) => key < target && monthItems(data, key).length > 0)
    .reverse()
    .slice(0, WINDOW_SIZE);
}

function latestByKey(items: Item[]): Map<string, Item> {
  const sorted = [...items].sort((a, b) => a.createdAt - b.createdAt);
  return new Map(sorted.map((item) => [itemKey(item.name), item]));
}

export function findMissing(data: Data, target: MonthKey): Missing {
  const monthsUsed = windowBefore(data, target);
  const habits = new Map<string, MissingItem>();
  const last = monthsUsed[0];
  const recent = new Set(last ? monthItems(data, last).map((item) => itemKey(item.name)) : []);

  for (const month of monthsUsed) {
    for (const [key, { name, quantityMilli, unit, unitCents }] of latestByKey(monthItems(data, month))) {
      const known = habits.get(key);
      if (known) known.frequency += 1;
      else habits.set(key, { key, name, quantityMilli, unit, unitCents, frequency: 1 });
    }
  }

  const excluded = new Set([
    ...monthItems(data, target).map((item) => itemKey(item.name)),
    ...(data.dismissed?.[target] ?? []),
  ]);
  const minimum = Math.min(2, monthsUsed.length);
  const items = [...habits.values()]
    .filter((habit) => (habit.frequency >= minimum || recent.has(habit.key)) && !excluded.has(habit.key))
    .sort((a, b) => b.frequency - a.frequency || a.name.localeCompare(b.name, 'pt-BR'));

  return { items, monthsUsed };
}
