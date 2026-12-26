import { allPurchases } from './data';
import { answeredPairs, itemKeys } from './equivalence';
import { priceUnit } from './money';
import { itemKey, sizeKey } from './normalize';
import type { Data, Item, MonthKey, Purchase, Unit } from './types';

export type PricePoint = { month: MonthKey; unitCents: number };

export type PriceChange = {
  previousCents: number;
  differenceCents: number;
  month: MonthKey;
};

type Product = { name: string; unit: Unit };

export type ProductName = { key: string; name: string };

export type ProductPrices = Product & { key: string; variant: string; names: ProductName[]; joined: ProductName[]; points: PricePoint[]; lastMonth?: MonthKey };

export type PriceVariation = { differenceCents: number; since: MonthKey };

export const HISTORY_MONTHS = 6;

export const COUNTED: Unit[] = ['un', 'pct', 'cx', 'dz'];

function inOrder(a: Purchase, b: Purchase): number {
  return a.month.localeCompare(b.month) || a.createdAt - b.createdAt;
}

type ProductOf = (name: string, unit: Unit) => string;

function pricesOf(purchases: Purchase[], { name, unit }: Product, productOf: ProductOf): PricePoint[] {
  const wanted = productOf(name, unit);
  const matches = (item: Item) => !!item.unitCents && productOf(item.name, item.unit) === wanted;
  return [...purchases].sort(inOrder).flatMap(({ month, items }) =>
    [...items]
      .sort((a, b) => a.createdAt - b.createdAt)
      .filter(matches)
      .map((item) => ({ month, unitCents: item.unitCents! })),
  );
}

function earlierThan(data: Data, purchaseId?: string): Purchase[] {
  const current = purchaseId ? data.purchases[purchaseId] : undefined;
  return allPurchases(data)
    .filter((purchase) => !current || purchase.month < current.month)
    .sort(inOrder);
}

function changeFrom(last: PricePoint | undefined, unitCents: number): PriceChange | null {
  if (!last) return null;
  return { previousCents: last.unitCents, differenceCents: unitCents - last.unitCents, month: last.month };
}

export function priceChange(
  data: Data,
  { name, unit, unitCents }: Product & { unitCents: number | null },
  purchaseId?: string,
): PriceChange | null {
  if (!name.trim() || !unitCents) return null;
  const last = pricesOf(earlierThan(data, purchaseId), { name, unit }, productFinder(data)).at(-1);
  return changeFrom(last, unitCents);
}

export function priceChanges(data: Data, purchaseId: string): Map<string, PriceChange> {
  const productOf = productFinder(data);
  const last = new Map<string, PricePoint>();
  for (const { month, items } of earlierThan(data, purchaseId)) {
    for (const { name, unit, unitCents } of [...items].sort((a, b) => a.createdAt - b.createdAt)) {
      if (unitCents) last.set(productOf(name, unit), { month, unitCents });
    }
  }
  const changes = new Map<string, PriceChange>();
  for (const { id, name, unit, unitCents } of data.purchases[purchaseId]?.items ?? []) {
    const change = unitCents ? changeFrom(last.get(productOf(name, unit)), unitCents) : null;
    if (change) changes.set(id, change);
  }
  return changes;
}

export function priceHistory(data: Data, product: Product, months = HISTORY_MONTHS): PricePoint[] {
  const points = pricesOf(allPurchases(data), product, productFinder(data));
  const byMonth = new Map(points.map((point) => [point.month, point]));
  return [...byMonth.values()].slice(-months);
}

type Gathered = { unit: Unit; variant: string; names: Map<string, string>; byMonth: Map<MonthKey, number> };

type Entry = { month: MonthKey; name: string; unitCents: number; per: Unit; group: string; size: string };

function sizeFor(name: string, per: Unit): string {
  return COUNTED.includes(per) ? sizeKey(name) : '';
}

function entries(data: Data, keys: ReturnType<typeof itemKeys>): Entry[] {
  return allPurchases(data)
    .sort(inOrder)
    .flatMap(({ month, items }) =>
      [...items]
        .sort((a, b) => a.createdAt - b.createdAt)
        .map(({ name, unit, unitCents }) => {
          const per = priceUnit(unit);
          const group = keys.of(name);
          const size = sizeFor(name, per);
          return { month, name, unitCents: unitCents ?? 0, per, group, size };
        }),
    );
}

