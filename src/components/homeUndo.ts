import { useSyncExternalStore } from 'react';

import type { UndoNotice } from './useUndo';

const DURATION = 6000;

let notice: UndoNotice | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function publish(next: UndoNotice | null): void {
  notice = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function current(): UndoNotice | null {
  return notice;
}

/** Desfazer que sobrevive à troca de tela: aparece no início e na compra. */
export function showHomeUndo(message: string, undo: () => Promise<void>): void {
  clearTimeout(timer);
  timer = setTimeout(() => publish(null), DURATION);
  publish({
    message,
    undo: () => {
      publish(null);
      undo().catch(() => publish({ message: 'Não consegui desfazer', undo: () => publish(null) }));
    },
  });
}

export function useHomeUndo(): UndoNotice | null {
  return useSyncExternalStore(subscribe, current);
}
