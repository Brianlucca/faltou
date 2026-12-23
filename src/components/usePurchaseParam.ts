import { useLocalSearchParams } from 'expo-router';

import { openPurchase, purchasesOf } from '../domain/data';
import type { Data, Purchase } from '../domain/types';
import { useMonthParam } from './useMonthParam';

/** `?id=` aponta a compra; links só com `?mes=` caem na aberta mais recente do mês. */
export function usePurchaseParam(data: Data): Purchase | undefined {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const month = useMonthParam();
  if (id !== undefined) return Object.hasOwn(data.purchases, id) ? data.purchases[id] : undefined;
  return openPurchase(data, month) ?? purchasesOf(data, month).at(-1);
}
