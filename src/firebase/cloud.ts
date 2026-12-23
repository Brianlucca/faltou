import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type AuthCredential,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

import type { Cloud, SignInMethod, SyncResult, User } from '../services/cloud';
import { authMessage } from './authMessage';
import { getFirebase } from './client';
import { CloudError } from './cloudError';
import { clearDeleting, eraseAccount, isDeleting } from './deletion';
import { googleIdToken, googleSignOut, hasGoogle } from './google';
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

function toUser({ uid, email, providerData }: FirebaseUser): User {
  const ids = providerData.map((provider) => provider.providerId);
  const methods: SignInMethod[] = [];
  if (ids.includes('password')) methods.push('password');
  if (ids.includes('google.com')) methods.push('google');
  return { uid, email, methods };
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

async function proof(user: FirebaseUser, password?: string): Promise<AuthCredential | null> {
  const { email, methods } = toUser(user);
  if (methods.includes('password') && email && password) return EmailAuthProvider.credential(email, password);
  if (!methods.includes('google')) throw new CloudError('Digite a senha para excluir a conta');
  const token = await googleIdToken();
  return token ? GoogleAuthProvider.credential(token) : null;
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
    providers: () => (hasGoogle() ? ['password', 'google'] : ['password']),
    signIn: (email, password) => enter(() => signInWithEmailAndPassword(auth, email.trim(), password)),
    signUp: (email, password) => enter(() => createUserWithEmailAndPassword(auth, email.trim(), password)),
    signInWithGoogle: async () => {
      const token = await translated(googleIdToken);
      if (!token) return false;
      await enter(() => signInWithCredential(auth, GoogleAuthProvider.credential(token)));
      return true;
    },
    signOut: () =>
      translated(async () => {
        await googleSignOut();
        await signOut(auth);
      }, 'Não consegui sair agora'),
    deleteAccount: (password) =>
      translated(async () => {
        const user = auth.currentUser;
        if (!user) throw new CloudError('Entre na conta para excluí-la');
        const credential = await proof(user, password);
        if (!credential) return false;
        // Também garante que há internet antes de apagar qualquer coisa.
        await reauthenticateWithCredential(user, credential);
        await exclusive(() => eraseAccount(db, user));
        await googleSignOut();
        return true;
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

