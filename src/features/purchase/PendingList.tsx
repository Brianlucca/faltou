import { ScrollView, Text, View } from 'react-native';

import type { ListEntry } from '@/domain/types';
import { displayName } from '@/shared/lib/displayName';
import { Chip } from '@/shared/ui/Chip';

type Props = { entries: ListEntry[]; onPick: (name: string) => void };

export function PendingList({ entries, onPick }: Props) {
  if (!entries.length) return null;
  return (
    <View className="mb-2 gap-1">
      <Text accessibilityRole="header" className="px-4 text-caption font-bold text-ink">
        Falta na lista ({entries.length})
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">
        {entries.map((entry) => (
          <Chip key={entry.id} label={displayName(entry.name)} onPress={() => onPick(entry.name)} />
        ))}
      </ScrollView>
    </View>
  );
}
