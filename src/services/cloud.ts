import { firebaseCloud } from '../firebase/cloud';

export type SignInMethod = 'password' | 'google';

export type User = { uid: string; email: string | null; methods: SignInMethod[] };

export type SyncResult = {
  /** A nuvem trouxe algo novo para o aparelho. */
  changed: boolean;
  /** Algo não subiu ou não desceu. */
  failed: boolean;
  /** Nada foi gravado: exclusão em curso ou conta que não existe mais. */
  skipped?: 'deleting' | 'gone';
};

/** Tudo que o app pede à nuvem. Só `src/firebase` sabe qual é o fornecedor. */
export type Cloud = {
  onUser: (listener: (user: User | null) => void) => () => void;
  /** Formas de entrar disponíveis neste aparelho. */
  providers: () => SignInMethod[];
  /** Rejeitam com `Error` de mensagem em português. */
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  /** `false` se a pessoa desistiu. */
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  /**
   * Exige internet e confirmação: a senha, ou o Google para conta sem senha.
   * Apaga só a nuvem. `false` se a pessoa desistiu.
   */
  deleteAccount: (password?: string) => Promise<boolean>;
  deletionPending: () => Promise<boolean>;
  /** `null` sem usuário logado. */
  idToken: () => Promise<string | null>;
  sync: (uid: string) => Promise<SyncResult>;
};

/** `null` sem configuração: o app fica só no aparelho. */
export function getCloud(): Cloud | null {
  return firebaseCloud();
}
