import { Pressable, Text, View } from 'react-native';

import { formatCents, lineCents } from '@/domain/money';
import type { ItemDraft } from '@/domain/types';
import { displayName } from '@/shared/lib/displayName';
import { describeLine } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';

export type Row = ItemDraft & { checked: boolean; doubtful: boolean; printedCents: number | null };

type Props = { row: Row; onToggle: () => void; onEdit: () => void };

export function ReviewRow({ row, onToggle, onEdit }: Props) {
  return (
    <View
      className={`min-h-[60px] flex-row items-center gap-1 py-2 ${row.doubtful ? 'rounded-control bg-missing-soft px-2' : 'border-b border-line'}`}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: row.checked }}
        accessibilityLabel={displayName(row.name)}
        onPress={onToggle}
        className="h-touch w-touch items-center justify-center">
        <View
          className={`h-7 w-7 items-center justify-center rounded-tag border-2 ${row.checked ? 'border-primary bg-primary' : 'border-field'}`}>
          {row.checked && <Icon name="check" tone="onPrimary" size={18} />}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityHint="Corrigir linha" onPress={onEdit} className="min-h-touch flex-1 flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-item font-semibold text-ink">{displayName(row.name)}</Text>
          <Text className="text-caption tabular-nums text-muted">{describeLine(row)}</Text>
          {row.doubtful && <Text className="text-caption text-missing">Confira esta linha</Text>}
        </View>
        <Text className="text-body font-bold tabular-nums text-ink">{formatCents(lineCents(row))}</Text>
        <Icon name="edit-2" tone="primary" size={18} />
      </Pressable>
    </View>
  );
}
