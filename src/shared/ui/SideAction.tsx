import { Pressable, Text } from 'react-native';

import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; label: string; accessibilityLabel: string; onPress: () => void; className?: string; plain?: boolean };

export function SideAction({ icon, label, accessibilityLabel, onPress, className = 'min-w-[76px]', plain }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className={`min-h-touch items-center justify-center gap-0.5 rounded-control px-2 ${plain ? '' : 'border-[1.5px] border-primary'} active:opacity-70 ${className}`}>
      <Icon name={icon} tone="primary" />
      <Text maxFontSizeMultiplier={1.4} className="text-caption font-bold text-primary">
        {label}
      </Text>
    </Pressable>
  );
}
