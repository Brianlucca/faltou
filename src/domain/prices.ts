import { allPurchases } from './data';
import { priceUnit } from './money';
import { itemKey } from './normalize';
import type { Data, Item, MonthKey, Purchase, Unit } from './types';

export type PricePoint = { month: MonthKey; unitCents: number };

export type PriceChange = {
  previousCents: number;
  /** Positivo = subiu. */
  differenceCents: number;
  month: MonthKey;
};

type Product = { name: string; unit: Unit };

function inOrder(a: Purchase, b: Purchase): number {
  return a.month.localeCompare(b.month) || a.createdAt - b.createdAt;
}

/** Preços do mesmo produto na mesma unidade, do mais antigo ao mais novo. */
function pricesOf(purchases: Purchase[], { name, unit }: Product): PricePoint[] {
  const key = itemKey(name);
  const wanted = priceUnit(unit);
  const matches = (item: Item) => !!item.unitCents && priceUnit(item.unit) === wanted && itemKey(item.name) === key;
  return [...purchases].sort(inOrder).flatMap(({ month, items }) =>
    [...items]
      .sort((a, b) => a.createdAt - b.createdAt)
      .filter(matches)
      .map((item) => ({ month, unitCents: item.unitCents! })),
  );
}

/** Compara com a última compra anterior à informada; `null` sem preço ou sem histórico. */
export function priceChange(
  data: Data,
  { name, unit, unitCents }: Product & { unitCents: number | null },
  purchaseId?: string,
): PriceChange | null {
  if (!name.trim() || !unitCents) return null;
  const current = purchaseId ? data.purchases[purchaseId] : undefined;
  const earlier = allPurchases(data).filter(
    (purchase) => !current || (purchase.id !== current.id && inOrder(purchase, current) < 0),
  );
  const last = pricesOf(earlier, { name, unit }).at(-1);
  if (!last) return null;
  return { previousCents: last.unitCents, differenceCents: unitCents - last.unitCents, month: last.month };
}

/** Último preço de cada mês em que o produto foi comprado, do mais antigo ao mais novo. */
export function priceHistory(data: Data, product: Product, months = 6): PricePoint[] {
  const byMonth = new Map(pricesOf(allPurchases(data), product).map((point) => [point.month, point]));
  return [...byMonth.values()].slice(-months);
}
