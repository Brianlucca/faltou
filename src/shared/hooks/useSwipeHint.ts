import { useEffect, useState, useSyncExternalStore } from 'react';

import { loadSwipeHint, saveSwipeHint, type SwipeHintState } from '@/storage/swipeHint';

const MAX_PEEKS = 3;

let state: SwipeHintState | undefined;
let loading = false;
const listeners = new Set<() => void>();

function set(next: SwipeHintState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function change(next: SwipeHintState) {
  set(next);
  saveSwipeHint(next).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const snapshot = () => state;

export function useSwipeHint() {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const [peeked, setPeeked] = useState(false);

  useEffect(() => {
    if (state || loading) return;
    loading = true;
    loadSwipeHint()
      .then(set)
      .catch(() => set({ dismissed: false, peeks: 0 }));
  }, []);

  const visible = !!current && !current.dismissed;

  return {
    visible,
    peek: visible && !peeked && current.peeks < MAX_PEEKS,
    onPeeked: () => {
      setPeeked(true);
      if (state) change({ ...state, peeks: state.peeks + 1 });
    },
    dismiss: () => {
      if (state) change({ ...state, dismissed: true });
    },
  };
}
