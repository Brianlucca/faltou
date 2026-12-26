import { doc, runTransaction, type Firestore } from 'firebase/firestore';

import type { Data } from '../domain/types';
import { loadData, updateData } from '../storage/repository';
import { cached, liveCopy, remember } from './live';
import type { Transfer } from './sync';
import { readBase, wasWiped } from './syncBase';
import { withTimeout } from './timeout';

type Read<T> = { value: T; unreadable: Record<string, unknown>; lossless: boolean };

export type SyncedMap<T> = {
  document: string;
  field: string;
  local: (data: Data) => T | undefined;
  store: (data: Data, value: T) => Data;
  read: (source: unknown) => Read<T>;
  merge: (local?: T, remote?: T) => T;
  same: (a?: T, b?: T) => boolean;
};

function exchange<T>(db: Firestore, uid: string, map: SyncedMap<T>, local: T | undefined, onTransfer: Transfer): Promise<T> {
  const reference = doc(db, 'users', uid, 'months', map.document);
  return runTransaction(db, async (transaction) => {
    const remote = map.read((await transaction.get(reference)).data()?.[map.field]);
    const merged = map.merge(local, remote.value);
    const writable = remote.lossless || Object.keys(remote.unreadable).length > 0;
    if (writable && !map.same(merged, remote.value)) {
      onTransfer();
      transaction.set(reference, { [map.field]: { ...merged, ...remote.unreadable } });
    }
    return merged;
  });
}

async function known<T>(uid: string, map: SyncedMap<T>, local: T | undefined): Promise<T | null> {
  const copy = await liveCopy(uid);
  if (!copy) return null;
  if (wasWiped(copy, await readBase(uid))) return local ?? map.merge();
  const stored = copy.months.get(map.document) as Record<string, unknown> | undefined;
  const remote = map.read(stored?.[map.field]);
  const merged = map.merge(local, remote.value);
  return map.same(merged, remote.value) ? merged : null;
}

export async function syncMap<T>(db: Firestore, uid: string, map: SyncedMap<T>, onTransfer: Transfer): Promise<boolean> {
  const local = map.local(await loadData());
  let merged = await known(uid, map, local);
  if (!merged) {
    const before = cached(uid, map.document);
    merged = await withTimeout(exchange(db, uid, map, local, onTransfer));
    remember(uid, map.document, { [map.field]: merged }, before);
  }
  const settled = merged;
  let changed = false;
  await updateData((data) => {
    const value = map.merge(map.local(data), settled);
    changed = !map.same(value, map.local(data));
    if (!changed) return data;
    onTransfer();
    return map.store(data, value);
  });
  return changed;
}
