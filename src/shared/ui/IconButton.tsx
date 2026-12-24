import { Pressable } from 'react-native';

import { Icon, type IconName } from './Icon';

type Props = { name: IconName; label: string; onPress: () => void; onCamera?: boolean };

export function IconButton({ name, label, onPress, onCamera }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`h-touch w-touch items-center justify-center rounded-control active:opacity-70 ${onCamera ? 'bg-[#2a302d]' : 'bg-surface'}`}>
      <Icon name={name} tone={onCamera ? 'white' : 'ink'} />
    </Pressable>
  );
}
