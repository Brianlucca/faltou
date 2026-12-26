import { useMemo } from 'react';

import { priceUnit } from '@/domain/money';
import { itemKey } from '@/domain/normalize';
import { joinedNames, priceProducts, sizeOfItem } from '@/domain/prices';
import { latestByName, otherRows, sameChoices, type Choice } from '@/domain/similar';
import type { Data, ItemDraft } from '@/domain/types';

import { useJoinNames } from './useJoinNames';

type Priced = Pick<ItemDraft, 'name' | 'unit' | 'unitCents'>;

function choicesOf(data: Data, { name, unit, unitCents }: Priced): Choice[] {
  const key = itemKey(name);
  const per = priceUnit(unit);
  const size = sizeOfItem(data, name, unit);
  const products = priceProducts(data);
  const variant = [per, size].filter(Boolean).join('|');
  const own = products.find((row) => row.variant === variant && row.names.some((other) => other.key === key));
  const others = sameChoices(data)(key, unitCents ? { unit: per, size } : undefined);
  return own ? [...others, ...otherRows(products, own)] : others;
}

export function useItemJoin(data: Data, { name, unit, unitCents }: ItemDraft, enabled: boolean) {
  const key = itemKey(name);
  const choices = useMemo(
    () => (enabled ? choicesOf(data, { name, unit, unitCents }) : []),
    [data, name, unit, unitCents, enabled],
  );
  const known = useMemo(() => (enabled ? latestByName(data) : new Map()), [data, enabled]);
  const join = useJoinNames(name, key, choices);
  const joined = enabled ? joinedNames(data, key) : [];
  return { ...join, joined, known, canPick: choices.length > 0 };
}
