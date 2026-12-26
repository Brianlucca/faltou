import { useState } from 'react';
import { Text, View } from 'react-native';

import { renamePurchase } from '@/domain/data';
import type { Purchase } from '@/domain/types';
import { Button } from '@/shared/ui/Button';
import { Field } from '@/shared/ui/Field';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';
import { useData } from '@/storage/useData';

export function MarketSheet({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const { update } = useData();
  const [name, setName] = useState(purchase.name ?? '');
  const [failed, setFailed] = useState(false);

  const save = async () => {
    try {
      await update((data) => renamePurchase(data, purchase.id, name));
      onClose();
    } catch {
      setFailed(true);
    }
  };

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        Qual mercado?
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );

  return (
    <Sheet onClose={onClose} header={header} footer={<Button label="Salvar" icon="check" onPress={save} />}>
      <Field
        label="Nome do mercado"
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        placeholder="Ex.: mercado do bairro"
        maxLength={40}
        returnKeyType="done"
        autoFocus
      />
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
    </Sheet>
  );
}
