import { allPurchases, monthItems } from './data';
import { itemKeys, markedDifferent, pairId } from './equivalence';
import { findMissing, type MissingItem } from './missing';
import { priceUnit } from './money';
import { itemKey, measureKey, sizeKey, sizeText } from './normalize';
import { COUNTED, type ProductPrices } from './prices';
import type { Data, Item, MonthKey, Unit } from './types';

type Priced = { key: string; name: string; unit: Unit; unitCents: number | null; month: MonthKey };

export type Candidate = Priced & { lastMonth: MonthKey };

export type Blocked = 'unit' | 'size' | 'nosize';

export type Choice = Candidate & { blocked?: Blocked; separated?: boolean; similar?: boolean; together?: boolean };

export type Row = { unit: Unit; size: string };

export type Suggestion = { id: string; first: Candidate; second: Candidate; together: boolean };

const IGNORED = ['de', 'da', 'do', 'com', 'para', 'e'];
const VARIANTS = ['integral', 'desnatado', 'zero', 'light', 'diet', 'po', 'condensado', 'sem'];
const SHORT_FORMS: Record<string, string> = { sc: 'saco' };

type Bought = { purchaseId: string; unit: Unit; unitCents: number };

type Product = {
  latest: Priced;
  words: string[];
  sizes: Set<string>;
  units: Set<Unit>;
  bySize: Map<string, Priced>;
  lastMonth: MonthKey;
  lastBySize: Map<string, MonthKey>;
  bought: Bought[];
  purchases: Set<string>;
};

function sizeOf(name: string): string {
  const numbers = sizeText(name).match(/\d+(?:[.,]\d+)?/g) ?? [];
  if (!numbers.length) return '';
  return `${measureKey(name)}#${numbers.map((number) => number.replace(',', '.')).sort().join(' ')}`;
}

function sizesClash(a: Set<string>, b: Set<string>): boolean {
  const [left, right] = [a, b].map((sizes) => [...sizes].filter(Boolean).sort().join());
  return !!left && !!right && left !== right;
}

function register(products: Map<string, Product>, item: Item, month: MonthKey, purchaseId: string): void {
  const key = itemKey(item.name);
  const unit = priceUnit(item.unit);
  const known = products.get(key);
  const product: Product = known ?? {
    latest: { key, name: item.name, unit, unitCents: null, month },
    words: key.split(' ').filter((word) => !IGNORED.includes(word)),
    sizes: new Set(),
    units: new Set(),
    bySize: new Map(),
    lastMonth: month,
    lastBySize: new Map(),
    bought: [],
    purchases: new Set(),
  };
  const priced = !!item.unitCents;
  if (priced || !product.latest.unitCents) {
    product.latest = { key, name: item.name, unit, unitCents: priced ? item.unitCents : null, month };
  }
  product.sizes.add(sizeOf(item.name));
  product.units.add(unit);
  const size = sizeKey(item.name);
  const sized = `${unit}|${size}`;
  product.lastMonth = month;
  product.purchases.add(purchaseId);
  if (size) product.lastBySize.set(sized, month);
  if (size && (priced || !product.bySize.get(sized)?.unitCents)) {
    product.bySize.set(sized, { key, name: item.name, unit, unitCents: priced ? item.unitCents : null, month });
  }
  if (priced) product.bought.push({ purchaseId, unit, unitCents: item.unitCents! });
  products.set(key, product);
}

function productsOf(data: Data): Product[] {
  const products = new Map<string, Product>();
  const purchases = allPurchases(data).sort((a, b) => a.month.localeCompare(b.month) || a.createdAt - b.createdAt);
  for (const { id, month, items } of purchases) {
    for (const item of [...items].sort((a, b) => a.createdAt - b.createdAt)) register(products, item, month, id);
  }
  return [...products.values()].sort((a, b) => a.latest.name.localeCompare(b.latest.name, 'pt-BR'));
}

