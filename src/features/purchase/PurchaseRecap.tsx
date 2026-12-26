import { Text, View } from 'react-native';

import { formatCents, lineCents, priciestItem, totalCents, unpricedCount } from '@/domain/money';
import { monthKeyOf } from '@/domain/month';
import { cheaperElsewhere } from '@/domain/prices';
import type { Data, Purchase } from '@/domain/types';
import { cheaperText } from '@/features/prices/priceText';
import { displayName } from '@/shared/lib/displayName';
import { plural } from '@/shared/lib/format';
import { PriceTag } from '@/shared/ui/PriceTag';

const SAVINGS_SHOWN = 3;

export function PurchaseRecap({ data, purchase }: { data: Data; purchase: Purchase }) {
  const { id, items, month } = purchase;
  const unpriced = unpricedCount(items);
  const count = plural(items.length, 'item', 'itens');
  const priciest = priciestItem(items);
  const savings = cheaperElsewhere(data, id).slice(0, SAVINGS_SHOWN);

  return (
    <>
      <PriceTag caption={unpriced ? `${count} · ${unpriced} sem preço (não entra no total)` : count} cents={totalCents(items)} />
      {priciest && (
        <Text className="text-body text-ink">
          O mais caro: <Text className="font-bold">{displayName(priciest.name)}</Text> ({formatCents(lineCents(priciest))})
        </Text>
      )}
      {savings.length > 0 && (
        <View className="gap-1.5">
          {savings.map((cheaper) => (
            <Text key={cheaper.key} className="text-caption font-bold text-ok">
              {cheaperText(cheaper)}
            </Text>
          ))}
        </View>
      )}
      {month === monthKeyOf(new Date()) && (
        <Text className="text-body text-muted">No mês que vem eu te aviso o que ficar de fora.</Text>
      )}
    </>
  );
}
