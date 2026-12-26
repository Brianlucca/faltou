import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { SameProductBanner } from '@/features/sameProduct/SameProductBanner';
import { SameProductSheet } from '@/features/sameProduct/SameProductSheet';
import { Chip } from '@/shared/ui/Chip';
import { DataGate } from '@/shared/ui/DataGate';
import { EmptyState } from '@/shared/ui/EmptyState';
import { displayName } from '@/shared/lib/displayName';
import { formatQuantity, monthTitle } from '@/shared/lib/format';
import { Header } from '@/shared/ui/Header';
import { Screen } from '@/shared/ui/Screen';
import { compareItems, type ComparedItem } from '@/domain/compare';
import { monthItems, monthsOf } from '@/domain/data';
import { itemKeys } from '@/domain/equivalence';
import { formatCents } from '@/domain/money';
import { monthName } from '@/domain/month';
import { itemKey } from '@/domain/normalize';
import { suggestPairs } from '@/domain/similar';
import type { Data, MonthKey } from '@/domain/types';

export default function CompareRoute() {
  return <DataGate>{(data) => <CompareScreen data={data} />}</DataGate>;
}

function CompareScreen({ data }: { data: Data }) {
  const months = monthsOf(data).filter((key) => monthItems(data, key).length > 0);
  const [before, setBefore] = useState(months.at(-2));
  const [after, setAfter] = useState(months.at(-1));
  const [asking, setAsking] = useState(false);
  const allSuggestions = useMemo(() => suggestPairs(data), [data]);
  const header = <Header title="Comparar" onBack={() => router.back()} />;

  if (months.length < 2 || !before || !after) {
    return (
      <Screen header={header}>
        <EmptyState icon="bar-chart-2" title="Falta um mês" message="Com duas compras registradas eu comparo uma com a outra." />
      </Screen>
    );
  }

  const result = compareItems(monthItems(data, before), monthItems(data, after), itemKeys(data));
  const shown = new Set([...monthItems(data, before), ...monthItems(data, after)].map((item) => itemKey(item.name)));
  const suggestions = allSuggestions.filter(({ first, second }) => shown.has(first.key) && shown.has(second.key));

  return (
    <Screen header={header}>
      <ScrollView contentContainerClassName="gap-3 px-4 pb-4">
        <Picker label="De" months={months} value={before} onChange={setBefore} />
        <Picker label="Para" months={months} value={after} onChange={setAfter} />
        <Totals before={before} after={after} result={result} />
        <SameProductBanner count={suggestions.length} onPress={() => setAsking(true)} />
        <Section title={`Só em ${monthName(after)}`} items={result.onlyB} />
        <Section title={`Só em ${monthName(before)}`} items={result.onlyA} />
        {result.both.length > 0 && <Text className="mt-3 text-body font-bold text-muted">Nos dois</Text>}
        {result.both.map(({ a, b }) => (
          <Row key={`${b.name}|${b.unit}`} name={b.name} detail={`${describe(a)}  →  ${describe(b)}`} />
        ))}
      </ScrollView>
      {asking && <SameProductSheet suggestions={suggestions} onClose={() => setAsking(false)} />}
    </Screen>
  );
}

function Picker(props: { label: string; months: MonthKey[]; value: MonthKey; onChange: (month: MonthKey) => void }) {
  return (
    <View className="gap-1">
      <Text className="text-caption text-muted">{props.label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {[...props.months].reverse().map((month) => (
          <Chip
            key={month}
            label={`${monthTitle(month)} ${month.slice(0, 4)}`}
            selected={month === props.value}
            onPress={() => props.onChange(month)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

type TotalsProps = { before: MonthKey; after: MonthKey; result: ReturnType<typeof compareItems> };

function Totals({ before, after, result }: TotalsProps) {
  const { totalA, totalB, differenceCents, percent } = result;
  const rate = percent === null ? '' : ` (${Math.abs(percent).toFixed(1).replace('.', ',')}%)`;
  const summary = differenceCents
    ? `${formatCents(Math.abs(differenceCents))} a ${differenceCents > 0 ? 'mais' : 'menos'}${rate}`
    : 'Mesmo total';

  return (
    <View className="gap-1 rounded-card bg-surface p-4">
      <Total month={before} cents={totalA} />
      <Total month={after} cents={totalB} />
      <Text className="text-heading font-extrabold tabular-nums text-ink">{summary}</Text>
    </View>
  );
}

function Total({ month, cents }: { month: MonthKey; cents: number }) {
  return (
    <View accessible className="flex-row justify-between gap-3">
      <Text className="flex-1 text-body text-ink">{monthTitle(month)}</Text>
      <Text className="text-body font-bold tabular-nums text-ink">{formatCents(cents)}</Text>
    </View>
  );
}

function describe({ quantityMilli, unit, averageCents }: ComparedItem): string {
  const price = averageCents === null ? 'sem preço' : formatCents(averageCents);
  return `${formatQuantity(quantityMilli, unit)} ${unit} · ${price}`;
}

function Section({ title, items }: { title: string; items: ComparedItem[] }) {
  if (!items.length) return null;
  return (
    <View>
      <Text className="mt-3 text-body font-bold text-muted">{title}</Text>
      {items.map((item) => (
        <Row key={`${item.name}|${item.unit}`} name={item.name} detail={describe(item)} />
      ))}
    </View>
  );
}

function Row({ name, detail }: { name: string; detail: string }) {
  return (
    <View className="border-b border-line py-2">
      <Text className="text-item font-semibold text-ink">{displayName(name)}</Text>
      <Text className="text-caption tabular-nums text-muted">{detail}</Text>
    </View>
  );
}
