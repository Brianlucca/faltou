import { useState } from 'react';
import { Text, View } from 'react-native';

import { finishPurchase, purchaseName } from '../domain/data';
import { findMissing } from '../domain/missing';
import { totalCents, unpricedCount } from '../domain/money';
import type { Data, Purchase } from '../domain/types';
import { useData } from '../storage/useData';
import { Button } from './Button';
import { listNames, plural } from './format';
import { IconButton } from './IconButton';
import { PriceTag } from './PriceTag';
import { Sheet } from './Sheet';

export function FinishSheet({ data, purchase, onClose }: { data: Data; purchase: Purchase; onClose: () => void }) {
  const { update } = useData();
  const [failed, setFailed] = useState(false);
  const { id, items, month } = purchase;
  const missing = findMissing(data, month).items;
  const unpriced = unpricedCount(items);
  const count = plural(items.length, 'item', 'itens');

  const finish = async () => {
    try {
      await update((current) => finishPurchase(current, id));
      onClose();
    } catch {
      setFailed(true);
    }
  };

  return (
    <Sheet onClose={onClose}>
      <View className="flex-row items-center gap-3">
        <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
          Finalizar {purchaseName(purchase)}?
        </Text>
        <IconButton name="x" label="Fechar" onPress={onClose} />
      </View>
      <PriceTag caption={unpriced ? `${count} · ${unpriced} sem preço (não entra no total)` : count} cents={totalCents(items)} />
      {missing.length > 0 && (
        <View className="rounded-control border-2 border-dashed border-missing bg-missing-soft px-3.5 py-2">
          <Text className="text-body text-ink">
            <Text className="font-bold text-missing">
              {missing.length} do costume {missing.length === 1 ? 'ficou' : 'ficaram'} de fora:
            </Text>{' '}
            {listNames(missing.map((item) => item.name))}
          </Text>
        </View>
      )}
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <Button label="Finalizar compra" icon="check" onPress={finish} />
      <Button label="Continuar comprando" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
