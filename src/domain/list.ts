import { itemKeys, type ItemKeys } from './equivalence';
import { isInteger, isRecord } from './guards';
import { itemKey } from './normalize';
import type { Data, Item, ListEntry } from './types';

export type List = NonNullable<Data['list']>;

function entryOf(list: List | undefined, id: string): ListEntry | undefined {
  return list && Object.prototype.hasOwnProperty.call(list, id) ? list[id] : undefined;
}

function allEntries(data: Data): ListEntry[] {
  return Object.values(data.list ?? {}) as ListEntry[];
}

export function listEntries(data: Data): ListEntry[] {
  return allEntries(data)
    .filter((entry) => !entry.deleted)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt);
}

function change(entry: ListEntry, patch: Partial<ListEntry>, now: number): ListEntry {
  const next = { ...entry, ...patch, updatedAt: Math.max(now, entry.updatedAt + 1) };
  if (!next.deleted) delete next.deleted;
  if (!next.doneBy) delete next.doneBy;
  return next;
}

function withEntries(data: Data, entries: ListEntry[]): Data {
  if (!entries.length) return data;
  const list: List = { ...data.list };
  for (const entry of entries) list[entry.id] = entry;
  return { ...data, list };
}

function edit(data: Data, id: string, accepts: (entry: ListEntry) => boolean, patch: Partial<ListEntry>, now: number): Data {
  const entry = entryOf(data.list, id);
  return entry && accepts(entry) ? withEntries(data, [change(entry, patch, now)]) : data;
}

export function addEntry(data: Data, name: string, now = Date.now()): Data {
  const clean = name.trim();
  const id = clean ? itemKey(clean) : '';
  if (!id || /^__.*__$/.test(id)) return data;
  const entry = entryOf(data.list, id);
  if (!entry) return withEntries(data, [{ id, name: clean, createdAt: now, updatedAt: now, done: false }]);
  if (!entry.deleted && !entry.done) return data;
  const createdAt = entry.deleted ? now : entry.createdAt;
  return withEntries(data, [change(entry, { name: clean, createdAt, done: false, deleted: false, doneBy: undefined }, now)]);
}

export function nameTaken(data: Data, id: string, name: string): boolean {
  const target = itemKey(name.trim());
  const other = entryOf(data.list, target);
  return target !== id && !!other && !other.deleted;
}

export function renameEntry(data: Data, id: string, name: string, now = Date.now()): Data {
  const entry = entryOf(data.list, id);
  const clean = name.trim();
  const target = clean ? itemKey(clean) : '';
  if (!entry || entry.deleted || !target || /^__.*__$/.test(target)) return data;
  if (clean === entry.name || nameTaken(data, id, clean)) return data;
  if (target === id) return withEntries(data, [change(entry, { name: clean }, now)]);
  const { createdAt, done, doneBy } = entry;
  const moved = { name: clean, createdAt, done, doneBy, deleted: false };
  const buried = entryOf(data.list, target) ?? { id: target, ...moved, updatedAt: now - 1 };
  return withEntries(data, [change(entry, { deleted: true }, now), change(buried, moved, now)]);
}

function reopenOwn(data: Data, name: string, now: number): Data {
  const id = itemKey(name.trim());
  const entry = entryOf(data.list, id);
  return entry && !entry.deleted ? setEntryDone(data, id, false, now) : addEntry(data, name, now);
}

function groupLines(data: Data, keys: ItemKeys, group: string): ListEntry[] {
  return allEntries(data).filter((entry) => !entry.deleted && keys.canon(entry.id) === group);
}

function splitNames(keys: ItemKeys, names: string[]): (name: string) => boolean {
  return (name) => names.some((other) => itemKey(other) !== itemKey(name) && keys.of(other) === keys.of(name));
}

export function addNames(data: Data, names: string[], now = Date.now()): Data {
  const keys = itemKeys(data);
  const isSplit = splitNames(keys, names);
  return names.reduce((next, name) => {
    if (isSplit(name)) return reopenOwn(next, name, now);
    const known = groupLines(next, keys, keys.of(name));
    if (known.some((entry) => !entry.done)) return next;
    return known[0] ? setEntryDone(next, known[0].id, false, now) : addEntry(next, name, now);
  }, data);
}

export function alreadyListed(data: Data, names: string[]): string[] {
  const keys = itemKeys(data);
  const isSplit = splitNames(keys, names);
  const found = new Map<string, string>();
  for (const name of names) {
    const own = entryOf(data.list, itemKey(name));
    const lines = isSplit(name) ? (own && !own.deleted ? [own] : []) : groupLines(data, keys, keys.of(name));
    const key = isSplit(name) ? itemKey(name) : keys.of(name);
    if (lines.some((entry) => !entry.done) && !found.has(key)) found.set(key, name);
  }
  return [...found.values()];
}

export function changedEntries(before: Data, after: Data): ListEntry[] {
  return allEntries(after).filter((entry) => entryOf(before.list, entry.id) !== entry);
}

export function revertList(data: Data, before: Data, after: Data, now = Date.now()): Data {
  const reverted = changedEntries(before, after).flatMap((entry) => {
    const current = entryOf(data.list, entry.id);
    if (!current || !sameEntry(current, entry)) return [];
    const old = entryOf(before.list, entry.id);
    if (!old) return [change(current, { deleted: true }, now)];
    const { name, createdAt, done, deleted, doneBy } = old;
    return [change(current, { name, createdAt, done, deleted, doneBy }, now)];
  });
  return withEntries(data, reverted);
}

export function setEntryDone(data: Data, id: string, done: boolean, now = Date.now()): Data {
  return edit(data, id, (entry) => !entry.deleted && entry.done !== done, { done, doneBy: undefined }, now);
}

