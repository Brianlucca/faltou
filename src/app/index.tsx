import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { DataGate } from '@/shared/ui/DataGate';
import { EmptyState } from '@/shared/ui/EmptyState';
import { monthTitle, plural, shortMonth } from '@/shared/lib/format';
import { HomeHeader, type HomeTab } from '@/features/home/HomeHeader';
import { useHomeUndo } from '@/shared/hooks/homeUndo';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { ListTab } from '@/features/home/ListTab';
import { PastMonthSheet } from '@/features/home/PastMonthSheet';
import { PurchaseRow } from '@/features/home/PurchaseRow';
import { Screen } from '@/shared/ui/Screen';
import { SmallButton } from '@/shared/ui/SmallButton';
import { Toast } from '@/shared/ui/Toast';
import { UpdateNotice } from '@/shared/ui/UpdateNotice';
import { useNewPurchase } from '@/features/home/useNewPurchase';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { monthItems, monthsOf, purchasesOf } from '@/domain/data';
import { findMissing } from '@/domain/missing';
import { similarBought } from '@/domain/similar';
import { similarText } from '@/features/missing/similarText';
import { formatCents, totalCents } from '@/domain/money';
import { monthKeyOf, monthName, previousMonth } from '@/domain/month';
import type { Data, MonthKey } from '@/domain/types';
import { useData } from '@/storage/useData';

let lastTab: HomeTab = 'purchases';

export default function Home() {
  return <DataGate>{(data) => <HomeScreen data={data} />}</DataGate>;
}

function HomeScreen({ data }: { data: Data }) {
  const [tab, setTab] = useState(lastTab);
  const changeTab = (next: HomeTab) => {
    lastTab = next;
    setTab(next);
  };

  return tab === 'list' ? <ListTab data={data} onTab={changeTab} /> : <PurchasesTab data={data} onTab={changeTab} />;
}

