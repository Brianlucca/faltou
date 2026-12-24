import { Pressable, Text, View } from 'react-native';

import type { ListEntry } from '@/domain/types';
import { Icon } from '@/shared/ui/Icon';

type Props = { entry: ListEntry; onToggle: () => void; onDelete: () => void };

export function ListRow({ entry, onToggle, onDelete }: Props) {
  const { name, done } = entry;
  return (
    <View className="min-h-[60px] flex-row items-center gap-1 border-b border-line">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        aria-checked={done}
        accessibilityLabel={name}
        onPress={onToggle}
        className="min-h-[60px] flex-1 flex-row items-center gap-3 py-2 active:opacity-70">
        <View
          className={`h-7 w-7 items-center justify-center rounded-tag border-2 ${done ? 'border-primary bg-primary' : 'border-field'}`}>
          {done && <Icon name="check" tone="onPrimary" size={18} />}
        </View>
        <Text className={`flex-1 text-item font-semibold ${done ? 'text-muted line-through' : 'text-ink'}`}>{name}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Excluir ${name}`}
        onPress={onDelete}
        className="h-touch w-touch items-center justify-center rounded-control active:opacity-70">
        <Icon name="x" tone="muted" size={20} />
      </Pressable>
    </View>
  );
}
