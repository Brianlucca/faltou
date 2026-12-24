import { useState } from 'react';
import { Text, View } from 'react-native';

import { reopenPurchase, setPaid } from '@/domain/data';
import { totalCents } from '@/domain/money';
import { purchaseText } from '@/domain/share';
import type { Purchase } from '@/domain/types';
import { shareText } from '@/services/share';
import { useData } from '@/storage/useData';
import { AmountSheet } from './AmountSheet';
import { leftoverText, paidText } from './amountText';
import { Button } from '@/shared/ui/Button';
import { plural } from '@/shared/lib/format';
import { PriceTag } from '@/shared/ui/PriceTag';

export function FinishedFooter({ purchase }: { purchase: Purchase }) {
  const { update } = useData();
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const { id, items } = purchase;
  const reopen = () =>
    update((data) => reopenPurchase(data, id)).catch(() => setError('Não consegui salvar no aparelho. Tente de novo.'));
  const share = () => shareText(purchaseText(purchase)).catch(() => setError('Não consegui compartilhar aqui.'));

  return (
    <>
      {error && <Text className="text-caption text-missing">{error}</Text>}
      <PriceTag
        caption={`${plural(items.length, 'item', 'itens')} · fechada`}
        cents={totalCents(items)}
        detail={[leftoverText(purchase), paidText(purchase)].filter(Boolean).join('\n')}
        hint="Mudar o valor pago"
        onPress={() => setPaying(true)}
      />
      <View className="flex-row flex-wrap gap-2.5">
        <Button label="Compartilhar" icon="share-2" variant="ghost" className="grow" onPress={share} />
        <Button label="Reabrir compra" variant="ghost" className="grow" onPress={reopen} />
      </View>
      {paying && (
        <AmountSheet
          title="Valor pago"
          label="Pago no caixa"
          note="Para conferir se o caixa cobrou o mesmo que o app somou."
          initial={purchase.paid?.cents ?? null}
          onSave={(cents) => update((data) => setPaid(data, id, cents))}
          onClose={() => setPaying(false)}
        />
      )}
    </>
  );
}
