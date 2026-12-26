import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

export type HelpTopic = { icon: IconName; title: string; lines: string[]; section?: string };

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
          }
          footer={<Button label="Entendi" onPress={close} />}>
          <View>
            {topics.map((topic, index) => (
              <Topic key={topic.title} topic={topic} divided={index > 0 && !topic.section} />
            ))}
          </View>
        </Sheet>
      )}
    </>
  );
}

function Topic({ topic: { icon, title, lines, section }, divided }: { topic: HelpTopic; divided: boolean }) {
  return (
    <>
      {section && (
        <Text accessibilityRole="header" className="mt-2 border-t border-line pt-4 text-caption font-bold text-muted">
          {section}
        </Text>
      )}
      <View accessible className={`flex-row gap-3 py-3.5 ${divided ? 'border-t border-line' : ''}`}>
        <View className="h-10 w-10 items-center justify-center rounded-control bg-surface2">
          <Icon name={icon} tone="primary" size={20} />
        </View>
        <View className="flex-1 gap-1.5">
          <Text className="text-item font-extrabold text-ink">{title}</Text>
          {lines.map((line) => (
            <Text key={line} className="text-body text-muted">
              {line}
            </Text>
          ))}
        </View>
      </View>
    </>
  );
}
