import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatCents, priceUnit } from '@/domain/money';
import { monthKeyOf, monthName } from '@/domain/month';
import { priceChange, priceHistory, type PriceChange } from '@/domain/prices';
import type { Data, Unit } from '@/domain/types';
import { shortMonth } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';

type Props = { data: Data; name: string; unit: Unit; unitCents: number | null; purchaseId?: string };

export function PriceTrend({ data, name, unit, unitCents, purchaseId }: Props) {
  const [open, setOpen] = useState(false);
  const change = priceChange(data, { name, unit, unitCents }, purchaseId);
  const history = name.trim() ? priceHistory(data, { name, unit }) : [];
  if (!change && !history.length) return null;

  const highest = Math.max(...history.map((point) => point.unitCents));
  const per = priceUnit(unit);

  return (
    <View className="gap-1">
      {change && <Difference change={change} />}
      {history.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((value) => !value)}
          className="min-h-touch flex-row items-center gap-2">
          <Icon name={open ? 'chevron-up' : 'chevron-down'} tone="primary" size={18} />
          <Text className="flex-1 text-body font-bold text-primary">Histórico de preço</Text>
        </Pressable>
      )}
      {open && (
        <View className="gap-2 rounded-control bg-surface2 p-3">
          {history.map((point) => (
            <View key={point.month} accessible className="gap-1">
              <View className="flex-row flex-wrap justify-between gap-x-3">
                <Text className="text-caption text-ink">
                  {shortMonth(point.month)}/{point.month.slice(2, 4)}
                </Text>
                <Text className="text-caption font-bold tabular-nums text-ink">
                  {formatCents(point.unitCents)} / {per}
                </Text>
              </View>
              <View className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((point.unitCents / highest) * 100)}%` }} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Difference({ change }: { change: PriceChange }) {
  const { differenceCents, previousCents, month } = change;
  const thisMonth = month === monthKeyOf(new Date());
  const value = formatCents(Math.abs(differenceCents));
  const text = !differenceCents
    ? `Mesmo preço ${thisMonth ? 'da última compra' : `de ${monthName(month)}`}`
    : `${differenceCents > 0 ? 'Subiu' : 'Baixou'} ${value} desde ${thisMonth ? 'a última compra' : monthName(month)} (era ${formatCents(previousCents)})`;

  return (
    <View accessibilityLiveRegion="polite" className="flex-row items-center gap-2">
      <Icon
        name={!differenceCents ? 'minus' : differenceCents > 0 ? 'trending-up' : 'trending-down'}
        tone={!differenceCents ? 'muted' : differenceCents > 0 ? 'missing' : 'ok'}
        size={18}
      />
      <Text className={`flex-1 text-caption font-bold ${!differenceCents ? 'text-muted' : differenceCents > 0 ? 'text-missing' : 'text-ok'}`}>
        {text}
      </Text>
    </View>
  );
}