export function removeEntry(data: Data, id: string, now = Date.now()): Data {
  return edit(data, id, (entry) => !entry.deleted, { deleted: true }, now);
}

export function restoreEntry(data: Data, id: string, now = Date.now()): Data {
  return edit(data, id, (entry) => entry.deleted === true, { deleted: false }, now);
}

export function clearDone(data: Data, now = Date.now()): Data {
  const done = allEntries(data).filter((entry) => entry.done && !entry.deleted);
  return withEntries(data, done.map((entry) => change(entry, { deleted: true }, now)));
}

function ownLine(data: Data, name: string): ListEntry | undefined {
  const entry = entryOf(data.list, itemKey(name));
  return entry && !entry.deleted ? entry : undefined;
}

export function tickList(data: Data, items: Item[], now = Date.now()): Data {
  const keys = itemKeys(data);
  const ownFirst = [...items].sort((a, b) => Number(!ownLine(data, a.name)) - Number(!ownLine(data, b.name)));
  return ownFirst.reduce((next, item) => {
    const own = ownLine(next, item.name);
    const lines = own ? [own] : groupLines(next, keys, keys.of(item.name));
    const open = lines.filter((entry) => !entry.done);
    return withEntries(next, open.map((entry) => change(entry, { done: true, doneBy: item.id }, now)));
  }, data);
}

export function pendingEntries(data: Data, items: Item[]): ListEntry[] {
  const keys = itemKeys(data);
  const covers = (item: Item, entry: ListEntry) =>
    itemKey(item.name) === entry.id || (keys.of(item.name) === keys.canon(entry.id) && !ownLine(data, item.name));
  return listEntries(data).filter((entry) => !entry.done && !items.some((item) => covers(item, entry)));
}

export function tickEntry(data: Data, id: string, item: Item, now = Date.now()): Data {
  const bought = `${itemKey(item.name)} `;
  const open = (entry: ListEntry) => !entry.deleted && !entry.done && bought.startsWith(`${itemKey(entry.name)} `);
  return edit(data, id, open, { done: true, doneBy: item.id }, now);
}

export function tickedBy(data: Data, itemId: string): string[] {
  return allEntries(data)
    .filter((entry) => !entry.deleted && entry.done && entry.doneBy === itemId)
    .map((entry) => entry.id);
}

export function untickList(data: Data, itemIds: string[], now = Date.now()): Data {
  const ids = new Set(itemIds);
  const ticked = allEntries(data).filter((entry) => !entry.deleted && entry.done && entry.doneBy && ids.has(entry.doneBy));
  return withEntries(data, ticked.map((entry) => change(entry, { done: false, doneBy: undefined }, now)));
}

export function moveTicks(data: Data, fromIds: string[], items: Item[], now = Date.now()): Data {
  const from = new Set(fromIds);
  const keys = itemKeys(data);
  const moved = allEntries(data).flatMap((entry) => {
    if (entry.deleted || !entry.done || !entry.doneBy || !from.has(entry.doneBy)) return [];
    const heir =
      items.find((item) => itemKey(item.name) === entry.id) ?? items.find((item) => keys.of(item.name) === keys.canon(entry.id));
    return heir ? [change(entry, { doneBy: heir.id }, now)] : [];
  });
  return withEntries(data, moved);
}

function rank(entry: ListEntry): number {
  if (entry.deleted) return 2;
  return entry.done ? 1 : 0;
}

function winner(local: ListEntry, remote: ListEntry): ListEntry {
  if (remote.updatedAt !== local.updatedAt) return remote.updatedAt > local.updatedAt ? remote : local;
  return rank(remote) > rank(local) ? remote : local;
}

export function mergeList(local: List = {}, remote: List = {}): List {
  const merged: List = { ...local };
  for (const entry of Object.values(remote) as ListEntry[]) {
    const mine = entryOf(local, entry.id);
    merged[entry.id] = mine ? winner(mine, entry) : entry;
  }
  return merged;
}

function sameEntry(a: ListEntry, b: ListEntry): boolean {
  return (
    a.name === b.name &&
    a.createdAt === b.createdAt &&
    a.updatedAt === b.updatedAt &&
    a.done === b.done &&
    a.deleted === b.deleted &&
    a.doneBy === b.doneBy
  );
}

export function sameList(a: List = {}, b: List = {}): boolean {
  const ids = Object.keys(a);
  return (
    ids.length === Object.keys(b).length &&
    ids.every((id) => {
      const other = entryOf(b, id);
      return other !== undefined && sameEntry(a[id]!, other);
    })
  );
}

function readEntry(id: string, value: unknown): ListEntry | null {
  if (!isRecord(value) || value.id !== id) return null;
  const { name, createdAt, updatedAt, done, deleted, doneBy } = value;
  if (typeof name !== 'string' || !name.trim() || typeof done !== 'boolean') return null;
  if (!isInteger(createdAt, 0) || !isInteger(updatedAt, 0)) return null;
  if (deleted !== undefined && typeof deleted !== 'boolean') return null;
  if (doneBy !== undefined && typeof doneBy !== 'string') return null;
  return {
    id,
    name,
    createdAt,
    updatedAt,
    done,
    ...(deleted && { deleted }),
    ...(doneBy && { doneBy }),
  };
}

export function readList(source: unknown): { list: List; unreadable: Record<string, unknown>; lossless: boolean } {
  const list: List = {};
  const unreadable: Record<string, unknown> = {};
  if (source === undefined) return { list, unreadable, lossless: true };
  if (!isRecord(source)) return { list, unreadable, lossless: false };
  for (const [id, value] of Object.entries(source)) {
    const entry = readEntry(id, value);
    if (entry) list[id] = entry;
    else unreadable[id] = value;
  }
  return { list, unreadable, lossless: !Object.keys(unreadable).length };
}
