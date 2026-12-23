import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AlertBox } from '../components/Alert';
import { Button } from '../components/Button';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { monthTitle, plural, shortMonth } from '../components/format';
import { Header } from '../components/Header';
import { IconButton } from '../components/IconButton';
import { PastMonthSheet } from '../components/PastMonthSheet';
import { PurchaseRow } from '../components/PurchaseRow';
import { Screen } from '../components/Screen';
import { TextLink } from '../components/TextLink';
import { useNewPurchase } from '../components/useNewPurchase';
import { monthItems, monthsOf, openPurchase, purchasesOf } from '../domain/data';
import { findMissing } from '../domain/missing';
import { formatCents, totalCents } from '../domain/money';
import { monthKeyOf, monthName, previousMonth } from '../domain/month';
import type { Data, MonthKey } from '../domain/types';
import { useData } from '../storage/useData';

let openedCurrent = false;

export default function Home() {
  return <DataGate>{(data) => <HomeScreen data={data} />}</DataGate>;
}

function HomeScreen({ data }: { data: Data }) {
  const { recovered } = useData();
  const { start, failed } = useNewPurchase();
  const [pickingPast, setPickingPast] = useState(false);
  const current = monthKeyOf(new Date());
  const months = monthsOf(data).reverse();
  const hasCurrent = months.includes(current);
  const others = months.filter((key) => key !== current);
  const comparable = months.filter((key) => monthItems(data, key).length > 0).length >= 2;
  const open = openPurchase(data, current)?.id;

  useEffect(() => {
    if (openedCurrent) return;
    openedCurrent = true;
    if (open) router.push(`/compra?id=${open}`);
  }, [open]);

  const previous = previousMonth(current);
  const missingLink = monthItems(data, previous).length ? (
    <Button
      label={`O que faltou em ${monthName(previous)}`}
      variant="ghost"
      onPress={() => router.push(`/faltou?mes=${current}&ver=${previous}`)}
    />
  ) : null;

  return (
    <Screen
      header={
        <Header
          title="Faltou"
          right={<IconButton name="settings" label="Configurações" onPress={() => router.push('/configuracoes')} />}
        />
      }
      footer={
        <>
          {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
          {!hasCurrent && <Button label="Nova compra" icon="plus" onPress={() => start(current)} />}
          {!hasCurrent && missingLink}
          <TextLink label="Lançar um mês passado" onPress={() => setPickingPast(true)} />
        </>
      }>
      {recovered && (
        <View className="px-4 pb-2">
          <AlertBox title="Parte dos dados não pôde ser lida" message="Guardei uma cópia do que estava salvo no aparelho." />
        </View>
      )}
      {months.length === 0 ? (
        <EmptyState
          icon="shopping-cart"
          title="Nenhuma compra ainda"
          message="Anote o que põe no carrinho e veja o total na hora. No mês que vem eu aviso o que faltou."
        />
      ) : (
        <ScrollView contentContainerClassName="px-4 pb-2">
          {hasCurrent && (
            <CurrentCard data={data} month={current}>
              <Button label="Nova compra" icon="plus" className="mt-2" onPress={() => start(current)} />
              {missingLink}
            </CurrentCard>
          )}
          {others.map((key) => (
            <MonthSection
              key={key}
              data={data}
              month={key}
              before={months.find((other) => other < key)}
              onNew={() => start(key)}
            />
          ))}
          {comparable && (
            <Button label="Comparar meses" icon="bar-chart-2" variant="ghost" className="mt-4" onPress={() => router.push('/comparar')} />
          )}
        </ScrollView>
      )}
      {pickingPast && (
        <PastMonthSheet
          current={current}
          onClose={() => setPickingPast(false)}
          onPick={(month) => {
            setPickingPast(false);
            start(month);
          }}
        />
      )}
    </Screen>
  );
}

function CurrentCard({ data, month, children }: { data: Data; month: MonthKey; children: React.ReactNode }) {
  const purchases = purchasesOf(data, month).reverse();
  const missing = findMissing(data, month).items.length;

  return (
    <View className="gap-1.5 rounded-card bg-surface p-4">
      <Text className="text-caption text-muted">
        {monthTitle(month)} {month.slice(0, 4)} · total do mês
      </Text>
      <Text maxFontSizeMultiplier={1.4} className="text-[40px] font-black leading-[46px] tabular-nums text-ink">
        {formatCents(totalCents(monthItems(data, month)))}
      </Text>
      <Text className="text-body text-ink">
        {plural(purchases.length, 'compra', 'compras')}
        {missing > 0 && <Text className="font-bold text-missing"> · {missing} faltando</Text>}
      </Text>
      {purchases.map((purchase) => (
        <PurchaseRow key={purchase.id} purchase={purchase} />
      ))}
      {children}
    </View>
  );
}

function difference(data: Data, month: MonthKey, before?: MonthKey): string {
  if (!before) return 'primeiro mês';
  const delta = totalCents(monthItems(data, month)) - totalCents(monthItems(data, before));
  if (delta === 0) return `igual a ${shortMonth(before)}`;
  return `${formatCents(Math.abs(delta))} a ${delta > 0 ? 'mais' : 'menos'} que ${shortMonth(before)}`;
}

type SectionProps = { data: Data; month: MonthKey; before?: MonthKey; onNew: () => void };

function MonthSection({ data, month, before, onNew }: SectionProps) {
  const year = month.slice(0, 4) === String(new Date().getFullYear()) ? '' : ` ${month.slice(0, 4)}`;

  return (
    <View className="mt-6">
      <View className="flex-row items-end justify-between gap-3">
        <Text accessibilityRole="header" className="flex-1 text-item font-extrabold text-ink">
          {monthTitle(month)}
          {year}
        </Text>
        <View className="items-end">
          <Text className="text-body font-bold tabular-nums text-ink">{formatCents(totalCents(monthItems(data, month)))}</Text>
          <Text className="text-caption text-muted">{difference(data, month, before)}</Text>
        </View>
      </View>
      {purchasesOf(data, month)
        .reverse()
        .map((purchase) => (
          <PurchaseRow key={purchase.id} purchase={purchase} />
        ))}
      <TextLink label={`Nova compra em ${monthName(month)}`} onPress={onNew} />
    </View>
  );
}
