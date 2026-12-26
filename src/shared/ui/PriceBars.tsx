import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { PricePoint } from '@/domain/prices';
import type { MonthKey } from '@/domain/types';

type Props = {
  points: PricePoint[];
  monthLabel: (month: MonthKey) => string;
  priceLabel: (cents: number) => string;
  note?: (point: PricePoint) => ReactNode;
};

export function PriceBars({ points, monthLabel, priceLabel, note }: Props) {
  const highest = Math.max(...points.map((point) => point.unitCents));
  return points.map((point) => (
    <View key={point.month} accessible className="gap-1">
      <View className="flex-row justify-between gap-x-3">
        <Text className="flex-1 text-caption text-ink">
          {monthLabel(point.month)}
          {note && <Text className="text-muted"> · </Text>}
          {note?.(point)}
        </Text>
        <Text className="text-body font-bold tabular-nums text-ink">{priceLabel(point.unitCents)}</Text>
      </View>
      <View className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((point.unitCents / highest) * 100)}%` }} />
    </View>
  ));
}
