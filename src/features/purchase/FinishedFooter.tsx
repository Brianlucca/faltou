import { useState } from 'react';

import { setPaid } from '@/domain/data';
import { totalCents } from '@/domain/money';
import type { Purchase } from '@/domain/types';
import { useData } from '@/storage/useData';
import { AmountSheet } from './AmountSheet';
import { leftoverText, paidText } from './amountText';
import { NextListButton } from './NextListButton';
import { plural } from '@/shared/lib/format';
import { PriceTag } from '@/shared/ui/PriceTag';

export function FinishedFooter({ purchase }: { purchase: Purchase }) {
  const { update } = useData();
  const [paying, setPaying] = useState(false);
  const { id, items } = purchase;

  return (
    <>
      <PriceTag
        compact
        caption={`${plural(items.length, 'item', 'itens')} · fechada`}
        cents={totalCents(items)}
        detail={[leftoverText(purchase), paidText(purchase)].filter(Boolean).join('\n')}
        hint="Mudar o valor pago"
        onPress={() => setPaying(true)}
      />
      <NextListButton purchase={purchase} compact />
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
