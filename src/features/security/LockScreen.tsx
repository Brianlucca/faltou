import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authenticate, saveLock } from '@/services/appLock';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';

type Props = { onUnlock: () => void; onUnprotected: () => void };

export function LockScreen({ onUnlock, onUnprotected }: Props) {
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);

  const unlock = async (allowPassword: boolean) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const result = await authenticate('Abrir o Faltou', allowPassword);
      if (result === 'ok') return onUnlock();
      if (result === 'unprotected') {
        await saveLock(false);
        return onUnprotected();
      }
      setFailed(result === 'failed');
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  };

  const prompted = useRef(false);
  useEffect(() => {
    if (prompted.current) return;
    prompted.current = true;
    unlock(false);
  });

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 16 }}>
      <EmptyState
        icon={failed ? 'alert-circle' : 'lock'}
        title={failed ? 'Digital não reconhecida' : 'Faltou bloqueado'}
        message={failed ? 'Limpe o dedo e tente de novo, ou use a senha do aparelho.' : 'Toque no sensor para abrir.'}
      />
      <View className="gap-2.5 px-4">
        <Button label={failed ? 'Tentar de novo' : 'Usar digital'} onPress={() => unlock(false)} />
        <Button label="Usar senha do aparelho" variant="ghost" onPress={() => unlock(true)} />
      </View>
    </View>
  );
}
