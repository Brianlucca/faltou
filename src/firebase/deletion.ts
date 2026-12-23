import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, type User } from 'firebase/auth';
import { collection, doc, getDocsFromServer, waitForPendingWrites, writeBatch, type Firestore } from 'firebase/firestore';

import { withTimeout } from './timeout';

export const DELETING_KEY = 'faltou:deleting';

export async function isDeleting(uid: string): Promise<boolean> {
  return (await AsyncStorage.getItem(DELETING_KEY)) === uid;
}

export function clearDeleting(): Promise<void> {
  return AsyncStorage.removeItem(DELETING_KEY);
}

/** Apaga só a nuvem; os dados do aparelho ficam. Repetível se falhar no meio. */
export async function eraseAccount(db: Firestore, user: User): Promise<void> {
  await AsyncStorage.setItem(DELETING_KEY, user.uid);
  // Gravação atrasada de uma sincronização anterior não pode recriar o que for apagado.
  await withTimeout(waitForPendingWrites(db));
  const months = await withTimeout(getDocsFromServer(collection(db, 'users', user.uid, 'months')));
  const batch = writeBatch(db);
  months.docs.forEach((month) => batch.delete(month.ref));
  batch.delete(doc(db, 'users', user.uid));
  await withTimeout(batch.commit());
  // Por último: sem a conta não há mais permissão para apagar.
  await withTimeout(deleteUser(user));
  await clearDeleting();
}
