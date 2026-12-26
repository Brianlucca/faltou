import { Text, View } from 'react-native';

import { formatCents } from '@/domain/money';
import { monthLabel } from '@/domain/month';
import type { MonthKey, Unit } from '@/domain/types';

import { monthText, unitName } from './priceText';

type Props = { unitCents: number | null; unit: Unit; month: MonthKey; priceMonth?: MonthKey; muted?: boolean };

export function spokenMeta({ unitCents, unit, month, priceMonth = month }: Props): string {
  const bought = `última compra em ${monthLabel(month)}`;
  if (unitCents === null) return `${bought}, sem preço`;
  const since = priceMonth === month ? '' : ` em ${monthLabel(priceMonth)}`;
  return `${bought}, ${formatCents(unitCents)} por ${unitName(unit)}${since}`;
}

export function PriceMeta({ unitCents, unit, month, priceMonth = month, muted }: Props) {
  return (
    <View className="items-end">
      {unitCents === null ? (
        <Text className="text-caption text-muted">sem preço</Text>
      ) : (
        <Text className={`text-body font-bold tabular-nums ${muted ? 'text-muted' : 'text-ink'}`}>
          {formatCents(unitCents)}
          <Text className="text-caption font-normal text-muted">/{unit}</Text>
        </Text>
      )}
      <Text className="text-caption text-muted">{monthText(month)}</Text>
      {unitCents !== null && priceMonth !== month && (
        <Text className="text-caption text-muted">preço de {monthText(priceMonth)}</Text>
      )}
    </View>
  );
}
