import { useCallback, useEffect, useRef, useState } from 'react';

import { idleWatch } from './idle';

export function useIdleOff(enabled: boolean, timeout: number) {
  const [idle, setIdle] = useState(false);
  const extend = useRef<() => void>(null);

  useEffect(() => {
    if (!enabled || idle) return;
    const watch = idleWatch(timeout, { onIdle: () => setIdle(true) });
    watch.touch();
    extend.current = watch.touch;
    return () => {
      extend.current = null;
      watch.stop();
    };
  }, [enabled, idle, timeout]);

  const touch = useCallback(() => extend.current?.(), []);
  const wake = useCallback(() => setIdle(false), []);
  return { idle, touch, wake };
}
