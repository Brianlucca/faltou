import { Text, View } from 'react-native';

import { formatCents } from '@/domain/money';
import { monthLabel, monthName } from '@/domain/month';
import { HISTORY_MONTHS, variationAt, type Cheaper, type ProductPrices } from '@/domain/prices';
import type { Candidate, Choice } from '@/domain/similar';
import { useJoinNames } from '@/features/sameProduct/useJoinNames';
import { displayName } from '@/shared/lib/displayName';
import { Button } from '@/shared/ui/Button';
import { IconButton } from '@/shared/ui/IconButton';
import { PriceBars } from '@/shared/ui/PriceBars';
import { Sheet } from '@/shared/ui/Sheet';
import { Toast } from '@/shared/ui/Toast';

import { JoinedNames } from './JoinedNames';
import { cheaperText, historyText, monthText, TRENDS, trendOf, unitName } from './priceText';

type Props = { product: ProductPrices; cheaper?: Cheaper; choices: Choice[]; known: Map<string, Candidate>; onClose: () => void };

export function HistorySheet({ product: { name, names, joined, unit, points, lastMonth }, cheaper, choices, known, onClose }: Props) {
  const { picking, pick, back, picker, separate, notice } = useJoinNames(name, names[0]!.key, choices);
  const recent = points.slice(-HISTORY_MONTHS).reverse();

  const only = points.length === 1 ? points[0] : undefined;
  const unpricedSince = only && lastMonth && lastMonth !== only.month ? lastMonth : undefined;

  return (
    <Sheet
      page={picking ? 'picker' : 'history'}
      onClose={picking ? back : onClose}
      header={
        picking ? (
          picker.header
        ) : (
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text accessibilityRole="header" className="text-heading font-extrabold text-ink">
                {displayName(name)}
              </Text>
              <Text className="text-caption text-muted">
                {only ? 'Só um preço anotado' : points.length ? `Último preço de cada mês, por ${unit}` : 'Sem preço anotado'}
              </Text>
            </View>
            <IconButton name="x" label="Fechar" onPress={onClose} />
          </View>
        )
      }
      footer={picking ? undefined : <Toast notice={notice} />}>
      {picking ? (
        picker.body
      ) : (
        <>
          {only && (
            <View
              accessible
              accessibilityLabel={`${formatCents(only.unitCents)} por ${unitName(unit)} em ${monthLabel(only.month)}${unpricedSince ? `, última compra em ${monthLabel(unpricedSince)} sem preço` : ''}`}
              className="rounded-control bg-surface2 px-3 py-3">
              <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
                <Text className="text-title font-extrabold tabular-nums text-ink">
                  {formatCents(only.unitCents)}
                  <Text className="text-caption font-normal text-muted">/{unit}</Text>
                </Text>
                <Text className="text-item font-bold text-ink">{monthText(only.month)}</Text>
              </View>
              {unpricedSince && <Text className="text-caption text-muted">Última compra em {monthText(unpricedSince)}, sem preço</Text>}
            </View>
          )}
          {points.length > 1 && (
            <PriceBars
              points={recent}
              monthLabel={(month) => `${monthName(month)}/${month.slice(2, 4)}`}
              priceLabel={formatCents}
              note={(point) => <Note points={points} index={points.indexOf(point)} />}
            />
          )}
          {cheaper && (
            <Text className="text-caption font-bold text-ok">
              Em {monthText(points.at(-1)!.month)}, {cheaperText(cheaper)}
            </Text>
          )}
          <JoinedNames names={joined} known={known} onSeparate={separate} />
          {choices.length > 0 && <Button label="Juntar com outro nome" icon="link" variant="ghost" onPress={pick} />}
        </>
      )}
    </Sheet>
  );
}

function Note({ points, index }: { points: ProductPrices['points']; index: number }) {
  const variation = variationAt(points, index);
  const color = variation ? TRENDS[trendOf(variation)].text : 'text-muted';
  return <Text className={`text-caption ${color}`}>{historyText(variation)}</Text>;
}
