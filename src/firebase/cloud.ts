import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import type { Cloud } from '../services/cloud';
import { authMessage } from './authMessage';
import { getFirebase } from './client';
import { syncData } from './sync';

async function translated(action: Promise<unknown>): Promise<void> {
  try {
    await action;
  } catch (error) {
    throw new Error(authMessage(error));
  }
}

export function firebaseCloud(): Cloud | null {
  const firebase = getFirebase();
  if (!firebase) return null;
  const { auth, db } = firebase;

  return {
    onUser: (listener) =>
      onAuthStateChanged(auth, (user) => listener(user && { uid: user.uid, email: user.email })),
    signIn: (email, password) => translated(signInWithEmailAndPassword(auth, email.trim(), password)),
    signUp: (email, password) => translated(createUserWithEmailAndPassword(auth, email.trim(), password)),
    signOut: () => translated(signOut(auth)),
    idToken: async () => {
      await auth.authStateReady();
      return (await auth.currentUser?.getIdToken()) ?? null;
    },
    sync: (uid) => syncData(db, uid),
  };
}
