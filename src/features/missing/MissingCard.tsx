import { Text, View } from 'react-native';

import type { MissingItem } from '@/domain/missing';
import { formatCents } from '@/domain/money';
import { Button } from '@/shared/ui/Button';
import { priceUnit } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';

type Props = {
  item: MissingItem;
  months: number;
  listed: boolean;
  onList: () => void;
  onSkip?: () => void;
  onTake?: () => void;
};

function lastPaid({ unit, unitCents }: MissingItem): string {
  if (unitCents === null) return 'sem preço';
  const per = priceUnit(unit);
  return `última vez ${formatCents(unitCents)}${per === 'kg' || per === 'L' ? `/${per}` : ''}`;
}

export function MissingCard({ item, months, listed, onList, onSkip, onTake }: Props) {
  return (
    <View className="gap-2 rounded-card border-2 border-dashed border-missing px-3 py-2.5">
      <View>
        <Text className="text-item font-semibold text-ink">{item.name}</Text>
        <Text className="text-caption text-muted">
          em {item.frequency} de {months} {months === 1 ? 'mês' : 'meses'} · {lastPaid(item)}
        </Text>
      </View>
      {onSkip && onTake && (
        <View className="flex-row flex-wrap gap-2">
          <Button label="Este mês não" variant="ghost" className="grow" onPress={onSkip} />
          <Button label="Peguei" icon="plus" variant="soft" className="grow" onPress={onTake} />
        </View>
      )}
      {listed ? (
        <View accessible className="min-h-touch flex-row items-center justify-center gap-2">
          <Icon name="check" tone="ok" size={18} />
          <Text className="text-body font-bold text-ok">Já está na lista</Text>
        </View>
      ) : (
        <Button label="Pôr na lista" icon="list" variant="ghost" onPress={onList} />
      )}
    </View>
  );
}
