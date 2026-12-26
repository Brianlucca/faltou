import { Text, View } from 'react-native';

import type { Candidate } from '@/domain/similar';
import { PriceMeta, spokenMeta } from '@/features/prices/PriceMeta';
import { displayName } from '@/shared/lib/displayName';

type Props = { position: 'Primeiro' | 'Segundo'; candidate: Candidate };

export function CandidateCard({ position, candidate: { name: raw, unit, unitCents, month, lastMonth } }: Props) {
  const name = displayName(raw);
  const meta = { unitCents, unit, month: lastMonth, priceMonth: month };

  return (
    <View
      accessible
      accessibilityLabel={`${position} nome: ${name}, ${spokenMeta(meta)}`}
      className="flex-row items-center gap-3 rounded-control bg-surface2 px-3 py-2.5">
      <Text className="flex-1 text-item font-semibold text-ink">{name}</Text>
      <PriceMeta {...meta} />
    </View>
  );
}
