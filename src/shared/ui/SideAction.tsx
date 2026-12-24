import { Pressable, Text } from 'react-native';

import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; label: string; accessibilityLabel: string; onPress: () => void; className?: string };

export function SideAction({ icon, label, accessibilityLabel, onPress, className = 'min-w-[76px]' }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className={`min-h-touch items-center justify-center gap-0.5 rounded-control border-[1.5px] border-primary px-2 active:opacity-70 ${className}`}>
      <Icon name={icon} tone="primary" />
      <Text maxFontSizeMultiplier={1.4} className="text-caption font-bold text-primary">
        {label}
      </Text>
    </Pressable>
  );
}
