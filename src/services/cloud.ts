import { firebaseCloud } from '../firebase/cloud';

export type User = { uid: string; email: string | null };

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
  /** Rejeitam com `Error` de mensagem em português. */
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Envia o link para criar senha nova; resolve igual com ou sem conta nesse e-mail. */
  resetPassword: (email: string) => Promise<void>;
  /** Exige internet e a senha. Apaga só a nuvem. */
  deleteAccount: (password: string) => Promise<void>;
  deletionPending: () => Promise<boolean>;
  /** `null` sem usuário logado. */
  idToken: () => Promise<string | null>;
  sync: (uid: string) => Promise<SyncResult>;
};

/** `null` sem configuração: o app fica só no aparelho. */
export function getCloud(): Cloud | null {
  return firebaseCloud();
}
