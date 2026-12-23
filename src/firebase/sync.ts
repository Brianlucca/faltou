import { collection, doc, getDocFromServer, getDocsFromServer, writeBatch, type Firestore } from 'firebase/firestore';

import { monthsOf, purchasesOf } from '../domain/data';
import { mergeData } from '../domain/merge';
import { readRemote, type Remote } from '../domain/remote';
import type { Data, MonthKey } from '../domain/types';
import { updateData } from '../storage/repository';

const TIMEOUT_MS = 15_000;

// Sem rede o SDK deixa a gravação pendente para sempre.
function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Sem resposta da nuvem')), TIMEOUT_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function pull(db: Firestore, uid: string): Promise<Remote> {
  const [user, months] = await withTimeout(
    Promise.all([
      getDocFromServer(doc(db, 'users', uid)),
      getDocsFromServer(collection(db, 'users', uid, 'months')),
    ]),
  );
  const docs = months.docs.map((month) => [month.id, month.data()] as const);
  return readRemote(docs, user.data()?.removed);
}

function push(db: Firestore, uid: string, data: Data, remote: Remote): Promise<void> {
  const batch = writeBatch(db);
  const months = new Set([...monthsOf(data), ...(Object.keys(data.dismissed ?? {}) as MonthKey[]), ...remote.months]);

  if (!remote.unreadableRemoved) batch.set(doc(db, 'users', uid), { removed: data.removed ?? [] });
  for (const month of months) {
    if (remote.unreadableMonths.has(month)) continue;
    batch.set(doc(db, 'users', uid, 'months', month), {
      purchases: Object.fromEntries(purchasesOf(data, month).map(({ id, ...purchase }) => [id, purchase])),
      dismissed: data.dismissed?.[month] ?? [],
      ...(data.lastNumber?.[month] !== undefined && { lastNumber: data.lastNumber[month] }),
    });
  }
  return withTimeout(batch.commit());
}

/** Devolve `true` quando a nuvem trouxe algo novo para o aparelho. */
export async function syncData(db: Firestore, uid: string): Promise<boolean> {
  const remote = await pull(db, uid);
  let changed = false;
  const merged = await updateData((local) => {
    const next = mergeData(local, remote.data);
    changed = JSON.stringify(next) !== JSON.stringify(local);
    return next;
  });
  await push(db, uid, merged, remote);
  return changed;
}
