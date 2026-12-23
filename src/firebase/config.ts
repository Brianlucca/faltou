import type { FirebaseOptions } from 'firebase/app';

export function readConfig(env: Record<string, string | undefined>): FirebaseOptions | null {
  const { apiKey, authDomain, projectId, appId, databaseURL } = env;
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return { apiKey, authDomain, projectId, appId, databaseURL: databaseURL || undefined };
}

export const firebaseConfig = readConfig({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
});
