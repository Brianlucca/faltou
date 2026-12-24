import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { clearPending, loadPending, savePending } from '@/storage/pendingReceipt';
import { showHomeUndo } from '@/shared/hooks/homeUndo';

export function usePendingReceipt(purchaseId: string) {
  const [url, setUrl] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadPending(purchaseId)
        .then((saved) => active && setUrl(saved))
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [purchaseId]),
  );

  const discard = () => {
    if (!url) return;
    clearPending(purchaseId)
      .then(() => {
        setUrl(null);
        showHomeUndo('Cupom descartado', () => savePending(purchaseId, url).then(() => setUrl(url)));
      })
      .catch(() => undefined);
  };

  return { url, discard };
}
