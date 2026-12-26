import { isInteger, isRecord } from './guards';
import { itemKey } from './normalize';
import { same } from './same';
import type { Data, Pair } from './types';

export type Pairs = NonNullable<Data['pairs']>;

export type ItemKeys = { of: (name: string) => string; canon: (key: string) => string };

export const PLAIN_KEYS: ItemKeys = { of: itemKey, canon: (key) => key };

export function pairId(first: string, second: string): string {
  return first < second ? `${first}+${second}` : `${second}+${first}`;
}

export function answeredPairs(data: Data): Pair[] {
  return (Object.values(data.pairs ?? {}) as Pair[])
    .filter((pair) => !pair.deleted)
    .sort((x, y) => y.updatedAt - x.updatedAt || x.id.localeCompare(y.id));
}

function groupsOf(pairs: Pair[]): Map<string, string[]> {
  const different = pairs.filter((pair) => !pair.same);
  const groups = new Map<string, string[]>();
  const groupOf = (key: string) => groups.get(key) ?? [key];
  const clash = (left: string[], right: string[]) =>
    different.some(({ a, b }) => (left.includes(a) && right.includes(b)) || (left.includes(b) && right.includes(a)));

  for (const { a, b } of pairs.filter((pair) => pair.same).reverse()) {
    const left = groupOf(a);
    const right = groupOf(b);
    if (left.includes(b) || clash(left, right)) continue;
    const joined = [...left, ...right].sort();
    for (const key of joined) groups.set(key, joined);
  }
  return groups;
}

export function itemKeys(data: Data): ItemKeys & { members: (key: string) => string[] } {
  const groups = groupsOf(answeredPairs(data));
  const canon = (key: string) => groups.get(key)?.[0] ?? key;
  return { of: (name) => canon(itemKey(name)), canon, members: (key) => groups.get(key) ?? [key] };
}

export function markedDifferent(data: Data): (first: string, second: string) => boolean {
  const { members } = itemKeys(data);
  const pairs = answeredPairs(data).filter((pair) => !pair.same);
  return (first, second) => {
    const left = members(first);
    const right = members(second);
    return pairs.some(({ a, b }) => (left.includes(a) && right.includes(b)) || (left.includes(b) && right.includes(a)));
  };
}

function write(data: Data, id: string, patch: Omit<Pair, 'id' | 'updatedAt'>, now: number): Data {
  const updatedAt = Math.max(now, (data.pairs?.[id]?.updatedAt ?? -1) + 1);
  return { ...data, pairs: { ...data.pairs, [id]: { id, ...patch, updatedAt } } };
}

export function answerPair(data: Data, first: string, second: string, isSame: boolean, now = Date.now()): Data {
  const [a, b] = [first, second].sort();
  const id = pairId(a, b);
  if (!a || a === b || /^__.*__$/.test(id)) return data;
  return write(data, id, { a, b, same: isSame }, now);
}

export function forgetPair(data: Data, id: string, now = Date.now()): Data {
  const pair = data.pairs?.[id];
  if (!pair || pair.deleted) return data;
  return write(data, id, { a: pair.a, b: pair.b, same: pair.same, deleted: true }, now);
}

export function separateName(data: Data, key: string, now = Date.now()): Data {
  const others = itemKeys(data).members(key).filter((other) => other !== key);
  let next = others.reduce((current, other) => answerPair(current, key, other, false, now), data);
  for (const other of others.slice(1)) {
    if (itemKeys(next).canon(other) !== itemKeys(next).canon(others[0]!)) {
      next = answerPair(next, others[0]!, other, true, now);
    }
  }
  return next;
}

export function revertPairs(data: Data, before: Data, after: Data, now = Date.now()): Data {
  return (Object.values(after.pairs ?? {}) as Pair[]).reduce((current, pair) => {
    const old = before.pairs?.[pair.id];
    if (same(old, pair) || !same(current.pairs?.[pair.id], pair)) return current;
    if (!old || old.deleted) return forgetPair(current, pair.id, now);
    return answerPair(current, old.a, old.b, old.same, now);
  }, data);
}

export function joinPair(data: Data, first: string, second: string, now = Date.now()): Data {
  let next = answerPair(data, first, second, true, now);
  for (;;) {
    const { members, canon } = itemKeys(next);
    if (canon(first) === canon(second)) return next;
    const [left, right] = [members(first), members(second)];
    const vetoes = answeredPairs(next).filter(
      ({ a, b, same: isSame }) =>
        !isSame && ((left.includes(a) && right.includes(b)) || (left.includes(b) && right.includes(a))),
    );
    if (!vetoes.length) return next;
    next = vetoes.reduce((current, veto) => forgetPair(current, veto.id, now), next);
  }
}

function rank(pair: Pair): number {
  if (pair.deleted) return 2;
  return pair.same ? 0 : 1;
}

function winner(local: Pair, remote: Pair): Pair {
  if (remote.updatedAt !== local.updatedAt) return remote.updatedAt > local.updatedAt ? remote : local;
  return rank(remote) > rank(local) ? remote : local;
}

export function mergePairs(local: Pairs = {}, remote: Pairs = {}): Pairs {
  const merged: Pairs = { ...local };
  for (const pair of Object.values(remote) as Pair[]) {
    const mine = Object.prototype.hasOwnProperty.call(local, pair.id) ? local[pair.id] : undefined;
    merged[pair.id] = mine ? winner(mine, pair) : pair;
  }
  return merged;
}

function readPair(id: string, value: unknown): Pair | null {
  if (!isRecord(value) || value.id !== id) return null;
  const { a, b, same: isSame, updatedAt, deleted } = value;
  if (typeof a !== 'string' || typeof b !== 'string' || !a || a >= b || id !== pairId(a, b)) return null;
  if (typeof isSame !== 'boolean' || !isInteger(updatedAt, 0)) return null;
  if (deleted !== undefined && typeof deleted !== 'boolean') return null;
  return { id, a, b, same: isSame, updatedAt, ...(deleted && { deleted }) };
}

export function readPairs(source: unknown): { pairs: Pairs; unreadable: Record<string, unknown>; lossless: boolean } {
  const pairs: Pairs = {};
  const unreadable: Record<string, unknown> = {};
  if (source === undefined) return { pairs, unreadable, lossless: true };
  if (!isRecord(source)) return { pairs, unreadable, lossless: false };
  for (const [id, value] of Object.entries(source)) {
    const pair = readPair(id, value);
    if (pair) pairs[id] = pair;
    else unreadable[id] = value;
  }
  return { pairs, unreadable, lossless: !Object.keys(unreadable).length };
}