function sizesByGroup(items: Entry[]): Map<string, Set<string>> {
  const sizes = new Map<string, Set<string>>();
  for (const { group, per, size } of items) {
    const key = `${group}|${per}`;
    const known = sizes.get(key) ?? new Set<string>();
    sizes.set(key, size ? known.add(size) : known);
  }
  return sizes;
}

function sizeFinder(items: Entry[], keys: ReturnType<typeof itemKeys>) {
  const sizes = sizesByGroup(items.filter((item) => item.unitCents));
  return (group: string, per: Unit, size: string): string => {
    const known = sizes.get(`${group}|${per}`);
    const inherits = !size && known?.size === 1 && keys.members(group).length > 1;
    return inherits ? [...known][0]! : size;
  };
}

function productFinder(data: Data): ProductOf {
  const keys = itemKeys(data);
  const sizeIn = sizeFinder(entries(data, keys), keys);
  return (name, unit) => {
    const per = priceUnit(unit);
    const group = keys.of(name);
    return `${group}|${per}|${sizeIn(group, per, sizeFor(name, per))}`;
  };
}

export function sizeOfItem(data: Data, name: string, unit: Unit): string {
  return productFinder(data)(name, unit).split('|')[2]!;
}

export type Cheaper = { key: string; name: string; unit: Unit; differenceCents: number; market?: string; here?: boolean };

type Offer = { name: string; unit: Unit; unitCents: number; market?: string };

function productKey(productOf: ProductOf, name: string, unit: Unit): string {
  return productOf(name, unit).replace(/\|$/, '');
}

function lowestOffers(purchases: Purchase[], productOf: ProductOf): Map<string, Offer> {
  const offers = new Map<string, Offer>();
  for (const { name: market, items } of purchases) {
    for (const { name, unit, unitCents } of items) {
      if (!unitCents) continue;
      const key = productKey(productOf, name, unit);
      const best = offers.get(key);
      if (!best || unitCents < best.unitCents) offers.set(key, { name, unit: priceUnit(unit), unitCents, market });
    }
  }
  return offers;
}

function offersElsewhere(data: Data, { id, month }: Purchase, productOf: ProductOf): Map<string, Offer> {
  const others = allPurchases(data)
    .filter((other) => other.month === month && other.id !== id)
    .sort(inOrder);
  return lowestOffers(others, productOf);
}

function cheaperOffer(key: string, paid: Offer, other: Offer | undefined, ownMarket?: string): Cheaper | undefined {
  if (!other || other.unitCents >= paid.unitCents) return undefined;
  const market = other.market === ownMarket ? undefined : other.market;
  return { key, name: paid.name, unit: paid.unit, differenceCents: paid.unitCents - other.unitCents, market };
}

export function cheaperElsewhere(data: Data, purchaseId: string): Cheaper[] {
  const purchase = data.purchases[purchaseId];
  if (!purchase) return [];
  const productOf = productFinder(data);
  const elsewhere = offersElsewhere(data, purchase, productOf);
  return [...lowestOffers([purchase], productOf)]
    .flatMap(([key, paid]) => cheaperOffer(key, paid, elsewhere.get(key), purchase.name) ?? [])
    .sort((a, b) => b.differenceCents - a.differenceCents);
}

export function cheaperByItem(data: Data, purchaseId: string): Map<string, Cheaper> {
  const found = new Map<string, Cheaper>();
  const purchase = data.purchases[purchaseId];
  if (!purchase) return found;
  const productOf = productFinder(data);
  const elsewhere = offersElsewhere(data, purchase, productOf);
  for (const { id, name, unit, unitCents } of purchase.items) {
    if (!unitCents) continue;
    const key = productKey(productOf, name, unit);
    const paid = { name, unit: priceUnit(unit), unitCents };
    const cheaper = cheaperOffer(key, paid, elsewhere.get(key), purchase.name);
    if (cheaper) found.set(id, cheaper);
    const other = elsewhere.get(key);
    if (other && other.unitCents > paid.unitCents) {
      const market = other.market === purchase.name ? undefined : other.market;
      const differenceCents = other.unitCents - paid.unitCents;
      found.set(id, { key, name, unit: paid.unit, differenceCents, market, here: true });
    }
  }
  return found;
}

