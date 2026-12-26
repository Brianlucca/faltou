import type { Firestore } from 'firebase/firestore';

import { mergePairs, readPairs, type Pairs } from '../domain/equivalence';
import { same } from '../domain/same';
import { syncMap, type SyncedMap } from './mapSync';
import type { Transfer } from './sync';

const PAIRS: SyncedMap<Pairs> = {
  document: 'respostas',
  field: 'pairs',
  local: (data) => data.pairs,
  store: (data, pairs) => ({ ...data, pairs }),
  read: (source) => {
    const { pairs, ...rest } = readPairs(source);
    return { value: pairs, ...rest };
  },
  merge: mergePairs,
  same: (a = {}, b = {}) => same(a, b),
};

export function syncPairs(db: Firestore, uid: string, onTransfer: Transfer = () => undefined): Promise<boolean> {
  return syncMap(db, uid, PAIRS, onTransfer);
}
