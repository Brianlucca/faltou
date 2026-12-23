import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; title: string; message: string; children?: ReactNode };

export function EmptyState({ icon, title, message, children }: Props) {
  return (
    <ScrollView contentContainerClassName="grow items-center justify-center gap-3 px-8 py-6">
      <View className="mb-2 h-28 w-28 items-center justify-center rounded-card border-[2.5px] border-dashed border-field">
        <Icon name={icon} tone="muted" size={40} />
      </View>
      <Text className="text-center text-heading font-extrabold text-ink">{title}</Text>
      <Text className="text-center text-body text-muted">{message}</Text>
      {children}
    </ScrollView>
  );
}
