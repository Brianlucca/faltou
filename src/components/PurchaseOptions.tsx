import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { purchaseName, removePurchase, renamePurchase } from '../domain/data';
import { formatCents, totalCents } from '../domain/money';
import { monthName } from '../domain/month';
import type { Purchase } from '../domain/types';
import { useData } from '../storage/useData';
import { Button } from './Button';
import { Field } from './Field';
import { plural } from './format';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

export function PurchaseOptions({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const { update } = useData();
  const [name, setName] = useState(purchase.name ?? '');
  const [failed, setFailed] = useState(false);
  const { id, items, month } = purchase;

  const rename = async () => {
    try {
      await update((data) => renamePurchase(data, id, name));
      onClose();
    } catch {
      setFailed(true);
    }
  };
  const remove = async () => {
    try {
      await update((data) => removePurchase(data, id));
    } catch {
      Alert.alert('Não consegui excluir', 'Nada foi apagado. Tente de novo.');
    }
  };
  const confirm = () =>
    Alert.alert(
      `Excluir ${purchaseName(purchase)}?`,
      `${plural(items.length, 'item', 'itens')} (${formatCents(totalCents(items))}) da compra de ${monthName(month)}. As outras compras ficam. Não dá para desfazer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: remove },
      ],
    );

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text className="flex-1 text-heading font-extrabold text-ink">Opções da compra</Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );

  return (
    <Sheet onClose={onClose} header={header}>
      <Field
        label="Nome (opcional)"
        value={name}
        onChangeText={setName}
        placeholder={`Compra ${purchase.number}`}
        maxLength={40}
        returnKeyType="done"
      />
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <Button label="Salvar nome" onPress={rename} />
      <Button label="Excluir compra" icon="trash-2" variant="danger" onPress={confirm} />
    </Sheet>
  );
}
