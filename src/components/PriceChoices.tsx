import { Pressable, Text, View } from 'react-native';

import type { LabelPrice } from '../domain/parseLabel';
import { formatCents } from '../domain/money';

type Props = { prices: LabelPrice[]; selected: number | null; onSelect: (price: LabelPrice) => void };

function describe({ kind, minQuantity }: LabelPrice): { title: string; detail: string } {
  if (kind === 'club') return { title: 'Clube', detail: 'só com cadastro na loja' };
  if (kind === 'unit') return { title: 'Unidade', detail: 'preço normal' };
  const detail = minQuantity
    ? `a partir de ${minQuantity} un · muda a quantidade para ${minQuantity}`
    : 'confira a quantidade mínima';
  return { title: 'Atacado', detail };
}

export function PriceChoices({ prices, selected, onSelect }: Props) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Preços lidos" className="gap-2">
      {prices.map((price) => {
        const { title, detail } = describe(price);
        const checked = price.cents === selected;
        return (
          <Pressable
            key={`${price.kind}|${price.cents}`}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            onPress={() => onSelect(price)}
            className={`min-h-[60px] flex-row items-center gap-3 rounded-control border-[1.5px] px-3.5 py-1.5 ${checked ? 'border-primary' : 'border-field'}`}>
            <View className={`h-6 w-6 rounded-full ${checked ? 'border-[7px] border-primary' : 'border-2 border-field'}`} />
            <View className="flex-1">
              <Text className="text-body font-bold text-ink">{title}</Text>
              <Text className="text-caption text-muted">{detail}</Text>
            </View>
            <Text className="text-body font-bold tabular-nums text-ink">{formatCents(price.cents)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
