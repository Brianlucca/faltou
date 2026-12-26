import { PLAIN_KEYS, type ItemKeys } from './equivalence';
import { lineCents, pricedQuantity, priceUnit, totalCents } from './money';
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

function group(items: Item[], keys: ItemKeys): Map<string, ComparedItem> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = `${keys.of(item.name)}|${priceUnit(item.unit)}`;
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
    unit: priceUnit(unit),
    quantityMilli: Math.round(entries.reduce((sum, item) => sum + quantityOf(item), 0) * 1000),
    averageCents: priced.length ? Math.round(pricedTotal / pricedSum) : null,
  };
}

export function compareItems(itemsA: Item[], itemsB: Item[], keys = PLAIN_KEYS): Comparison {
  const a = group(itemsA, keys);
  const b = group(itemsB, keys);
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