export function latestByName(data: Data): Map<string, Candidate> {
  return new Map(productsOf(data).map(({ latest, lastMonth }) => [latest.key, { ...latest, lastMonth }]));
}

function abbreviates(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short === long || (short.length >= 3 && long.startsWith(short)) || SHORT_FORMS[short] === long;
}

function aligned(short: string[], long: string[]): boolean {
  const anyIdentical = short.some((word, index) => word === long[index]);
  return short.every((word, index) => abbreviates(word, long[index]!) && (word.length >= 3 || word === long[index] || anyIdentical));
}

function alike(a: string[], b: string[]): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length === 1) return short[0] === long[0];
  if (!short.length || !abbreviates(short[0]!, long[0]!)) return false;
  return short.every((word) => long.includes(word)) || aligned(short, long);
}

function variantsOf(words: string[]): string {
  const has = (variant: string) => words.some((word) => word === variant || (word.length >= 3 && variant.startsWith(word)));
  return VARIANTS.filter(has).join(' ');
}

function paidApart(a: Product, b: Product): boolean {
  return a.bought.some((one) =>
    b.bought.some(
      (other) => one.purchaseId === other.purchaseId && one.unit === other.unit && one.unitCents !== other.unitCents,
    ),
  );
}

function compatible(a: Product, b: Product, anyUnit: boolean): boolean {
  return (
    alike(a.words, b.words) &&
    variantsOf(a.words) === variantsOf(b.words) &&
    !sizesClash(a.sizes, b.sizes) &&
    (anyUnit || [...a.units].some((unit) => b.units.has(unit))) &&
    !paidApart(a, b)
  );
}

function preferred(a: Priced, b: Priced): Priced {
  if (!a.unitCents !== !b.unitCents) return a.unitCents ? a : b;
  return b.month > a.month ? b : a;
}

function mergeGroup(a: Product, b: Product): Product {
  const bySize = new Map(a.bySize);
  for (const [sized, priced] of b.bySize) {
    const known = bySize.get(sized);
    bySize.set(sized, known ? preferred(known, priced) : priced);
  }
  const lastBySize = new Map(a.lastBySize);
  for (const [sized, month] of b.lastBySize) {
    if (!lastBySize.has(sized) || month > lastBySize.get(sized)!) lastBySize.set(sized, month);
  }
  return {
    ...a,
    lastMonth: b.lastMonth > a.lastMonth ? b.lastMonth : a.lastMonth,
    lastBySize,
    latest: preferred(a.latest, b.latest),
    units: new Set([...a.units, ...b.units]),
    bySize,
    purchases: new Set([...a.purchases, ...b.purchases]),
  };
}

function sizesIn(product: Product, unit: Unit): string[] {
  return [...product.bySize.keys()].filter((sized) => sized.startsWith(`${unit}|`)).map((sized) => sized.slice(unit.length + 1));
}

function blockedBy(own: Product, other: Product, { unit, size }: Row): Blocked | undefined {
  if (!other.units.has(unit)) return 'unit';
  if (!COUNTED.includes(unit)) return;
  const [mine, theirs] = [sizesIn(own, unit), sizesIn(other, unit)];
  if (!theirs.length) return !size || mine.length === 1 ? undefined : 'nosize';
  if (size) return theirs.includes(size) ? undefined : 'size';
  return new Set([...mine, ...theirs]).size === 1 ? undefined : 'size';
}

function choiceFor(own: Product, other: Product, row?: Row): Choice {
  if (!row) return { ...other.latest, lastMonth: other.lastMonth };
  const sized = `${row.unit}|${row.size}`;
  const shown = other.bySize.get(sized) ?? other.latest;
  const lastMonth = other.lastBySize.get(sized) ?? other.lastMonth;
  return { ...shown, lastMonth, blocked: blockedBy(own, other, row) };
}

function rank({ separated, blocked }: Choice): number {
  return (blocked ? 2 : 0) + (separated ? 0 : 1);
}

