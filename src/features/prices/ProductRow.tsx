import { Pressable, Text, View } from 'react-native';

import { variationAt, type ProductPrices } from '@/domain/prices';
import { displayName } from '@/shared/lib/displayName';
import { Icon } from '@/shared/ui/Icon';

import { PriceMeta, spokenMeta } from './PriceMeta';
import { summaryText, TRENDS, trendOf } from './priceText';

type Props = { product: ProductPrices; onPress: () => void };

export function ProductRow({ product: { name: raw, unit, points, lastMonth }, onPress }: Props) {
  const name = displayName(raw);
  if (!points.length) return <UnpricedRow name={name} onPress={onPress} />;
  const last = points[points.length - 1];
  const variation = variationAt(points);
  const trend = variation && TRENDS[trendOf(variation)];
  const summary = summaryText(variation, last.month);
  const meta = { unitCents: last.unitCents, unit, month: lastMonth ?? last.month, priceMonth: last.month };
  const spoken = summary.charAt(0).toLowerCase() + summary.slice(1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${spokenMeta(meta)}, ${spoken}`}
      accessibilityHint="Ver preço mês a mês"
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-2 border-b border-line py-1.5 active:opacity-70">
      <View className="flex-1">
        <Text className="text-item font-semibold text-ink">{name}</Text>
        {trend && (
          <View className="flex-row items-center gap-1.5">
            <Icon name={trend.icon} tone={trend.tone} size={16} />
            <Text className={`flex-1 text-caption font-bold ${trend.text}`}>{summary}</Text>
          </View>
        )}
      </View>
      <PriceMeta {...meta} />
      <Icon name="chevron-right" tone="muted" size={18} />
    </Pressable>
  );
}

function UnpricedRow({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, sem preço`}
      accessibilityHint="Ver os nomes juntos"
      onPress={onPress}
      className="min-h-[56px] flex-row items-center gap-2 border-b border-line py-1.5 active:opacity-70">
      <Text className="flex-1 text-item font-semibold text-ink">{name}</Text>
      <Text className="text-caption text-muted">sem preço</Text>
      <Icon name="chevron-right" tone="muted" size={18} />
    </Pressable>
  );
}
