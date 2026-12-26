import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { MissingItem } from '@/domain/missing';
import { formatCents } from '@/domain/money';
import { displayName } from '@/shared/lib/displayName';
import { priceUnit } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';
import { SmallButton } from '@/shared/ui/SmallButton';
import { swipeActions } from '@/shared/ui/swipeActions';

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
  return `${formatCents(unitCents)}${per === 'kg' || per === 'L' ? `/${per}` : ''}`;
}

function history(item: MissingItem, months: number): string {
  if (months > 1) return `${lastPaid(item)} · em ${item.frequency} de ${months} meses`;
  return item.unitCents === null ? lastPaid(item) : `última vez ${lastPaid(item)}`;
}

export function MissingRow({ item, months, listed, onList, onSkip, onTake, similar, onSimilar, onSame }: Props) {
  const [open, setOpen] = useState(false);
  const name = displayName(item.name);
  const join = similar ? undefined : onSame;
  const hasMore = Boolean(onTake || onSkip || join);
  const pick = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <View className="border-b border-line py-2">
      <View className="min-h-touch flex-row items-center gap-2.5">
        <View className="flex-1 flex-row flex-wrap items-center justify-end gap-x-2">
          <View accessible {...swipeActions(undefined, onSkip, 'Este mês não')} className="min-w-[112px] flex-1">
            <Text className="text-item font-semibold text-ink">{name}</Text>
            <Text className="text-caption tabular-nums text-muted">
              {history(item, months)}
            </Text>
            {listed && (
              <View className="flex-row items-center gap-1">
                <Icon name="check" tone="ok" size={14} />
                <Text className="text-caption font-bold text-ok">Já está na lista</Text>
              </View>
            )}
          </View>
          {onTake ? (
            <SmallButton solid icon="plus" label="Peguei" accessibilityLabel={`Peguei ${name}`} onPress={onTake} />
          ) : (
            !listed && <SmallButton solid icon="list" label="Pôr na lista" onPress={onList} />
          )}
        </View>
        {hasMore && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mais opções para ${name}`}
            onPress={() => setOpen(true)}
            className="-mr-2 h-touch w-11 items-center justify-center rounded-control active:opacity-70">
            <Icon name="more-horizontal" tone="muted" />
          </Pressable>
        )}
      </View>
      {similar && (
        <View className="items-start">
          <SmallButton
            icon="help-circle"
            label={`Parecido com “${displayName(similar)}”. É o mesmo?`}
            hint="Abre a pergunta"
            className="max-w-full"
            onPress={() => onSimilar?.()}
          />
        </View>
      )}
      {open && (
        <Sheet
          onClose={() => setOpen(false)}
          header={
            <View className="flex-row items-center gap-3">
              <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
                {name}
              </Text>
              <IconButton name="x" label="Fechar" onPress={() => setOpen(false)} />
            </View>
          }>
          {onTake && !listed && <Button variant="ghost" icon="list" label="Pôr na lista" onPress={pick(onList)} />}
          {onSkip && <Button variant="ghost" icon="slash" label="Este mês não" onPress={pick(onSkip)} />}
          {join && <Button variant="ghost" icon="link" label="Juntar com outro nome" onPress={pick(join)} />}
        </Sheet>
      )}
    </View>
  );
}
