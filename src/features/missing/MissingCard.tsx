import { Text, View } from 'react-native';

import type { MissingItem } from '@/domain/missing';
import { formatCents } from '@/domain/money';
import { displayName } from '@/shared/lib/displayName';
import { priceUnit } from '@/shared/lib/format';
import { Icon } from '@/shared/ui/Icon';
import { SmallButton } from '@/shared/ui/SmallButton';
import { TextLink } from '@/shared/ui/TextLink';

type Props = {
  item: MissingItem;
  months: number;
  listed: boolean;
  onList: () => void;
  onSkip?: () => void;
  onTake?: () => void;
  similar?: string;
  onSimilar?: () => void;
  onSame?: () => void;
};

function lastPaid({ unit, unitCents }: MissingItem): string {
  if (unitCents === null) return 'sem preço';
  const per = priceUnit(unit);
  return `última vez ${formatCents(unitCents)}${per === 'kg' || per === 'L' ? `/${per}` : ''}`;
}

export function MissingCard({ item, months, listed, onList, onSkip, onTake, similar, onSimilar, onSame }: Props) {
  const inList = (
    <View accessible className="min-h-touch flex-row items-center gap-1.5">
      <Icon name="check" tone="ok" size={16} />
      <Text className="text-caption font-bold text-ok">Já está na lista</Text>
    </View>
  );
  return (
    <View className="gap-2 rounded-card border-2 border-dashed border-missing px-3 py-2.5">
      <View>
        <Text className="text-item font-semibold text-ink">{displayName(item.name)}</Text>
        <Text className="text-caption text-muted">
          em {item.frequency} de {months} {months === 1 ? 'mês' : 'meses'} · {lastPaid(item)}
        </Text>
      </View>
      {similar && (
        <SmallButton
          icon="help-circle"
          label={`Parecido com “${displayName(similar)}”. É o mesmo?`}
          hint="Abre a pergunta"
          className="self-start"
          onPress={() => onSimilar?.()}
        />
      )}
      <View className="flex-row flex-wrap items-center gap-x-2">
        {onTake ? (
          <SmallButton solid icon="plus" label="Peguei" onPress={onTake} />
        ) : listed ? (
          inList
        ) : (
          <SmallButton solid icon="list" label="Pôr na lista" onPress={onList} />
        )}
        {onSkip && <SmallButton label="Este mês não" onPress={onSkip} />}
      </View>
      {(onTake || (!similar && onSame)) && (
        <View className="-mx-3 -my-1.5 flex-row flex-wrap items-center">
          {onTake && (listed ? <View className="px-3">{inList}</View> : <TextLink label="Pôr na lista" onPress={onList} />)}
          {!similar && onSame && <TextLink label="Juntar com outro nome" onPress={onSame} />}
        </View>
      )}
    </View>
  );
}
