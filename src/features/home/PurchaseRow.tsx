import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { isFinished, purchaseName } from '@/domain/data';
import { formatCents, totalCents } from '@/domain/money';
import type { Purchase } from '@/domain/types';
import { plural, purchaseDate } from '@/shared/lib/format';

export function PurchaseRow({ purchase }: { purchase: Purchase }) {
  'use no memo';
  const { items } = purchase;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/compra?id=${purchase.id}`)}
      className="min-h-[60px] flex-row items-center justify-between gap-3 border-b border-line py-2 active:opacity-70">
      <View className="flex-1">
        <Text className="text-item font-semibold text-ink">{purchaseName(purchase)}</Text>
        <Text className="text-caption text-muted">
          {isFinished(purchase) ? 'finalizada' : 'aberta'} · {plural(items.length, 'item', 'itens')}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-body font-bold tabular-nums text-ink">{formatCents(totalCents(items))}</Text>
        <Text className="text-caption text-muted">{purchaseDate(purchase)}</Text>
      </View>
    </Pressable>
  );
}
