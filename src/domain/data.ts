import { readPairs } from './equivalence';
import { isInteger, isRecord } from './guards';
import { moveTicks, readList, tickEntry, tickList, untickList } from './list';
import { isMonthKey, monthKeyOf } from './month';
import { UNITS, type Amount, type Closing, type Data, type Item, type ItemDraft, type MonthKey, type Purchase, type Unit } from './types';

export function emptyData(): Data {
  return { version: 2, purchases: {} };
}

function createId(now: number): string {
  return `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createItem(draft: ItemDraft, now = Date.now()): Item {
  return { ...draft, name: draft.name.trim(), id: createId(now), createdAt: now };
}

export function createPurchase(month: MonthKey, now = Date.now()): Omit<Purchase, 'number'> {
  return { id: createId(now), month, createdAt: now, items: [] };
}

export function allPurchases(data: Data): Purchase[] {
  return Object.values(data.purchases) as Purchase[];
}

export function purchasesOf(data: Data, month: MonthKey): Purchase[] {
  return allPurchases(data)
    .filter((purchase) => purchase.month === month)
    .sort((a, b) => a.number - b.number || a.createdAt - b.createdAt);
}

export function monthsOf(data: Data): MonthKey[] {
  return [...new Set(allPurchases(data).map((purchase) => purchase.month))].sort();
}

export function monthItems(data: Data, month: MonthKey): Item[] {
  return purchasesOf(data, month).flatMap((purchase) => purchase.items);
}

export function purchaseName({ name, number }: Pick<Purchase, 'name' | 'number'>): string {
  return name || `Compra ${number}`;
}

export function isFinished(purchase: Purchase | undefined): boolean {
  return purchase?.finished?.done === true;
}

export function openPurchase(data: Data, month: MonthKey): Purchase | undefined {
  return purchasesOf(data, month).filter((purchase) => !isFinished(purchase)).at(-1);
}

export function emptyPurchase(data: Data, month: MonthKey): Purchase | undefined {
  return purchasesOf(data, month).filter((purchase) => !purchase.items.length && !isFinished(purchase)).at(-1);
}

export function isItemDraft(value: unknown): value is ItemDraft {
  if (!isRecord(value)) return false;
  return (
    typeof value.name === 'string' &&
    value.name.trim() !== '' &&
    isInteger(value.quantityMilli, 1) &&
    UNITS.includes(value.unit as Unit) &&
    (value.unitCents === null || isInteger(value.unitCents, 0))
  );
}

export function isItem(value: unknown): value is Item {
  if (!isRecord(value) || !isItemDraft(value)) return false;
  const { id, createdAt } = value as Record<string, unknown>;
  return typeof id === 'string' && isInteger(createdAt, 0);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isClosing(value: unknown): value is Closing {
  return isRecord(value) && isInteger(value.at, 0) && typeof value.done === 'boolean';
}

function isAmount(value: unknown): value is Amount {
  return isRecord(value) && isInteger(value.at, 0) && (value.cents === null || isInteger(value.cents, 0));
}

type Read<T> = { value: T; lossless: boolean };

function readPurchase(id: string, value: unknown): Read<Purchase | null> {
  if (!isRecord(value) || !isMonthKey(value.month) || !Array.isArray(value.items) || !isInteger(value.number, 1)) {
    return { value: null, lossless: false };
  }
  const { month, number, name, createdAt, finished, budget, paid } = value;
  const items = value.items.filter(isItem);
  const purchase: Purchase = { id, month, number, createdAt: isInteger(createdAt, 0) ? createdAt : 0, items };
  if (typeof name === 'string') purchase.name = name;
  if (isClosing(finished)) purchase.finished = { at: finished.at, done: finished.done };
  if (isAmount(budget)) purchase.budget = { at: budget.at, cents: budget.cents };
  if (isAmount(paid)) purchase.paid = { at: paid.at, cents: paid.cents };
  const lossless =
    items.length === value.items.length &&
    isInteger(createdAt, 0) &&
    (name === undefined || typeof name === 'string') &&
    (finished === undefined || isClosing(finished)) &&
    (budget === undefined || isAmount(budget)) &&
    (paid === undefined || isAmount(paid));
  return { value: purchase, lossless };
}

function readMonthMap<T>(source: unknown, accepts: (value: unknown) => value is T): Read<Partial<Record<MonthKey, T>> | undefined> {
  if (source === undefined) return { value: undefined, lossless: true };
  if (!isRecord(source)) return { value: undefined, lossless: false };
  const entries = Object.entries(source);
  const valid = entries.filter(([key, value]) => isMonthKey(key) && accepts(value));
  return { value: Object.fromEntries(valid) as Partial<Record<MonthKey, T>>, lossless: valid.length === entries.length };
}

function readExtras(value: Record<string, unknown>, data: Data): boolean {
  const dismissed = readMonthMap(value.dismissed, isStringList);
  const lastNumber = readMonthMap(value.lastNumber, (entry): entry is number => isInteger(entry, 1));
  if (dismissed.value) data.dismissed = dismissed.value;
  if (lastNumber.value) data.lastNumber = lastNumber.value;
  const { removed, hidden } = value;
  if (isStringList(removed)) data.removed = removed;
  if (isStringList(hidden)) data.hidden = hidden;
  const list = readList(value.list);
  if (value.list !== undefined) data.list = list.list;
  const pairs = readPairs(value.pairs);
  if (value.pairs !== undefined) data.pairs = pairs.pairs;
  return (
    dismissed.lossless &&
    lastNumber.lossless &&
    list.lossless &&
    pairs.lossless &&
    (removed === undefined || isStringList(removed)) &&
    (hidden === undefined || isStringList(hidden))
  );
}

function firstDay(month: MonthKey): number {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1, 12).getTime();
}

function legacyPurchase(month: MonthKey, items: Item[], finished?: Closing): Purchase {
  const createdAt = items.length ? Math.min(...items.map((item) => item.createdAt)) : firstDay(month);
  return { id: month, month, number: 1, createdAt, items, ...(finished && { finished }) };
}

function migrate(value: Record<string, unknown>, data: Data): boolean {
  if (!isRecord(value.months)) return false;
  const finished = readMonthMap(value.finished, isClosing);
  let lossless = finished.lossless;
  for (const [month, items] of Object.entries(value.months)) {
    if (!isMonthKey(month) || !Array.isArray(items)) {
      lossless = false;
      continue;
    }
    const valid = items.filter(isItem);
    lossless &&= valid.length === items.length;
    const closing = finished.value?.[month];
    data.purchases[month] = legacyPurchase(month, valid, closing && { at: closing.at, done: closing.done });
    data.lastNumber = { ...data.lastNumber, [month]: 1 };
  }
  return lossless;
}

function readPurchases(source: unknown, data: Data): boolean {
  if (!isRecord(source)) return false;
  let lossless = true;
  for (const [id, entry] of Object.entries(source)) {
    const read = readPurchase(id, entry);
    lossless &&= read.lossless;
    if (read.value) data.purchases[id] = read.value;
  }
  return lossless;
}

export function readData(value: unknown): { data: Data; lossless: boolean } {
  const data = emptyData();
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2)) return { data, lossless: false };
  const extras = readExtras(value, data);
  const body = value.version === 1 ? migrate(value, data) : readPurchases(value.purchases, data);
  return { data, lossless: extras && body };
}

function withPurchase(data: Data, purchase: Purchase): Data {
  return { ...data, purchases: { ...data.purchases, [purchase.id]: purchase } };
}

export function addPurchase(data: Data, purchase: Omit<Purchase, 'number'>): Data {
  if (data.purchases[purchase.id]) return data;
  const { month } = purchase;
  const number = Math.max(data.lastNumber?.[month] ?? 0, ...purchasesOf(data, month).map((other) => other.number)) + 1;
  const next = withPurchase(data, { ...purchase, number });
  return { ...next, lastNumber: { ...data.lastNumber, [month]: number } };
}

export function renamePurchase(data: Data, id: string, name: string): Data {
  const purchase = data.purchases[id];
  return purchase ? withPurchase(data, { ...purchase, name: name.trim() }) : data;
}

function withRemoved(data: Data, ids: string[]): Data {
  if (!ids.length) return data;
  return { ...data, removed: [...new Set([...(data.removed ?? []), ...ids])] };
}

function withDismissed(data: Data, month: MonthKey, keys: string[]): Data {
  return { ...data, dismissed: { ...data.dismissed, [month]: keys } };
}

export function setFinished(data: Data, id: string, done: boolean, now = Date.now()): Data {
  const purchase = data.purchases[id];
  if (!purchase) return data;
  const at = Math.max(now, (purchase.finished?.at ?? -1) + 1);
  return withPurchase(data, { ...purchase, finished: { at, done } });
}

export function finishPurchase(data: Data, id: string, now?: number): Data {
  const purchase = data.purchases[id];
  if (!purchase?.items.length || isFinished(purchase)) return data;
  return setFinished(data, id, true, now);
}

export function reopenPurchase(data: Data, id: string, now?: number): Data {
  return isFinished(data.purchases[id]) ? setFinished(data, id, false, now) : data;
}

function setAmount(data: Data, id: string, field: 'budget' | 'paid', cents: number | null, now: number): Data {
  const purchase = data.purchases[id];
  if (!purchase || (purchase[field]?.cents ?? null) === cents) return data;
  if (cents !== null && !isInteger(cents, 0)) throw new Error('Valor inválido');
  const at = Math.max(now, (purchase[field]?.at ?? -1) + 1);
  return withPurchase(data, { ...purchase, [field]: { at, cents } });
}

export function setBudget(data: Data, id: string, cents: number | null, now = Date.now()): Data {
  return setAmount(data, id, 'budget', cents, now);
}

export function setPaid(data: Data, id: string, cents: number | null, now = Date.now()): Data {
  return setAmount(data, id, 'paid', cents, now);
}

function openOrThrow(data: Data, id: string): Purchase {
  const purchase = data.purchases[id];
  if (!purchase) throw new Error('Compra não encontrada');
  if (isFinished(purchase)) throw new Error('Compra finalizada');
  return purchase;
}

export function dismissMissing(data: Data, month: MonthKey, key: string): Data {
  const keys = data.dismissed?.[month] ?? [];
  return keys.includes(key) ? data : withDismissed(data, month, [...keys, key]);
}

export function restoreMissing(data: Data, month: MonthKey, key: string): Data {
  const keys = data.dismissed?.[month] ?? [];
  return keys.includes(key) ? withDismissed(data, month, keys.filter((k) => k !== key)) : data;
}

export function removePurchase(data: Data, id: string): Data {
  const purchase = data.purchases[id];
  if (!purchase) return data;
  const purchases = { ...data.purchases };
  delete purchases[id];
  const ids = [id, ...purchase.items.map((item) => item.id)];
  const next = withRemoved({ ...data, purchases }, ids);
  const emptied = !purchasesOf(next, purchase.month).length;
  const cleared = emptied && data.dismissed?.[purchase.month] ? withDismissed(next, purchase.month, []) : next;
  return untickList(cleared, purchase.items.map((item) => item.id));
}

function withHidden(data: Data, ids: string[]): Data {
  const next: Data = { ...data, hidden: ids };
  if (!ids.length) delete next.hidden;
  return next;
}

export function hidePurchase(data: Data, id: string): Data {
  if (!data.purchases[id]) return data;
  const purchases = { ...data.purchases };
  delete purchases[id];
  return withHidden({ ...data, purchases }, [...new Set([...(data.hidden ?? []), id])]);
}

export function unhidePurchase(data: Data, purchase: Purchase): Data {
  const next = withHidden(data, (data.hidden ?? []).filter((id) => id !== purchase.id));
  if (next.purchases[purchase.id]) return next;
  const taken = purchasesOf(next, purchase.month).some((other) => other.number === purchase.number);
  return taken ? addPurchase(next, purchase) : withPurchase(next, purchase);
}

export function showHidden(data: Data): Data {
  return data.hidden ? withHidden(data, []) : data;
}

export function addItems(data: Data, id: string, items: Item[], now = Date.now()): Data {
  if (!items.every(isItem)) throw new Error('Item inválido');
  const purchase = openOrThrow(data, id);
  const added = withPurchase(data, { ...purchase, items: [...purchase.items, ...items] });
  return tickCurrentMonth(added, id, items, now);
}

function copyOf(item: Item, now: number): Item {
  return { ...item, id: createId(now) };
}

export function restoreItem(data: Data, id: string, item: Item, index: number, ticked: string[] = [], now = Date.now()): Data {
  const restored = copyOf(item, now);
  const added = addItems(data, id, [restored], now);
  const next = ticked.reduce((current, entry) => tickEntry(current, entry, restored.id, now), added);
  const purchase = next.purchases[id]!;
  const items = purchase.items.slice(0, -1);
  items.splice(index, 0, restored);
  return withPurchase(next, { ...purchase, items });
}

export function restorePurchase(data: Data, removed: Purchase, now = Date.now()): Data {
  const purchase = { ...removed, id: createId(now), items: removed.items.map((item) => copyOf(item, now)) };
  const taken = purchasesOf(data, purchase.month).some((other) => other.number === purchase.number);
  const next = taken ? addPurchase(data, purchase) : withPurchase(data, purchase);
  return tickCurrentMonth(next, purchase.id, purchase.items, now);
}

function swapItems(data: Data, id: string, outIds: string[], incoming: Item[], now: number): Data {
  if (!incoming.every(isItem)) throw new Error('Item inválido');
  const purchase = openOrThrow(data, id);
  const out = new Set(outIds);
  const items = [...purchase.items.filter((item) => !out.has(item.id)), ...incoming];
  const next = withPurchase(withRemoved(data, outIds), { ...purchase, items });
  return moveTicks(next, outIds, incoming, now);
}

function tickCurrentMonth(data: Data, id: string, items: Item[], now: number): Data {
  return data.purchases[id]?.month === monthKeyOf(new Date(now)) ? tickList(data, items, now) : data;
}

export function replaceItems(data: Data, id: string, items: Item[], now = Date.now()): Data {
  const noted = openOrThrow(data, id).items.map((item) => item.id);
  return tickCurrentMonth(swapItems(data, id, noted, items, now), id, items, now);
}

export function undoReplace(data: Data, id: string, noted: Item[], importedIds: string[], now = Date.now()): Data {
  const restored = noted.map((item) => copyOf(item, now));
  const swapped = swapItems(data, id, importedIds, restored, now);
  return tickCurrentMonth(untickList(swapped, importedIds, now), id, restored, now);
}

export function updateItem(data: Data, id: string, item: Item): Data {
  if (!isItem(item)) throw new Error('Item inválido');
  const purchase = openOrThrow(data, id);
  const items = purchase.items.map((current) => (current.id === item.id ? item : current));
  return withPurchase(data, { ...purchase, items });
}

export function removeItem(data: Data, id: string, itemId: string): Data {
  const purchase = openOrThrow(data, id);
  const next = withRemoved(data, [itemId]);
  const kept = purchase.items.filter((item) => item.id !== itemId);
  return untickList(withPurchase(next, { ...purchase, items: kept }), [itemId]);
}
