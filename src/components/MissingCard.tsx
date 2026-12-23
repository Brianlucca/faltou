import { Text, View } from 'react-native';

import type { MissingItem } from '../domain/missing';
import { formatCents } from '../domain/money';
import { Button } from './Button';
import { priceUnit } from './format';

type Props = {
  item: MissingItem;
  months: number;
  onSkip?: () => void;
  onTake?: () => void;
};

function lastPaid({ unit, unitCents }: MissingItem): string {
  if (unitCents === null) return 'sem preço';
  const per = priceUnit(unit);
  return `última vez ${formatCents(unitCents)}${per === 'kg' || per === 'L' ? `/${per}` : ''}`;
}

export function MissingCard({ item, months, onSkip, onTake }: Props) {
  return (
    <View className="gap-2 rounded-card border-2 border-dashed border-missing px-3 py-2.5">
      <View>
        <Text className="text-item font-semibold text-ink">{item.name}</Text>
        <Text className="text-caption text-muted">
          em {item.frequency} de {months} {months === 1 ? 'mês' : 'meses'} · {lastPaid(item)}
        </Text>
      </View>
      {onSkip && onTake && (
        <View className="flex-row gap-2">
          <Button label="Este mês não" variant="ghost" className="flex-1" onPress={onSkip} />
          <Button label="Peguei" icon="plus" variant="soft" className="flex-1" onPress={onTake} />
        </View>
      )}
    </View>
  );
}
