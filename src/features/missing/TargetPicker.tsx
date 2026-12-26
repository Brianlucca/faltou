import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';

type Option = { id: string; label: string; finished: boolean };

type Props = {
  name: string;
  reopening: boolean;
  fresh: boolean;
  options: Option[];
  selected?: string;
  onPick: (id: string) => void;
  onNew?: () => void;
};

export function TargetPicker({ name, reopening, fresh, options, selected, onPick, onNew }: Props) {
  const [open, setOpen] = useState(false);
  const lead = reopening ? '“Peguei” reabre' : '“Peguei” vai para';
  const target = `${name}${fresh ? ' (nova)' : ''}`;
  const close = () => setOpen(false);

  if (!options.length) {
    return (
      <Text className="text-caption text-muted">
        {lead} {name}, uma compra nova.
      </Text>
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${lead} ${target}. Trocar de compra`}
        onPress={() => setOpen(true)}
        className="min-h-touch max-w-full justify-center self-center active:opacity-70">
        <View className="flex-row items-center gap-1.5 rounded-control bg-surface2 px-3 py-1.5">
          <Text className="text-caption text-muted">{lead}</Text>
          <Text numberOfLines={1} ellipsizeMode="middle" className="shrink text-caption font-bold text-primary">
            {target}
          </Text>
          <Icon name="chevron-down" tone="primary" size={16} />
        </View>
      </Pressable>
      {open && (
        <Sheet
          onClose={close}
          header={
            <View className="flex-row items-center gap-3">
              <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
                Onde adicionar
              </Text>
              <IconButton name="x" label="Fechar" onPress={close} />
            </View>
          }
          footer={
            onNew && (
              <Button
                variant="ghost"
                icon="plus"
                label="Nova compra"
                onPress={() => {
                  close();
                  onNew();
                }}
              />
            )
          }>
          <View>
            {options.map((option, index) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: option.id === selected }}
                onPress={() => {
                  close();
                  onPick(option.id);
                }}
                className={`min-h-action flex-row items-center gap-3 py-2 active:opacity-70 ${index ? 'border-t border-line' : ''}`}>
                <View className="flex-1">
                  <Text className={`text-body text-ink ${option.id === selected ? 'font-bold' : ''}`}>{option.label}</Text>
                  {option.finished && <Text className="text-caption text-muted">finalizada</Text>}
                </View>
                {option.id === selected && <Icon name="check" tone="primary" />}
              </Pressable>
            ))}
          </View>
        </Sheet>
      )}
    </>
  );
}
