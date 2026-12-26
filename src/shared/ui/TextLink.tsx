import { Pressable, Text } from 'react-native';

type Props = { label: string; onPress: () => void; accessibilityLabel?: string };

export function TextLink({ label, onPress, accessibilityLabel }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="min-h-touch items-center justify-center px-3 active:opacity-70">
      <Text className="text-caption text-muted underline">{label}</Text>
    </Pressable>
  );
}