export function sortChoices(choices: Choice[]): Choice[] {
  return [...choices].sort((a, b) => rank(a) - rank(b));
}

export function sameChoices(data: Data): (key: string, row?: Row) => Choice[] {
  const { canon } = itemKeys(data);
  const different = markedDifferent(data);
  const groups = new Map<string, Product>();
  for (const product of productsOf(data)) {
    const group = canon(product.latest.key);
    const known = groups.get(group);
    groups.set(group, known ? mergeGroup(known, product) : product);
  }

  const suggestions = suggestPairs(data, { anyUnit: true });
  const similarTo = (group: string): Set<string> =>
    new Set(
      suggestions.flatMap(({ first, second }) => {
        const [a, b] = [canon(first.key), canon(second.key)];
        if (a === group) return [b];
        return b === group ? [a] : [];
      }),
    );

  return (key, row) => {
    const own = groups.get(canon(key));
    if (!own) return [];
    const similar = similarTo(canon(key));
    return [...groups.values()]
      .filter((other) => other !== own)
      .map((other) => ({
        ...choiceFor(own, other, row),
        separated: different(key, other.latest.key),
        similar: similar.has(canon(other.latest.key)),
        together: [...other.purchases].some((id) => own.purchases.has(id)),
      }));
  };
}

export function otherRows(products: ProductPrices[], open: ProductPrices): Choice[] {
  const own = new Set(open.names.map(({ key }) => key));
  return products
    .filter((row) => row.key !== open.key && row.names.some(({ key }) => own.has(key)))
    .map(({ key, name, unit, variant, points, lastMonth }) => ({
      key,
      name,
      unit,
      unitCents: points.at(-1)!.unitCents,
      month: points.at(-1)!.month,
      lastMonth: lastMonth ?? points.at(-1)!.month,
      blocked: unit !== open.unit ? 'unit' : variant.includes('|') ? 'size' : 'nosize',
    }));
}

export function suggestPairs(data: Data, { anyUnit = false } = {}): Suggestion[] {
  const { canon } = itemKeys(data);
  const different = markedDifferent(data);
  const answered = (id: string) => !!data.pairs?.[id] && !data.pairs[id].deleted;
  const products = productsOf(data);
  const found = new Map<string, Suggestion>();

  products.forEach((a, index) => {
    for (const b of products.slice(index + 1)) {
      const [left, right] = [a.latest.key, b.latest.key];
      const groups = pairId(canon(left), canon(right));
      if (canon(left) === canon(right) || found.has(groups) || !compatible(a, b, anyUnit)) continue;
      const id = pairId(left, right);
      if (answered(id) || different(left, right)) continue;
      const first = { ...a.latest, lastMonth: a.lastMonth };
      const together = [...a.purchases].some((purchase) => b.purchases.has(purchase));
      found.set(groups, { id, first, second: { ...b.latest, lastMonth: b.lastMonth }, together });
    }
  });
  return [...found.values()];
}

export type SimilarBought = { suggestion: Suggestion; name: string };

export function similarBought(
  data: Data,
  month: MonthKey,
  missing: MissingItem[] = findMissing(data, month).items,
): Map<string, SimilarBought> {
  const keys = itemKeys(data);
  const bought = new Set(monthItems(data, month).map((item) => keys.of(item.name)));
  const found = new Map<string, SimilarBought>();
  if (!missing.length || !bought.size) return found;
  const wanted = new Set(missing.map((item) => item.key));
  for (const suggestion of suggestPairs(data, { anyUnit: true })) {
    const { first, second } = suggestion;
    for (const [one, other] of [[first, second], [second, first]]) {
      const key = keys.canon(one!.key);
      if (wanted.has(key) && !found.has(key) && bought.has(keys.canon(other!.key))) {
        found.set(key, { suggestion, name: other!.name });
      }
    }
  }
  return found;
}
