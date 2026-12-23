import { allPurchases } from '../domain/data';
import { itemKey } from '../domain/normalize';
import type { Data, Item, Unit } from '../domain/types';
import { priceUnit } from './format';

const LIMIT = 8;

function plain(text: string): string {
  return text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function history(data: Data): { item: Item; count: number }[] {
  const byKey = new Map<string, { item: Item; count: number }>();
  const items = allPurchases(data).flatMap((purchase) => purchase.items);
  for (const item of items.sort((a, b) => a.createdAt - b.createdAt)) {
    const key = itemKey(item.name);
    byKey.set(key, { item, count: (byKey.get(key)?.count ?? 0) + 1 });
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count || b.item.createdAt - a.item.createdAt);
}

export function suggest(data: Data, typed: string): Item[] {
  const query = plain(typed);
  return history(data)
    .map(({ item }) => item)
    .filter((item) => plain(item.name).includes(query) && plain(item.name) !== query)
    .slice(0, LIMIT);
}

export function lastPrice(data: Data, name: string, unit: Unit): number | null {
  if (!name.trim()) return null;
  const key = itemKey(name);
  const match = history(data).find(({ item }) => itemKey(item.name) === key)?.item;
  return match && priceUnit(match.unit) === priceUnit(unit) ? match.unitCents : null;
}
