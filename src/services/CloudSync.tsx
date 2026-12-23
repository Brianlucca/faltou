import { useEffect } from 'react';

import { useData } from '../storage/useData';
import { useAuth } from './auth';
import { getCloud } from './cloud';

const DELAY_MS = 2000;

let running: Promise<unknown> = Promise.resolve();

export function CloudSync() {
  const { user } = useAuth();
  const { data, reload } = useData();
  const uid = user?.uid;

  useEffect(() => {
    const cloud = getCloud();
    if (!cloud || !uid || !data) return;
    const timer = setTimeout(() => {
      // Falha (sem rede) fica para a próxima mudança ou abertura do app.
      running = running
        .then(async () => {
          if (await cloud.sync(uid)) await reload();
        })
        .catch(() => undefined);
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [uid, data, reload]);

  return null;
}
