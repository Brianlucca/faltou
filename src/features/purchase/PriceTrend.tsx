import { useState } from 'react';
import { Text, View } from 'react-native';

import { formatCents, priceUnit } from '@/domain/money';

import { priceChange, priceHistory, type PriceChange } from '@/domain/prices';
import type { Data, Unit } from '@/domain/types';
import { summaryText } from '@/features/prices/priceText';
import { shortMonth } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';
import { SmallButton } from '@/shared/ui/SmallButton';
import { PriceBars } from '@/shared/ui/PriceBars';

type Props = { data: Data; name: string; unit: Unit; unitCents: number | null; purchaseId?: string };

export function PriceTrend({ data, name, unit, unitCents, purchaseId }: Props) {
  const [open, setOpen] = useState(false);
  const change = priceChange(data, { name, unit, unitCents }, purchaseId);
  const history = name.trim() ? priceHistory(data, { name, unit }) : [];
  if (!change && !history.length) return null;

  const per = priceUnit(unit);

  return (
    <View className="gap-1">
      {change && <Difference change={change} />}
      {history.length > 0 && (
        <SmallButton
          icon={open ? 'chevron-up' : 'chevron-down'}
          label="Histórico de preço"
          expanded={open}
          className="self-start"
          onPress={() => setOpen((value) => !value)}
        />
      )}
      {open && (
        <View className="gap-2 rounded-control bg-surface2 p-3">
          <PriceBars
            points={history}
            monthLabel={(month) => `${shortMonth(month)}/${month.slice(2, 4)}`}
            priceLabel={(cents) => `${formatCents(cents)} / ${per}`}
          />
        </View>
      )}
    </View>
  );
}

function Difference({ change }: { change: PriceChange }) {
  const { differenceCents, previousCents, month } = change;
  const summary = summaryText({ differenceCents, since: month }, month);
  const text = differenceCents ? `${summary} (era ${formatCents(previousCents)})` : summary;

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
