import { Pressable, Text } from 'react-native';

type Props = { label: string; selected?: boolean; onPress: () => void };

export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-touch min-w-[52px] items-center justify-center rounded-full px-3.5 ${selected ? 'bg-ink' : 'bg-surface2'}`}>
      <Text className={`text-body ${selected ? 'font-semibold text-bg' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}
