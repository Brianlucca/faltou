import { lineCents, pricedQuantity, totalCents } from './money';
import { itemKey } from './normalize';
import type { Item, Unit } from './types';

export type ComparedItem = {
  name: string;
  unit: Unit;
  quantityMilli: number;
  averageCents: number | null;
};

export type Comparison = {
  totalA: number;
  totalB: number;
  differenceCents: number;
  percent: number | null;
  onlyA: ComparedItem[];
  onlyB: ComparedItem[];
  both: { a: ComparedItem; b: ComparedItem }[];
};

const BASE_UNITS: Partial<Record<Unit, Unit>> = { g: 'kg', mL: 'L' };

function group(items: Item[]): Map<string, ComparedItem> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = `${itemKey(item.name)}|${BASE_UNITS[item.unit] ?? item.unit}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return new Map([...groups].map(([key, entries]) => [key, summarize(entries)]));
}

function summarize(entries: Item[]): ComparedItem {
  const quantityOf = (item: Item) => pricedQuantity(item.quantityMilli, item.unit);
  const priced = entries.filter((item) => item.unitCents !== null);
  const pricedTotal = priced.reduce((sum, item) => sum + lineCents(item), 0);
  const pricedSum = priced.reduce((sum, item) => sum + quantityOf(item), 0);
  const { name, unit } = entries[entries.length - 1];

  return {
    name,
    unit: BASE_UNITS[unit] ?? unit,
    quantityMilli: Math.round(entries.reduce((sum, item) => sum + quantityOf(item), 0) * 1000),
    averageCents: priced.length ? Math.round(pricedTotal / pricedSum) : null,
  };
}

export function compareItems(itemsA: Item[], itemsB: Item[]): Comparison {
  const a = group(itemsA);
  const b = group(itemsB);
  const totalA = totalCents(itemsA);
  const totalB = totalCents(itemsB);
  const differenceCents = totalB - totalA;

  return {
    totalA,
    totalB,
    differenceCents,
    percent: totalA === 0 ? null : (differenceCents / totalA) * 100,
    onlyA: [...a].filter(([key]) => !b.has(key)).map(([, item]) => item),
    onlyB: [...b].filter(([key]) => !a.has(key)).map(([, item]) => item),
    both: [...a].filter(([key]) => b.has(key)).map(([key, item]) => ({ a: item, b: b.get(key)! })),
  };
}
