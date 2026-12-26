import { useState } from 'react';
import { Text, View } from 'react-native';

import { finishPurchase, isFinished, purchaseName, setPaid } from '@/domain/data';
import { findMissing } from '@/domain/missing';
import { similarBought } from '@/domain/similar';
import { similarText } from '@/features/missing/similarText';
import { totalCents, unpricedCount } from '@/domain/money';
import type { Data, Purchase } from '@/domain/types';
import { useData } from '@/storage/useData';
import { differenceText } from './amountText';
import { NextListButton } from './NextListButton';
import { PurchaseRecap } from './PurchaseRecap';
import { useHomeUndo } from '@/shared/hooks/homeUndo';
import { Toast } from '@/shared/ui/Toast';
import { Button } from '@/shared/ui/Button';
import { displayName } from '@/shared/lib/displayName';
import { listNames, plural } from '@/shared/lib/format';
import { IconButton } from '@/shared/ui/IconButton';
import { MoneyField } from '@/shared/ui/MoneyField';
import { PriceTag } from '@/shared/ui/PriceTag';
import { Sheet } from '@/shared/ui/Sheet';
import { SmallButton } from '@/shared/ui/SmallButton';

type Props = { data: Data; purchase: Purchase; onClose: () => void; onMissing: () => void };

export function FinishSheet({ data, purchase, onClose, onMissing }: Props) {
  const { update } = useData();
  const undo = useHomeUndo();
  const [failed, setFailed] = useState(false);
  const [paid, setPaidCents] = useState(purchase.paid?.cents ?? null);
  const { id, items, month } = purchase;
  const missing = findMissing(data, month).items;
  const similar = similarBought(data, month, missing).size;
  const unpriced = unpricedCount(items);
  const count = plural(items.length, 'item', 'itens');
  const total = totalCents(items);

  const finish = async () => {
    try {
      await update((current) => finishPurchase(setPaid(current, id, paid), id));
    } catch {
      setFailed(true);
    }
  };

  const done = isFinished(purchase);
  const footer = done ? (
    <>
      <Toast notice={undo} />
      <NextListButton purchase={purchase} />
    </>
  ) : (
    <>
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <Button label="Finalizar compra" icon="check" onPress={finish} />
      <Button label="Continuar comprando" variant="ghost" onPress={onClose} />
    </>
  );
  const header = (
    <View className="flex-row items-center gap-3">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        {done ? 'Compra finalizada' : `Finalizar ${purchaseName(purchase)}?`}
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );

  return (
    <Sheet page={done ? 'recap' : 'finish'} onClose={onClose} header={header} footer={footer}>
      {done ? (
        <PurchaseRecap data={data} purchase={purchase} />
      ) : (
        <>
          <PriceTag caption={unpriced ? `${count} · ${unpriced} sem preço (não entra no total)` : count} cents={total} />
          <MoneyField label="Pago no caixa (opcional)" placeholder="R$ 0,00" cents={paid} onChange={setPaidCents} />
          {paid !== null && (
            <Text accessibilityLiveRegion="polite" className="text-caption font-bold text-ink">
              O caixa: {differenceText(paid - total)}.
            </Text>
          )}
          {missing.length > 0 && (
            <View className="rounded-control border-2 border-dashed border-missing bg-missing-soft px-3.5 py-2">
              <Text className="text-body text-ink">
                <Text className="font-bold text-missing">
                  {missing.length} do costume {missing.length === 1 ? 'ficou' : 'ficaram'} de fora:
                </Text>{' '}
                {listNames(missing.map((item) => displayName(item.name)))}
              </Text>
            </View>
          )}
          {similar > 0 && <SmallButton icon="help-circle" label={similarText(similar)} onPress={onMissing} />}
        </>
      )}
    </Sheet>
  );
}
