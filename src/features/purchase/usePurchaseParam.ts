import { useLocalSearchParams } from 'expo-router';

import { openPurchase, purchasesOf } from '@/domain/data';
import type { Data, Purchase } from '@/domain/types';
import { useMonthParam } from '@/shared/hooks/useMonthParam';

export function usePurchaseParam(data: Data): Purchase | undefined {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const month = useMonthParam();
  if (id !== undefined) return Object.hasOwn(data.purchases, id) ? data.purchases[id] : undefined;
  return openPurchase(data, month) ?? purchasesOf(data, month).at(-1);
}
