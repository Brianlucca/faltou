import { Pressable, Text } from 'react-native';

import { Icon, type IconName } from '@/shared/ui/Icon';

type Props = { icon: IconName; label: string; hint: string; onPress: () => void };

export function NoticeRow({ icon, label, hint, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-3 rounded-control bg-surface px-3.5 py-2 active:opacity-70">
      <Icon name={icon} tone="primary" />
      <Text className="flex-1 text-body font-bold text-ink">{label}</Text>
      <Icon name="chevron-right" tone="muted" size={18} />
    </Pressable>
  );
}
