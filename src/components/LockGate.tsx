import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState, BackHandler, Modal, View } from 'react-native';

import { shouldLock, startAbsence, type Absence } from '../domain/lock';
import { isLockEnabled, loadLock, takeExcuse } from '../services/appLock';
import { LockedContext } from './LockedContext';
import { LockScreen } from './LockScreen';

type Status = 'loading' | 'locked' | 'open';

export function LockGate({ children, hold }: { children: ReactNode; hold?: boolean }) {
  const [status, setStatus] = useState<Status>('loading');
  const current = useRef(status);
  // As telas só montam depois do primeiro desbloqueio: nada abre antes dele.
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    current.current = status;
  }, [status]);

  useEffect(() => {
    loadLock().then((enabled) => {
      setStatus(enabled ? 'locked' : 'open');
      setOpened(!enabled);
    });
    let away: Absence | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' && current.current === 'open' && isLockEnabled()) {
        away ??= startAbsence(Date.now(), takeExcuse());
      } else if (state === 'active' && away) {
        if (shouldLock(away, Date.now())) setStatus('locked');
        away = null;
      }
    });
    return () => subscription.remove();
  }, []);

  const unlock = () => {
    setStatus('open');
    setOpened(true);
  };

  return (
    <View className="flex-1">
      <LockedContext value={status !== 'open'}>{opened && children}</LockedContext>
      {!opened && <View className="flex-1 bg-bg" />}
      {status === 'locked' && !hold && (
        <Modal visible statusBarTranslucent navigationBarTranslucent onRequestClose={() => BackHandler.exitApp()}>
          <LockScreen
            onUnlock={unlock}
            onUnprotected={() => {
              unlock();
              Alert.alert('Bloqueio desligado', 'O aparelho está sem digital e sem senha.');
            }}
          />
        </Modal>
      )}
    </View>
  );
}
