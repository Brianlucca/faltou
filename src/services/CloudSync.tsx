import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useData } from '../storage/useData';
import { useAuth } from './auth';
import { getCloud, type Cloud } from './cloud';
import { resetSyncStatus, setSyncStatus } from './syncStatus';

const DELAY_MS = 800;
const FAILED = 'Não consegui sincronizar. Tento de novo depois.';

function useResume(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setCount((previous) => previous + 1);
    });
    return () => subscription.remove();
  }, []);
  return count;
}

export async function runSync(cloud: Cloud, uid: string, reload: () => Promise<void>): Promise<void> {
  try {
    const { changed, failed, skipped } = await cloud.sync(uid, () => setSyncStatus({ syncing: true }));
    setSyncStatus({
      deletionPending: skipped === 'deleting',
      error: failed ? FAILED : null,
      ...(!failed && !skipped && { lastSuccessAt: Date.now() }),
    });
    if (changed) await reload();
  } catch {
    setSyncStatus({ error: FAILED });
  } finally {
    setSyncStatus({ syncing: false });
  }
}

export function CloudSync() {
  const { user } = useAuth();
  const { data, reload } = useData();
  const resumed = useResume();
  const uid = user?.uid;
  const [remote, setRemote] = useState(0);

  useEffect(() => resetSyncStatus, [uid]);

  useEffect(() => {
    if (!uid) return;
    return getCloud()?.watch(uid, () => setRemote((previous) => previous + 1));
  }, [uid]);

  useEffect(() => {
    const cloud = getCloud();
    if (!cloud || !uid || !data) return;
    const timer = setTimeout(() => runSync(cloud, uid, reload), DELAY_MS);
    return () => clearTimeout(timer);
  }, [uid, data, reload, resumed, remote]);

  return null;
}
