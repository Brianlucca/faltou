import { doc, runTransaction, type Firestore } from 'firebase/firestore';

import { mergeList, readList, sameList, type List } from '../domain/list';
import { loadData, updateData } from '../storage/repository';
import { cached, liveCopy, remember } from './live';
import type { Transfer } from './sync';
import { readBase, wasWiped } from './syncBase';
import { withTimeout } from './timeout';

function exchange(db: Firestore, uid: string, local: List | undefined, onTransfer: Transfer): Promise<List> {
  const reference = doc(db, 'users', uid, 'months', 'lista');
  return runTransaction(db, async (transaction) => {
    const stored: unknown = (await transaction.get(reference)).data()?.entries;
    const remote = readList(stored);
    const merged = mergeList(local, remote.list);
    const writable = remote.lossless || Object.keys(remote.unreadable).length > 0;
    if (writable && !sameList(merged, remote.list)) {
      onTransfer();
      transaction.set(reference, { entries: { ...merged, ...remote.unreadable } });
    }
    return merged;
  });
}

async function known(uid: string, local: List | undefined): Promise<List | null> {
  const copy = await liveCopy(uid);
  if (!copy) return null;
  if (wasWiped(copy, await readBase(uid))) return local ?? {};
  const remote = readList((copy.months.get('lista') as { entries?: unknown } | undefined)?.entries);
  const merged = mergeList(local, remote.list);
  return sameList(merged, remote.list) ? merged : null;
}

export async function syncList(db: Firestore, uid: string, onTransfer: Transfer = () => undefined): Promise<boolean> {
  const local = (await loadData()).list;
  let merged = await known(uid, local);
  if (!merged) {
    const before = cached(uid, 'lista');
    merged = await withTimeout(exchange(db, uid, local, onTransfer));
    remember(uid, 'lista', { entries: merged }, before);
  }
  const settled = merged;
  let changed = false;
  await updateData((data) => {
    const list = mergeList(data.list, settled);
    changed = !sameList(list, data.list);
    if (!changed) return data;
    onTransfer();
    return { ...data, list };
  });
  return changed;
}
