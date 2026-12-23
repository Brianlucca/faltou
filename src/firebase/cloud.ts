import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

import type { Cloud, SyncResult, User } from '../services/cloud';
import { authMessage } from './authMessage';
import { getFirebase } from './client';
import { CloudError } from './cloudError';
import { clearDeleting, eraseAccount, isDeleting } from './deletion';
import { syncList } from './listSync';
import { syncData } from './sync';
import { withTimeout } from './timeout';

const GONE = ['auth/user-not-found', 'auth/user-token-expired', 'auth/user-disabled'];

let queue: Promise<unknown> = Promise.resolve();

/** Sincronização e exclusão da conta nunca correm juntas. */
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

async function translated<T>(action: () => Promise<T>, fallback?: string): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof CloudError) throw error;
    throw new Error(authMessage(error, fallback));
  }
}

function toUser({ uid, email }: FirebaseUser): User {
  return { uid, email };
}

async function accountExists(auth: Auth, uid: string): Promise<boolean> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user?.uid !== uid) return false;
  try {
    await withTimeout(user.reload());
    return true;
  } catch (error) {
    if (!GONE.includes((error as { code?: string }).code ?? '')) throw error;
    await signOut(auth);
    return false;
  }
}

async function syncAll(db: Firestore, uid: string): Promise<SyncResult> {
  const results = await Promise.allSettled([syncData(db, uid), syncList(db, uid)]);
  return {
    changed: results.some((result) => result.status === 'fulfilled' && result.value),
    failed: results.some((result) => result.status === 'rejected'),
  };
}

export function firebaseCloud(): Cloud | null {
  const firebase = getFirebase();
  if (!firebase) return null;
  const { auth, db } = firebase;

  // Entrar de novo de propósito encerra uma exclusão que ficou pela metade.
  const enter = (action: () => Promise<unknown>) =>
    translated(async () => {
      await action();
      await clearDeleting();
    });

  return {
    onUser: (listener) => onAuthStateChanged(auth, (user) => listener(user && toUser(user))),
    signIn: (email, password) => enter(() => signInWithEmailAndPassword(auth, email.trim(), password)),
    signUp: (email, password) => enter(() => createUserWithEmailAndPassword(auth, email.trim(), password)),
    signOut: () => translated(() => signOut(auth), 'Não consegui sair agora'),
    resetPassword: (email) =>
      translated(async () => {
        auth.languageCode = 'pt-BR';
        try {
          await sendPasswordResetEmail(auth, email.trim());
        } catch (error) {
          // Não revela se o e-mail tem conta.
          if ((error as { code?: string }).code !== 'auth/user-not-found') throw error;
        }
      }, 'Não consegui enviar o link agora'),
    deleteAccount: (password) =>
      translated(async () => {
        const user = auth.currentUser;
        if (!user?.email) throw new CloudError('Entre na conta para excluí-la');
        if (!password) throw new CloudError('Digite a senha para excluir a conta');
        // Também garante que há internet antes de apagar qualquer coisa.
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
        await exclusive(() => eraseAccount(db, user));
      }, 'Não consegui excluir a conta. Verifique a internet e tente de novo.'),
    deletionPending: async () => {
      const uid = auth.currentUser?.uid;
      return uid !== undefined && (await isDeleting(uid));
    },
    idToken: async () => {
      await auth.authStateReady();
      return (await auth.currentUser?.getIdToken()) ?? null;
    },
    sync: (uid) =>
      exclusive(async () => {
        if (await isDeleting(uid)) return { changed: false, failed: false, skipped: 'deleting' };
        if (!(await accountExists(auth, uid))) return { changed: false, failed: false, skipped: 'gone' };
        return syncAll(db, uid);
      }),
  };
}

