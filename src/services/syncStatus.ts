import { useSyncExternalStore } from 'react';

export type SyncStatus = {
  syncing: boolean;
  /** Desde que o app abriu; `null` se ainda não houve. */
  lastSuccessAt: number | null;
  /** Mensagem em português da última tentativa; `null` se deu certo. */
  error: string | null;
  /** A exclusão da conta parou no meio: a sincronização fica pausada até repetir. */
  deletionPending: boolean;
};

const INITIAL: SyncStatus = { syncing: false, lastSuccessAt: null, error: null, deletionPending: false };

let status = INITIAL;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSyncStatus(): SyncStatus {
  return status;
}

export function setSyncStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  listeners.forEach((listener) => listener());
}

export function resetSyncStatus(): void {
  setSyncStatus(INITIAL);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, getSyncStatus);
}
