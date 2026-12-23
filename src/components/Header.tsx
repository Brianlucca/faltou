import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { IconButton } from './IconButton';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
};

export function Header({ title, subtitle, onBack, right }: Props) {
  return (
    <View className="flex-row items-center gap-3 px-4 py-2">
      {onBack && <IconButton name="chevron-left" label="Voltar" onPress={onBack} />}
      <View className="min-h-touch flex-1 justify-center">
        <Text accessibilityRole="header" className="text-title font-extrabold text-ink">
          {title}
        </Text>
        {subtitle && <Text className="text-caption text-muted">{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}