function PurchasesTab({ data, onTab }: { data: Data; onTab: (tab: HomeTab) => void }) {
  const { recovered } = useData();
  const { start, failed } = useNewPurchase();
  const undo = useHomeUndo();
  const refresh = useRefresh();
  const [pickingPast, setPickingPast] = useState(false);
  const current = monthKeyOf(new Date());
  const months = monthsOf(data).reverse();
  const hasCurrent = months.includes(current);
  const others = months.filter((key) => key !== current);
  const comparable = months.filter((key) => monthItems(data, key).length > 0).length >= 2;
  const priced = months.some((key) => monthItems(data, key).some((item) => !!item.unitCents));

  const previous = previousMonth(current);
  const missingLink = monthItems(data, previous).length ? (
    <Button
      label={`O que faltou em ${monthName(current)}`}
      variant="ghost"
      onPress={() => router.push(`/faltou?mes=${current}`)}
    />
  ) : null;

  return (
    <Screen
      header={<HomeHeader tab="purchases" onTab={onTab} />}
      footer={
        <>
          <Toast notice={undo} />
          {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
          {!hasCurrent && <Button label="Nova compra" icon="plus" onPress={() => start(current)} />}
          {!hasCurrent && missingLink}
          {months.length === 0 && (
            <View className="rounded-card bg-surface px-3.5">
              <ActionRow icon="calendar" label="Lançar um mês passado" onPress={() => setPickingPast(true)} />
            </View>
          )}
        </>
      }>
      <UpdateNotice className="mx-4 mb-2" />
      {recovered && (
        <View className="px-4 pb-2">
          <AlertBox title="Parte dos dados não pôde ser lida" message="Guardei uma cópia do que estava salvo no aparelho." />
        </View>
      )}
      {months.length === 0 ? (
        <EmptyState
          icon="shopping-cart"
          refreshControl={refresh}
          title="Nenhuma compra ainda"
          message="Anote o que põe no carrinho e veja o total na hora. No mês que vem eu aviso o que faltou."
        />
      ) : (
        <ScrollView refreshControl={refresh} contentContainerClassName="px-4 pb-2">
          {hasCurrent && (
            <CurrentCard data={data} month={current} priced={priced}>
              <Button label="Nova compra" icon="plus" className="mt-2" onPress={() => start(current)} />
            </CurrentCard>
          )}
          <View className="mt-3 rounded-card bg-surface px-3.5">
            {comparable && <ActionRow icon="bar-chart-2" label="Comparar meses" onPress={() => router.push('/comparar')} />}
            {priced && !hasCurrent && <ActionRow icon="tag" label="Preços" onPress={() => router.push('/precos')} />}
            <ActionRow icon="calendar" label="Lançar um mês passado" onPress={() => setPickingPast(true)} />
          </View>
          {others.map((key) => (
            <MonthSection
              key={key}
              data={data}
              month={key}
              before={months.find((other) => other < key)}
              onNew={() => start(key)}
            />
          ))}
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

function ActionRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-touch flex-row items-center gap-3 active:opacity-70">
      <Icon name={icon} tone="primary" size={20} />
      <Text className="flex-1 text-body text-ink">{label}</Text>
      <Icon name="chevron-right" tone="muted" size={18} />
    </Pressable>
  );
}

type CardProps = { data: Data; month: MonthKey; priced: boolean; children: React.ReactNode };

function CurrentCard({ data, month, priced, children }: CardProps) {
  const purchases = purchasesOf(data, month).reverse();
  const forgotten = useMemo(() => findMissing(data, month).items, [data, month]);
  const missing = forgotten.length;
  const similar = useMemo(() => similarBought(data, month, forgotten).size, [data, month, forgotten]);

  return (
    <View className="gap-1.5 rounded-card bg-surface p-4">
      <Text className="text-caption text-muted">
        <Text className="text-item font-extrabold text-ink">
          {monthTitle(month)} {month.slice(0, 4)}
        </Text>{' '}
        · total do mês
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.4}
        className="w-full text-[40px] font-black leading-[46px] tabular-nums text-ink">
        {formatCents(totalCents(monthItems(data, month)))}
      </Text>
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="text-body text-ink">{plural(purchases.length, 'compra', 'compras')}</Text>
        {priced && <SmallButton icon="tag" label="Preços" className="" onPress={() => router.push('/precos')} />}
      </View>
      {missing > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Ver o que ainda falta"
          onPress={() => router.push(`/faltou?mes=${month}&ver=${month}`)}
          className="min-h-touch flex-row items-center gap-2 rounded-control border-2 border-dashed border-missing bg-missing-soft px-3 py-2 active:opacity-70">
          <View className="flex-1">
            <Text className="text-body text-ink">
              <Text className="font-bold text-missing">
                {missing} do costume {missing === 1 ? 'falta' : 'faltam'}
              </Text>{' '}
              em {monthName(month)}
            </Text>
            {similar > 0 && <Text className="text-caption font-bold text-primary">{similarText(similar)}</Text>}
          </View>
          <Icon name="chevron-right" size={18} />
        </Pressable>
      )}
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
    <View className="mt-4">
      <View className="flex-row items-center gap-3">
        <Text accessibilityRole="header" className="shrink text-item font-extrabold text-ink">
          {monthTitle(month)}
          {year}
        </Text>
        <SmallButton icon="plus" label="Compra" accessibilityLabel={`Nova compra em ${monthName(month)}`} className="" onPress={onNew} />
        <Text className="flex-1 text-right text-body font-bold tabular-nums text-ink">{formatCents(totalCents(monthItems(data, month)))}</Text>
      </View>
      <Text className="-mt-1.5 text-caption text-muted">{difference(data, month, before)}</Text>
      {purchasesOf(data, month)
        .reverse()
        .map((purchase) => (
          <PurchaseRow key={purchase.id} purchase={purchase} />
        ))}
    </View>
  );
}
