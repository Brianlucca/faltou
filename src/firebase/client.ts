import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { getFirestore, type Firestore } from 'firebase/firestore';

import { firebaseConfig } from './config';

type Services = {
  auth: Auth;
  db: Firestore;
  /** `null` sem `EXPO_PUBLIC_FIREBASE_DATABASE_URL`. */
  realtime: Database | null;
};

let services: Services | null = null;

export function getFirebase(): Services | null {
  if (!firebaseConfig) return null;
  if (services) return services;

  const fresh = getApps().length === 0;
  const app = fresh ? initializeApp(firebaseConfig) : getApp();
  const auth = fresh
    ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
    : getAuth(app);

  services = {
    auth,
    db: getFirestore(app),
    realtime: firebaseConfig.databaseURL ? getDatabase(app) : null,
  };
  return services;
}
