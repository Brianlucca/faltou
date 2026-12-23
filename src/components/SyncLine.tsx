import { Text, View } from 'react-native';

import { useSyncStatus } from '../services/syncStatus';
import { Icon } from './Icon';
import { syncText } from './syncText';

export function SyncLine() {
  const status = useSyncStatus();
  const wrong = status.deletionPending || (!status.syncing && !!status.error);
  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center gap-2">
      <Icon name={wrong ? 'cloud-off' : 'cloud'} tone={wrong ? 'missing' : status.lastSuccessAt ? 'ok' : 'muted'} size={18} />
      <Text className="flex-1 text-caption text-muted">{syncText(status)}</Text>
    </View>
  );
}
