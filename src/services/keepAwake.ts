import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

const TAG = 'faltou:compra';

/** Segura a tela acesa enquanto `active`; se o aparelho recusar, o app segue normal. */
export function useKeepAwakeWhile(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    activateKeepAwakeAsync(TAG).catch(() => undefined);
    return () => {
      deactivateKeepAwake(TAG)?.catch(() => undefined);
    };
  }, [active]);
}
