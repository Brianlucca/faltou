import { firebaseCloud } from '../firebase/cloud';

export type User = { uid: string; email: string | null };

/** Tudo que o app pede à nuvem. Só `src/firebase` sabe qual é o fornecedor. */
export type Cloud = {
  onUser: (listener: (user: User | null) => void) => () => void;
  /** Rejeitam com `Error` de mensagem em português. */
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** `null` sem usuário logado. */
  idToken: () => Promise<string | null>;
  /** Devolve `true` quando a nuvem trouxe algo novo para o aparelho. */
  sync: (uid: string) => Promise<boolean>;
};

/** `null` sem configuração: o app fica só no aparelho. */
export function getCloud(): Cloud | null {
  return firebaseCloud();
}
