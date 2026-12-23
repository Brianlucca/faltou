import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

const TAG = 'faltou:compra';

export function useKeepAwakeWhile(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    activateKeepAwakeAsync(TAG).catch(() => undefined);
    return () => {
      deactivateKeepAwake(TAG)?.catch(() => undefined);
    };
  }, [active]);
}
