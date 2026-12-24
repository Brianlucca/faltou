import { Pressable, Text } from 'react-native';

import { Icon, type IconName } from './Icon';
import type { Tone } from '@/shared/theme/theme';

const VARIANTS = {
  primary: { box: 'min-h-action bg-primary', text: 'text-on-primary text-item', tone: 'onPrimary' },
  soft: { box: 'min-h-touch bg-primary', text: 'text-on-primary text-body', tone: 'onPrimary' },
  ghost: { box: 'min-h-touch border-[1.5px] border-field', text: 'text-ink text-body', tone: 'ink' },
  camera: { box: 'min-h-touch border-[1.5px] border-[#8b9a91]', text: 'text-white text-body', tone: 'white' },
  danger: { box: 'min-h-touch', text: 'text-missing text-body', tone: 'missing' },
  destroy: { box: 'min-h-action bg-missing', text: 'text-on-primary text-item', tone: 'onPrimary' },
  off: { box: 'min-h-action bg-surface2', text: 'text-muted text-body', tone: 'muted' },
} satisfies Record<string, { box: string; text: string; tone: Tone }>;

type Props = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  icon?: IconName;
  disabled?: boolean;
  className?: string;
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, className = '' }: Props) {
  const style = VARIANTS[disabled ? 'off' : variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`flex-row items-center justify-center gap-2 rounded-control px-4 py-2 active:opacity-70 ${style.box} ${className}`}>
      {icon && <Icon name={icon} tone={style.tone} />}
      <Text className={`shrink text-center font-bold ${style.text}`}>{label}</Text>
    </Pressable>
  );
}
