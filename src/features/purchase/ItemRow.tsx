import { Pressable, Text, View } from 'react-native';

import { formatCents, lineCents } from '@/domain/money';
import type { Item } from '@/domain/types';
import { describeLine } from '@/shared/lib/format';

export function ItemRow({ item, onPress }: { item: Item; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityHint={onPress ? 'Editar item' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[60px] flex-row items-center justify-between gap-3 border-b border-line py-2 active:opacity-70">
      <View className="flex-1">
        <Text className="text-item font-semibold text-ink">{item.name}</Text>
        <Text className="text-caption tabular-nums text-muted">{describeLine(item)}</Text>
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
