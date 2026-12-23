import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { getCloud, type Cloud, type User } from './cloud';

export type { User };

type AuthStore = Pick<Cloud, 'signIn' | 'signUp' | 'signOut'> & {
  /** `false` sem as variáveis do Firebase: a tela deve esconder o login. */
  configured: boolean;
  user: User | null;
};

const AuthContext = createContext<AuthStore | null>(null);

async function withCloud(action: (cloud: Cloud) => Promise<void>): Promise<void> {
  const cloud = getCloud();
  if (!cloud) throw new Error('A nuvem não está configurada');
  return action(cloud);
}

const actions = {
  signIn: (email: string, password: string) => withCloud((cloud) => cloud.signIn(email, password)),
  signUp: (email: string, password: string) => withCloud((cloud) => cloud.signUp(email, password)),
  signOut: () => withCloud((cloud) => cloud.signOut()),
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
