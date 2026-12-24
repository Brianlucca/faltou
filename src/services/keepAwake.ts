import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef } from 'react';

import { idleWatch } from '@/shared/hooks/idle';

const TAG = 'faltou:compra';
const IDLE_AFTER = 5 * 60_000;

const wake = () => {
  activateKeepAwakeAsync(TAG).catch(() => undefined);
};
const release = () => {
  deactivateKeepAwake(TAG)?.catch(() => undefined);
};

export function useKeepAwakeWhile(active: boolean): () => void {
  const touch = useRef<() => void>(null);

  useEffect(() => {
    if (!active) return;
    const watch = idleWatch(IDLE_AFTER, { onWake: wake, onIdle: release });
    watch.touch();
    touch.current = watch.touch;
    return () => {
      touch.current = null;
      watch.stop();
      release();
    };
  }, [active]);

  return useCallback(() => touch.current?.(), []);
}
