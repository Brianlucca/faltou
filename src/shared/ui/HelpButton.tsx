import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

export type HelpTopic = { title: string; text: string };

export function HelpButton({ title, topics }: { title: string; topics: HelpTopic[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ajuda: ${title}`}
        onPress={() => setOpen(true)}
        className="h-touch w-touch items-center justify-center rounded-control active:opacity-70">
        <Icon name="help-circle" tone="muted" />
      </Pressable>
      {open && (
        <Sheet
          onClose={close}
          header={
            <View className="flex-row items-center gap-3">
              <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
                {title}
              </Text>
              <IconButton name="x" label="Fechar" onPress={close} />
            </View>
          }>
          {topics.map((topic) => (
            <View key={topic.title} accessible>
              <Text className="text-body font-bold text-ink">{topic.title}</Text>
              <Text className="text-body text-muted">{topic.text}</Text>
            </View>
          ))}
        </Sheet>
      )}
    </>
  );
}
