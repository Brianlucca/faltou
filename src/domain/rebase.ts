import { allPurchases } from './data';
import { same } from './same';
import type { Data, MonthKey, Purchase } from './types';

const FIELDS = ['name', 'number', 'finished', 'budget', 'paid'] as const;

function rebasePurchase(local: Purchase, base: Purchase, remote: Purchase): Purchase {
  const next: Record<string, unknown> = { ...local };
  for (const field of FIELDS) {
    if (!same(local[field], base[field])) continue;
    if (remote[field] === undefined) delete next[field];
    else next[field] = remote[field];
  }
  const before = new Map(base.items.map((item) => [item.id, item]));
  const theirs = new Map(remote.items.map((item) => [item.id, item]));
  next.items = local.items.map((item) => (same(item, before.get(item.id)) ? (theirs.get(item.id) ?? item) : item));
  return next as Purchase;
}

export function rebase(local: Data, base: Data, remote: Data, months: MonthKey[]): Data {
  const purchases = { ...local.purchases };
  for (const purchase of allPurchases(local)) {
    const before = base.purchases[purchase.id];
    const theirs = remote.purchases[purchase.id];
    if (before && theirs) purchases[purchase.id] = rebasePurchase(purchase, before, theirs);
  }

  const dismissed = { ...local.dismissed };
  for (const month of months) {
    const mine = local.dismissed?.[month];
    if (mine && same(mine, base.dismissed?.[month] ?? [])) dismissed[month] = remote.dismissed?.[month] ?? [];
  }

  return { ...local, purchases, ...(local.dismissed && { dismissed }) };
}
