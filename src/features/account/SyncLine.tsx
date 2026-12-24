import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useSyncStatus } from '@/services/syncStatus';
import { Icon } from '@/shared/ui/Icon';
import { syncText } from './syncText';

const SLOW_SYNC_MS = 1000;

function useSlowSync(syncing: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!syncing) return;
    const timer = setTimeout(() => setSlow(true), SLOW_SYNC_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [syncing]);
  return syncing && slow;
}

export function SyncLine() {
  const status = useSyncStatus();
  const slow = useSlowSync(status.syncing);
  const wrong = status.deletionPending || !!status.error;
  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center gap-2">
      <Icon name={wrong ? 'cloud-off' : 'cloud'} tone={wrong ? 'missing' : status.lastSuccessAt ? 'ok' : 'muted'} size={18} />
      <Text className="flex-1 text-caption text-muted">{syncText({ ...status, syncing: slow })}</Text>
    </View>
  );
}
