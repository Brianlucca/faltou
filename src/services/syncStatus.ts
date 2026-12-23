import { useSyncExternalStore } from 'react';

export type SyncStatus = {
  syncing: boolean;
  lastSuccessAt: number | null;
  error: string | null;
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
