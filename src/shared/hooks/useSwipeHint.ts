import { useEffect, useState, useSyncExternalStore } from 'react';

import { loadSwipeHint, saveSwipeHint, SWIPE_HINT_KEY, type SwipeHintState } from '@/storage/swipeHint';

const MAX_PEEKS = 3;

const states: Record<string, SwipeHintState> = {};
const loading = new Set<string>();
const listeners = new Set<() => void>();

function set(key: string, next: SwipeHintState) {
  states[key] = next;
  listeners.forEach((listener) => listener());
}

function change(key: string, next: SwipeHintState) {
  set(key, next);
  saveSwipeHint(key, next).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSwipeHint(key = SWIPE_HINT_KEY) {
  const snapshot = () => states[key];
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const [peeked, setPeeked] = useState(false);

  useEffect(() => {
    if (states[key] || loading.has(key)) return;
    loading.add(key);
    loadSwipeHint(key)
      .then((saved) => set(key, saved))
      .catch(() => set(key, { dismissed: false, peeks: 0 }));
  }, [key]);

  const visible = !!current && !current.dismissed;

  return {
    visible,
    peek: visible && !peeked && current.peeks < MAX_PEEKS,
    onPeeked: () => {
      setPeeked(true);
      const state = states[key];
      if (state) change(key, { ...state, peeks: state.peeks + 1 });
    },
    dismiss: () => {
      const state = states[key];
      if (state) change(key, { ...state, dismissed: true });
    },
  };
}
