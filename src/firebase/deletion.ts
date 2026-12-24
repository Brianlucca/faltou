import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, type User } from 'firebase/auth';
import { collection, doc, getDocsFromServer, waitForPendingWrites, writeBatch, type Firestore } from 'firebase/firestore';

import { clearBase } from './syncBase';
import { withTimeout } from './timeout';

export const DELETING_KEY = 'faltou:deleting';

export async function isDeleting(uid: string): Promise<boolean> {
  return (await AsyncStorage.getItem(DELETING_KEY)) === uid;
}

export function clearDeleting(): Promise<void> {
  return AsyncStorage.removeItem(DELETING_KEY);
}

export async function eraseAccount(db: Firestore, user: User): Promise<void> {
  await AsyncStorage.setItem(DELETING_KEY, user.uid);
  await withTimeout(waitForPendingWrites(db));
  const months = await withTimeout(getDocsFromServer(collection(db, 'users', user.uid, 'months')));
  const batch = writeBatch(db);
  months.docs.forEach((month) => batch.delete(month.ref));
  batch.delete(doc(db, 'users', user.uid));
  await withTimeout(batch.commit());
  await withTimeout(deleteUser(user));
  await clearBase(user.uid);
  await clearDeleting();
}
