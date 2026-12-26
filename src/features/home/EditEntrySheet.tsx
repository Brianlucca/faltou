import { useState } from 'react';
import { Text, View } from 'react-native';

import type { ListEntry } from '@/domain/types';
import { Button } from '@/shared/ui/Button';
import { Field } from '@/shared/ui/Field';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';

type Props = {
  entry: ListEntry;
  onSave: (id: string, name: string) => Promise<string | null>;
  onClose: () => void;
};

export function EditEntrySheet({ entry, onSave, onClose }: Props) {
  const [name, setName] = useState(entry.name);
  const [error, setError] = useState<string | null>(null);
  const save = async () => setError(await onSave(entry.id, name));

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        Editar item
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );

  return (
    <Sheet onClose={onClose} header={header} footer={<Button label="Salvar" icon="check" disabled={!name.trim()} onPress={save} />}>
      <Field label="Nome do item" value={name} onChangeText={setName} onSubmitEditing={save} maxLength={60} returnKeyType="done" autoFocus />
      {error && <Text className="text-caption text-missing">{error}</Text>}
    </Sheet>
  );
}
