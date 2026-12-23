import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { getCloud, type Cloud, type SignInMethod, type User } from './cloud';
import { setSyncStatus } from './syncStatus';

export type { SignInMethod, User };

type Actions = Pick<Cloud, 'signIn' | 'signUp' | 'signInWithGoogle' | 'signOut' | 'deleteAccount'>;

type AuthStore = Actions & {
  /** `false` sem as variáveis do Firebase: a tela deve esconder o login. */
  configured: boolean;
  user: User | null;
  /** Inclui `google` só quando o botão do Google pode funcionar. */
  providers: SignInMethod[];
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
  signInWithGoogle: () => withCloud((cloud) => cloud.signInWithGoogle()),
  signOut: () => withCloud((cloud) => cloud.signOut()),
  deleteAccount: (password) =>
    withCloud(async (cloud) => {
      try {
        return await cloud.deleteAccount(password);
      } finally {
        setSyncStatus({ deletionPending: await cloud.deletionPending() });
      }
    }),
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [providers] = useState<SignInMethod[]>(() => getCloud()?.providers() ?? []);

  useEffect(() => getCloud()?.onUser(setUser), []);

  const configured = getCloud() !== null;

  return <AuthContext value={{ configured, user, providers, ...actions }}>{children}</AuthContext>;
}

export function useAuth(): AuthStore {
  const store = use(AuthContext);
  if (!store) throw new Error('useAuth precisa de AuthProvider');
  return store;
}
