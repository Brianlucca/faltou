import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';

type Props = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  accessibilityLabel?: string;
  hint?: string;
  expanded?: boolean;
  className?: string;
  solid?: boolean;
};

export function SmallButton({ label, onPress, icon, accessibilityLabel, hint, expanded, className = 'self-center', solid }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      accessibilityState={{ expanded }}
      onPress={onPress}
      className={`min-h-touch min-w-touch justify-center active:opacity-70 ${className}`}>
      <View
        className={`flex-row items-center justify-center gap-1.5 rounded-control px-3 py-1.5 ${solid ? 'bg-primary' : 'bg-surface2'}`}>
        {icon && <Icon name={icon} tone={solid ? 'onPrimary' : 'primary'} size={16} />}
        <Text className={`shrink text-caption font-bold ${solid ? 'text-on-primary' : 'text-primary'}`}>{label}</Text>
      </View>
    </Pressable>
  );
}
