import { doc, runTransaction, type Firestore } from 'firebase/firestore';

import { mergeList, readList, sameList, type List } from '../domain/list';
import { loadData, updateData } from '../storage/repository';
import { withTimeout } from './timeout';

function exchange(db: Firestore, uid: string, local: List | undefined): Promise<List> {
  const reference = doc(db, 'users', uid, 'months', 'lista');
  return runTransaction(db, async (transaction) => {
    const stored: unknown = (await transaction.get(reference)).data()?.entries;
    const remote = readList(stored);
    const merged = mergeList(local, remote.list);
    // Entradas ilegíveis voltam como estavam; um mapa ilegível não é regravado.
    const writable = remote.lossless || Object.keys(remote.unreadable).length > 0;
    if (writable && !sameList(merged, remote.list)) {
      transaction.set(reference, { entries: { ...merged, ...remote.unreadable } });
    }
    return merged;
  });
}

/** Devolve `true` quando a nuvem trouxe algo novo para o aparelho. */
export async function syncList(db: Firestore, uid: string): Promise<boolean> {
  const merged = await withTimeout(exchange(db, uid, (await loadData()).list));
  let changed = false;
  await updateData((data) => {
    const list = mergeList(data.list, merged);
    changed = !sameList(list, data.list);
    return changed ? { ...data, list } : data;
  });
  return changed;
}
