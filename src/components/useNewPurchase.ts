import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { addPurchase, createPurchase, emptyPurchase } from '../domain/data';
import type { MonthKey } from '../domain/types';
import { useData } from '../storage/useData';

export function useNewPurchase() {
  const { data, update } = useData();
  const [failed, setFailed] = useState(false);
  const starting = useRef(false);

  const start = async (month: MonthKey) => {
    if (starting.current) return;
    const empty = data && emptyPurchase(data, month);
    if (empty) return router.push(`/compra?id=${empty.id}`);
    starting.current = true;
    const purchase = createPurchase(month);
    try {
      await update((data) => addPurchase(data, purchase));
      setFailed(false);
      router.push(`/compra?id=${purchase.id}`);
    } catch {
      setFailed(true);
    } finally {
      starting.current = false;
    }
  };

  return { start, failed };
}
