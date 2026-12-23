import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Chip } from '../components/Chip';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { formatQuantity, monthTitle } from '../components/format';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import { compareItems, type ComparedItem } from '../domain/compare';
import { monthItems, monthsOf } from '../domain/data';
import { formatCents } from '../domain/money';
import { monthName } from '../domain/month';
import type { Data, MonthKey } from '../domain/types';

export default function CompareRoute() {
  return <DataGate>{(data) => <CompareScreen data={data} />}</DataGate>;
}

function CompareScreen({ data }: { data: Data }) {
  const months = monthsOf(data).filter((key) => monthItems(data, key).length > 0);
  const [before, setBefore] = useState(months.at(-2));
  const [after, setAfter] = useState(months.at(-1));
  const header = <Header title="Comparar" onBack={() => router.back()} />;

  if (months.length < 2 || !before || !after) {
    return (
      <Screen header={header}>
        <EmptyState icon="bar-chart-2" title="Falta um mês" message="Com duas compras registradas eu comparo uma com a outra." />
      </Screen>
    );
  }

  const result = compareItems(monthItems(data, before), monthItems(data, after));

  return (
    <Screen header={header}>
      <ScrollView contentContainerClassName="gap-3 px-4 pb-4">
        <Picker label="De" months={months} value={before} onChange={setBefore} />
        <Picker label="Para" months={months} value={after} onChange={setAfter} />
        <Totals before={before} after={after} result={result} />
        <Section title={`Só em ${monthName(after)}`} items={result.onlyB} />
        <Section title={`Só em ${monthName(before)}`} items={result.onlyA} />
        {result.both.length > 0 && <Text className="mt-3 text-body font-bold text-muted">Nos dois</Text>}
        {result.both.map(({ a, b }) => (
          <Row key={`${b.name}|${b.unit}`} name={b.name} detail={`${describe(a)}  →  ${describe(b)}`} />
        ))}
      </ScrollView>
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
      <Text className="text-body tabular-nums text-ink">
        {monthTitle(before)}: {formatCents(totalA)}
      </Text>
      <Text className="text-body tabular-nums text-ink">
        {monthTitle(after)}: {formatCents(totalB)}
      </Text>
      <Text className="text-heading font-extrabold tabular-nums text-ink">{summary}</Text>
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
      <Text className="text-item font-semibold text-ink">{name}</Text>
      <Text className="text-caption tabular-nums text-muted">{detail}</Text>
    </View>
  );
}
