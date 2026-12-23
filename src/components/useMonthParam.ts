import { useLocalSearchParams } from 'expo-router';

import { isMonthKey, monthKeyOf } from '../domain/month';
import type { MonthKey } from '../domain/types';

export function useMonthParam(): MonthKey {
  const { mes } = useLocalSearchParams<{ mes?: string }>();
  return isMonthKey(mes) ? mes : monthKeyOf(new Date());
}
