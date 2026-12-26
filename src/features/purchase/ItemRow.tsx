import { Pressable, Text, View } from 'react-native';

import { formatCents, lineCents } from '@/domain/money';
import type { Cheaper, PriceChange } from '@/domain/prices';
import type { Item } from '@/domain/types';
import { cheaperNote, summaryText, TRENDS, trendOf } from '@/features/prices/priceText';
import { displayName } from '@/shared/lib/displayName';
import { describeLine } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';
import { swipeActions } from '@/shared/ui/swipeActions';

type Props = { item: Item; change?: PriceChange; cheaper?: Cheaper; onPress?: () => void; onDelete?: () => void };

export function ItemRow({ item, change, cheaper, onPress, onDelete }: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityHint={onPress ? 'Editar item' : undefined}
      disabled={!onPress}
      onPress={onPress}
      {...swipeActions(onPress, onDelete)}
      className="min-h-[60px] flex-row items-center justify-between gap-3 border-b border-line py-2 active:opacity-70">
      <View className="flex-1">
        <Text className="text-item font-semibold text-ink">{displayName(item.name)}</Text>
        <View className="flex-row flex-wrap items-center gap-x-3">
          <Text className="text-caption tabular-nums text-muted">{describeLine(item)}</Text>
          {change && <Change {...change} />}
        </View>
        {cheaper && <Text className="text-caption text-ok">{cheaperNote(cheaper)}</Text>}
      </View>
      {item.unitCents === null ? (
        <View className="rounded-tag border-[1.5px] border-dashed border-field px-2 py-0.5">
          <Text className="text-caption font-medium text-muted">sem preço</Text>
        </View>
      ) : (
        <Text className="text-body font-bold tabular-nums text-ink">{formatCents(lineCents(item))}</Text>
      )}
    </Pressable>
  );
}

function Change({ differenceCents, month }: PriceChange) {
  const trend = TRENDS[trendOf({ differenceCents })];
  return (
    <View className="flex-row items-center gap-1">
      <Icon name={trend.icon} tone={trend.tone} size={14} />
      <Text className={`text-caption font-bold tabular-nums ${trend.text}`}>{summaryText({ differenceCents, since: month }, month)}</Text>
    </View>
  );
}
