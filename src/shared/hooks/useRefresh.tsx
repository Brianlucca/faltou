import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { useAuth } from '@/services/auth';
import { getCloud } from '@/services/cloud';
import { runSync } from '@/services/CloudSync';
import { useData } from '@/storage/useData';
import { useColors } from '@/shared/theme/theme';

export function useRefresh() {
  const { user } = useAuth();
  const { reload } = useData();
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    const cloud = getCloud();
    try {
      if (cloud && user) await runSync(cloud, user.uid, reload);
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={refresh}
      colors={[colors.primary]}
      tintColor={colors.primary}
      progressBackgroundColor={colors.surface}
    />
  );
}
