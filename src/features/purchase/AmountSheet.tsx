import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { IconButton } from '@/shared/ui/IconButton';
import { MoneyField } from '@/shared/ui/MoneyField';
import { Sheet } from '@/shared/ui/Sheet';

type Props = {
  title: string;
  label: string;
  note?: string;
  initial: number | null;
  onSave: (cents: number | null) => Promise<void>;
  onClose: () => void;
};

export function AmountSheet({ title, label, note, initial, onSave, onClose }: Props) {
  const [cents, setCents] = useState(initial);
  const [failed, setFailed] = useState(false);

  const save = async (value: number | null) => {
    try {
      await onSave(value);
      onClose();
    } catch {
      setFailed(true);
    }
  };

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        {title}
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );
  const footer = (
    <>
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <Button label="Salvar" icon="check" onPress={() => save(cents)} />
      {initial !== null && <Button label="Apagar valor" variant="danger" onPress={() => save(null)} />}
    </>
  );

  return (
    <Sheet onClose={onClose} header={header} footer={footer}>
      {note && <Text className="text-caption text-muted">{note}</Text>}
      <MoneyField placeholder="R$ 0,00" label={label} cents={cents} onChange={setCents} autoFocus />
    </Sheet>
  );
}