export function cheaperInLastMonth(data: Data, { key, points }: ProductPrices): Cheaper | undefined {
  const month = points.at(-1)?.month;
  const productOf = productFinder(data);
  const [priciest] = allPurchases(data)
    .filter((purchase) => purchase.month === month)
    .flatMap((purchase) => {
      const offer = lowestOffers([purchase], productOf).get(key);
      return offer ? [{ id: purchase.id, unitCents: offer.unitCents }] : [];
    })
    .sort((a, b) => b.unitCents - a.unitCents);
  return priciest && cheaperElsewhere(data, priciest.id).find((cheaper) => cheaper.key === key);
}

function gather(data: Data): { products: Map<string, Gathered>; lastMonths: Map<string, MonthKey> } {
  const keys = itemKeys(data);
  const items = entries(data, keys);
  const sizeIn = sizeFinder(items, keys);
  const products = new Map<string, Gathered>();
  const lastMonths = new Map<string, MonthKey>();
  for (const { month, name, unitCents, per, group, size } of items) {
    const variant = [per, sizeIn(group, per, size)].filter(Boolean).join('|');
    const key = `${group}|${variant}`;
    lastMonths.set(key, month);
    if (!unitCents) continue;
    const product = products.get(key) ?? { unit: per, variant, names: new Map(), byMonth: new Map() };
    const own = itemKey(name);
    product.names.delete(own);
    product.names.set(own, name);
    product.byMonth.set(month, unitCents);
    products.set(key, product);
  }
  return { products, lastMonths };
}

export function latestNames(data: Data): Map<string, string> {
  const items = allPurchases(data)
    .sort(inOrder)
    .flatMap((purchase) => [...purchase.items].sort((a, b) => a.createdAt - b.createdAt));
  return new Map(items.map((item) => [itemKey(item.name), item.name]));
}

function othersFinder(data: Data): (own: string) => ProductName[] {
  const { members } = itemKeys(data);
  const known = latestNames(data);
  return (own) =>
    members(own)
      .filter((key) => key !== own)
      .map((key) => ({ key, name: known.get(key) ?? key }));
}

export function joinedNames(data: Data, key: string): ProductName[] {
  return othersFinder(data)(key);
}

export function priceProducts(data: Data): ProductPrices[] {
  const othersOf = othersFinder(data);
  const { products, lastMonths } = gather(data);
  return [...products]
    .map(([key, { unit, variant, names, byMonth }]) => {
      const latestFirst = [...names].reverse().map(([own, name]) => ({ key: own, name }));
      return {
        key,
        unit,
        variant,
        name: latestFirst[0]!.name,
        names: latestFirst,
        joined: othersOf(latestFirst[0]!.key),
        points: [...byMonth].map(([month, unitCents]) => ({ month, unitCents })),
        lastMonth: lastMonths.get(key),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function unpricedProducts(data: Data, products: ProductPrices[]): ProductPrices[] {
  const { canon, members } = itemKeys(data);
  const known = latestNames(data);
  const shown = new Set(products.flatMap((product) => product.names.map(({ key }) => key)));
  const joined = answeredPairs(data).filter((pair) => pair.same && canon(pair.a) === canon(pair.b));
  return [...new Set(joined.map((pair) => canon(pair.a)))]
    .filter((group) => !members(group).some((key) => shown.has(key)))
    .map((group) => {
      const names = members(group).map((key) => ({ key, name: known.get(key) ?? key }));
      return { key: group, unit: 'un', variant: '', name: names[0]!.name, names, joined: names.slice(1), points: [] };
    });
}

export function openedProduct(listed: ProductPrices[], opened: ProductPrices): ProductPrices | undefined {
  const key = opened.names[0]!.key;
  const unpriced = !opened.points.length;
  const rows = listed.filter(({ unit, names, joined }) => {
    if (!unpriced && unit !== opened.unit) return false;
    return (unpriced ? [...names, ...joined] : names).some((name) => name.key === key);
  });
  const found = rows.find(({ variant }) => variant === opened.variant) ?? rows[0];
  return found ?? (unpriced ? { ...opened, joined: [] } : undefined);
}

export function variationAt(points: PricePoint[], index = points.length - 1): PriceVariation | null {
  const previous = points[index - 1];
  if (!previous) return null;
  return { differenceCents: points[index].unitCents - previous.unitCents, since: previous.month };
}
