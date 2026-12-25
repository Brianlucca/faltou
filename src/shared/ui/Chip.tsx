import { Pressable, Text } from 'react-native';

type Props = { label: string; selected?: boolean; truncate?: boolean; onPress: () => void };

export function Chip({ label, selected, truncate, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-touch min-w-[52px] items-center justify-center rounded-full px-3.5 py-1.5 ${truncate ? 'max-w-[300px]' : ''} ${selected ? 'bg-ink' : 'bg-surface2'}`}>
      <Text
        numberOfLines={truncate ? 1 : undefined}
        ellipsizeMode="middle"
        className={`text-body ${selected ? 'font-semibold text-bg' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}
