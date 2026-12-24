import { allPurchases } from '@/domain/data';
import { listEntries } from '@/domain/list';
import { itemKey } from '@/domain/normalize';
import type { Data, Item, ItemDraft, Unit } from '@/domain/types';
import { priceUnit } from '@/shared/lib/format';
import { EMPTY_DRAFT } from './useItemDraft';

const LIMIT = 8;
const PENDING_LIMIT = 4;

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

type Suggestion = ItemDraft & { id: string };

function neverBought(data: Data, bought: Item[]): Suggestion[] {
  const known = new Set(bought.map((item) => itemKey(item.name)));
  return listEntries(data)
    .filter((entry) => !entry.done && !known.has(entry.id))
    .map(({ id, name }) => ({ ...EMPTY_DRAFT, id, name }));
}

export function suggest(data: Data, typed: string): Suggestion[] {
  const query = plain(typed);
  const bought = history(data).map(({ item }) => item);
  const matches = (item: { name: string }) => plain(item.name).includes(query) && plain(item.name) !== query;
  const pending = neverBought(data, bought).filter(matches).slice(0, PENDING_LIMIT);
  return [...pending, ...bought.filter(matches)].slice(0, LIMIT);
}

export function lastPrice(data: Data, name: string, unit: Unit): number | null {
  if (!name.trim()) return null;
  const key = itemKey(name);
  const match = history(data).find(({ item }) => itemKey(item.name) === key)?.item;
  return match && priceUnit(match.unit) === priceUnit(unit) ? match.unitCents : null;
}
