import type { Firestore } from 'firebase/firestore';

import { mergeList, readList, sameList, type List } from '../domain/list';
import { syncMap, type SyncedMap } from './mapSync';
import type { Transfer } from './sync';

const LIST: SyncedMap<List> = {
  document: 'lista',
  field: 'entries',
  local: (data) => data.list,
  store: (data, list) => ({ ...data, list }),
  read: (source) => {
    const { list, ...rest } = readList(source);
    return { value: list, ...rest };
  },
  merge: mergeList,
  same: sameList,
};

export function syncList(db: Firestore, uid: string, onTransfer: Transfer = () => undefined): Promise<boolean> {
  return syncMap(db, uid, LIST, onTransfer);
}
