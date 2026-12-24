import { firebaseCloud } from '../firebase/cloud';

export type User = { uid: string; email: string | null };

export type SyncResult = {
  changed: boolean;
  failed: boolean;
  skipped?: 'deleting' | 'gone';
};

export type Cloud = {
  onUser: (listener: (user: User | null) => void) => () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  deletionPending: () => Promise<boolean>;
  idToken: () => Promise<string | null>;
  watch: (uid: string, onChange: () => void) => () => void;
  sync: (uid: string, onTransfer?: () => void) => Promise<SyncResult>;
  revalidate: () => void;
};

export function getCloud(): Cloud | null {
  return firebaseCloud();
}
