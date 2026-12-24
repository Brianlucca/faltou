import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  runTransaction,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';

import { allPurchases, monthsOf, purchasesOf } from '../domain/data';
import { mergeData } from '../domain/merge';
import { rebase } from '../domain/rebase';
import { readRemote, type Remote } from '../domain/remote';
import { same } from '../domain/same';
import type { Data, MonthKey } from '../domain/types';
import { updateData } from '../storage/repository';
import { expireAccountCheck } from './accountCheck';
import { liveCopy, remember, type CloudCopy } from './live';
import { readBase, saveBase, wasWiped } from './syncBase';
import { withTimeout } from './timeout';

const ATTEMPTS = 3;

type Write = { reference: DocumentReference; month: string | null; next: object; seen: unknown };

export type Transfer = () => void;

class StaleError extends Error {}

async function fetchCopy(db: Firestore, uid: string): Promise<CloudCopy> {
  const [user, months] = await withTimeout(
    Promise.all([
      getDocFromServer(doc(db, 'users', uid)),
      getDocsFromServer(collection(db, 'users', uid, 'months')),
    ]),
  );
  return { user: user.data(), months: new Map(months.docs.map((month) => [month.id, month.data()])) };
}

function read({ user, months }: CloudCopy) {
  return readRemote([...months] as Parameters<typeof readRemote>[0], (user as { removed?: unknown } | undefined)?.removed);
}

function hiddenIn(month: MonthKey, data: Data, copy: CloudCopy, remote: Remote): [string, unknown][] {
  const raw = (copy.months.get(month) as { purchases?: Record<string, unknown> } | undefined)?.purchases;
  return (data.hidden ?? []).flatMap((hidden): [string, unknown][] => {
    const theirs = remote.data.purchases[hidden];
    if (theirs?.month !== month || data.removed?.includes(hidden)) return [];
    const { id, ...purchase } = theirs;
    return [[id, raw?.[id] ?? purchase]];
  });
}

function plan(db: Firestore, uid: string, data: Data, copy: CloudCopy): Write[] {
  const remote = read(copy);
  const writes: Write[] = [];
  const keys = new Set([...monthsOf(data), ...(Object.keys(data.dismissed ?? {}) as MonthKey[]), ...remote.months]);

  if (!remote.unreadableRemoved) {
    writes.push({ reference: doc(db, 'users', uid), month: null, next: { removed: data.removed ?? [] }, seen: copy.user });
  }
  for (const month of keys) {
    if (remote.unreadableMonths.has(month)) continue;
    const next = {
      purchases: Object.fromEntries([
        ...purchasesOf(data, month).map(({ id, ...purchase }) => [id, purchase]),
        ...hiddenIn(month, data, copy, remote),
      ]),
      dismissed: data.dismissed?.[month] ?? [],
      ...(data.lastNumber?.[month] !== undefined && { lastNumber: data.lastNumber[month] }),
    };
    const reference = doc(db, 'users', uid, 'months', month);
    writes.push({ reference, month, next, seen: copy.months.get(month) });
  }
  return writes.filter((write) => !same(write.next, write.seen));
}

async function push(db: Firestore, uid: string, writes: Write[], onTransfer: Transfer): Promise<void> {
  if (!writes.length) return;
  onTransfer();
  await withTimeout(
    runTransaction(db, async (transaction) => {
      let stale = false;
      for (const { reference, month, seen } of writes) {
        const fresh = (await transaction.get(reference)).data();
        if (same(fresh, seen)) continue;
        remember(uid, month, fresh, seen);
        stale = true;
      }
      if (stale) throw new StaleError('A nuvem mudou');
      for (const { reference, next } of writes) transaction.set(reference, next);
    }),
  );
  writes.forEach(({ month, next, seen }) => remember(uid, month, next, seen));
}

function agreed(merged: Data, { data, unreadableMonths, unreadableRemoved }: Remote): Data {
  const purchases = { ...merged.purchases };
  const dismissed = { ...merged.dismissed };
  for (const purchase of allPurchases(merged)) {
    if (!unreadableMonths.has(purchase.month)) continue;
    const theirs = data.purchases[purchase.id];
    if (theirs) purchases[purchase.id] = theirs;
    else delete purchases[purchase.id];
  }
  for (const id of merged.hidden ?? []) {
    const theirs = data.purchases[id];
    if (theirs) purchases[id] = theirs;
  }
  for (const month of unreadableMonths) dismissed[month] = data.dismissed?.[month] ?? [];
  return { ...merged, purchases, dismissed, ...(unreadableRemoved && { removed: data.removed ?? [] }) };
}

async function exchange(db: Firestore, uid: string, onTransfer: Transfer): Promise<{ changed: boolean; stale: boolean }> {
  const copy = (await liveCopy(uid)) ?? (await fetchCopy(db, uid));
  const remote = read(copy);
  const base = await readBase(uid);
  let changed = false;
  if (wasWiped(copy, base)) {
    expireAccountCheck();
    return { changed, stale: false };
  }
  const merged = await updateData((local) => {
    const mine = base ? rebase(local, base, remote.data, remote.months) : local;
    const next = mergeData(mine, remote.data);
    changed = !same(next, local);
    if (!changed) return local;
    onTransfer();
    return next;
  });
  const writes = plan(db, uid, merged, copy);
  if (writes.length) await saveBase(uid, remote.data);
  try {
    await push(db, uid, writes, onTransfer);
  } catch (error) {
    if (error instanceof StaleError) return { changed, stale: true };
    throw error;
  }
  await saveBase(uid, agreed(merged, remote));
  return { changed, stale: false };
}

export async function syncData(db: Firestore, uid: string, onTransfer: Transfer = () => undefined): Promise<boolean> {
  let changed = false;
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const result = await exchange(db, uid, onTransfer);
    changed ||= result.changed;
    if (!result.stale) return changed;
  }
  throw new Error('A nuvem mudou várias vezes seguidas');
}
