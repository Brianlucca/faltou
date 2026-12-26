import { useState, type ReactNode, type Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useColors } from '@/shared/theme/theme';

import { Icon } from './Icon';

type Props = TextInputProps & { label: string; className?: string; trailing?: ReactNode; compact?: boolean; ref?: Ref<TextInputInstance> };

export function Field({ label, className = '', trailing, compact, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const colors = useColors();

  return (
    <View
      className={`${compact ? 'min-h-touch' : 'min-h-[60px]'} flex-row items-center gap-2 rounded-control px-3.5 py-1.5 ${focused ? 'border-[2.5px] border-primary' : 'border-[1.5px] border-field'} ${className}`}>
      {compact && <Icon name="search" tone="muted" size={18} />}
      <View className="flex-1">
      {!compact && <Text className="text-caption text-muted">{label}</Text>}
      <TextInput
        placeholder={compact ? label : undefined}
        {...input}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        className={`p-0 font-semibold tabular-nums text-ink ${compact ? 'text-item' : 'text-[20px]'}`}
      />
      </View>
      {trailing}
    </View>
  );
}
