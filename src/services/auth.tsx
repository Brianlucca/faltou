import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { getCloud, type Cloud, type User } from './cloud';
import { setSyncStatus } from './syncStatus';

export type { User };

type Actions = Pick<Cloud, 'signIn' | 'signUp' | 'signOut' | 'resetPassword' | 'deleteAccount'>;

type AuthStore = Actions & {
  /** `false` sem as variáveis do Firebase: a tela deve esconder o login. */
  configured: boolean;
  user: User | null;
};

const AuthContext = createContext<AuthStore | null>(null);

async function withCloud<T>(action: (cloud: Cloud) => Promise<T>): Promise<T> {
  const cloud = getCloud();
  if (!cloud) throw new Error('A nuvem não está configurada');
  return action(cloud);
}

const actions: Actions = {
  signIn: (email, password) => withCloud((cloud) => cloud.signIn(email, password)),
  signUp: (email, password) => withCloud((cloud) => cloud.signUp(email, password)),
  signOut: () => withCloud((cloud) => cloud.signOut()),
  resetPassword: (email) => withCloud((cloud) => cloud.resetPassword(email)),
  deleteAccount: (password) =>
    withCloud(async (cloud) => {
      try {
        await cloud.deleteAccount(password);
      } finally {
        setSyncStatus({ deletionPending: await cloud.deletionPending() });
      }
    }),
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => getCloud()?.onUser(setUser), []);

  const configured = getCloud() !== null;

  return <AuthContext value={{ configured, user, ...actions }}>{children}</AuthContext>;
}

export function useAuth(): AuthStore {
  const store = use(AuthContext);
  if (!store) throw new Error('useAuth precisa de AuthProvider');
  return store;
}
