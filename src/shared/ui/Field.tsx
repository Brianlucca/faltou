import { useState, type ReactNode, type Ref } from 'react';
import { Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useColors } from '@/shared/theme/theme';

type Props = TextInputProps & { label: string; className?: string; trailing?: ReactNode; ref?: Ref<TextInputInstance> };

export function Field({ label, className = '', trailing, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const colors = useColors();

  return (
    <View
      className={`min-h-[60px] flex-row items-center gap-2 rounded-control px-3.5 py-1.5 ${focused ? 'border-[2.5px] border-primary' : 'border-[1.5px] border-field'} ${className}`}>
      <View className="flex-1">
      <Text className="text-caption text-muted">{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        className="p-0 text-[20px] font-semibold tabular-nums text-ink"
      />
      </View>
      {trailing}
    </View>
  );
}
