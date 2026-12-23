import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { FinishedFooter } from '../components/FinishedFooter';
import { monthTitle, plural, shortDate } from '../components/format';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { IconButton } from '../components/IconButton';
import { ItemRow } from '../components/ItemRow';
import { MonthSheets, type SheetState } from '../components/MonthSheets';
import { PriceTag } from '../components/PriceTag';
import { PurchaseOptions } from '../components/PurchaseOptions';
import { Screen } from '../components/Screen';
import { Toast } from '../components/Toast';
import { useItemActions } from '../components/useItemActions';
import { usePurchaseParam } from '../components/usePurchaseParam';
import { isFinished, purchaseName } from '../domain/data';
import { findMissing } from '../domain/missing';
import { totalCents, unpricedCount } from '../domain/money';
import { monthKeyOf } from '../domain/month';
import type { Data, MonthKey, Purchase } from '../domain/types';

export default function PurchaseRoute() {
  return <DataGate>{(data) => <PurchaseGate data={data} />}</DataGate>;
}

function PurchaseGate({ data }: { data: Data }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const purchase = usePurchaseParam(data);
  const found = purchase?.id;

  // Fixa o id na URL: finalizar não pode fazer um link por mês pular para outra compra.
  useEffect(() => {
    if (!found) router.dismissTo('/');
    else if (found !== id) router.setParams({ id: found });
  }, [found, id]);

  return purchase ? <PurchaseScreen key={purchase.id} data={data} purchase={purchase} /> : null;
}

function PurchaseScreen({ data, purchase }: { data: Data; purchase: Purchase }) {
  const { adicionar } = useLocalSearchParams<{ adicionar?: string }>();
  const [chosen, setSheet] = useState<SheetState>(null);
  const [options, setOptions] = useState(false);
  const actions = useItemActions(purchase.id);
  const { id, month, items } = purchase;
  const finished = isFinished(purchase);
  const sheet: SheetState = finished ? null : (chosen ?? (adicionar ? { kind: 'add' } : null));

  const changeSheet = (next: SheetState) => {
    if (adicionar) router.setParams({ adicionar: undefined });
    setSheet(next);
  };
  const openReceipt = () => router.push(`/cupom?id=${id}`);
  const unpriced = unpricedCount(items);
  const count = items.length ? plural(items.length, 'item', 'itens') : 'nenhum item';

  return (
    <Screen
      header={
        <Header
          title={purchaseName(purchase)}
          subtitle={`${monthTitle(month)} ${month.slice(0, 4)}${finished ? ` · finalizada em ${shortDate(purchase.finished!.at)}` : ''}`}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          right={
            <View className="flex-row gap-1">
              {!finished && <IconButton name="maximize" label="Ler QR do cupom fiscal" onPress={openReceipt} />}
              <IconButton name="more-horizontal" label="Opções da compra" onPress={() => setOptions(true)} />
            </View>
          }
        />
      }
      footer={
        finished ? (
          <FinishedFooter id={id} count={items.length} cents={totalCents(items)} />
        ) : (
          <>
            {!sheet && <Toast notice={actions.notice} />}
            <PriceTag caption={unpriced ? `${count} · ${unpriced} sem preço` : count} cents={totalCents(items)} />
            <View className="flex-row gap-2.5">
              <Button label="Adicionar item" icon="plus" className="flex-1" onPress={() => changeSheet({ kind: 'add' })} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ler etiqueta ou código de barras com a câmera"
                onPress={() => changeSheet({ kind: 'scan' })}
                className="w-[76px] items-center justify-center gap-0.5 rounded-control border-[1.5px] border-primary">
                <Icon name="camera" tone="primary" />
                <Text className="text-caption font-bold text-primary">Câmera</Text>
              </Pressable>
            </View>
            <Button
              label="Finalizar compra"
              icon="check"
              variant="ghost"
              disabled={!items.length}
              onPress={() => changeSheet({ kind: 'finish' })}
            />
          </>
        )
      }>
      {items.length === 0 ? (
        <EmptyState icon="shopping-cart" title="Carrinho vazio" message="Adicione item por item, ou leia o QR do cupom depois de pagar.">
          {!finished && <Button label="Ler QR do cupom" icon="maximize" variant="ghost" className="self-stretch" onPress={openReceipt} />}
        </EmptyState>
      ) : (
        <ScrollView contentContainerClassName="px-4 pb-2">
          {finished && <FinishedNotice />}
          {(finished || month === monthKeyOf(new Date())) && <MissingBanner data={data} month={month} id={id} finished={finished} />}
          {items.map((item) => (
            <ItemRow key={item.id} item={item} onPress={finished ? undefined : () => changeSheet({ kind: 'edit', item })} />
          ))}
        </ScrollView>
      )}
      <MonthSheets data={data} purchase={purchase} state={sheet} onChange={changeSheet} actions={actions} />
      {options && <PurchaseOptions purchase={purchase} onClose={() => setOptions(false)} />}
    </Screen>
  );
}

function FinishedNotice() {
  return (
    <View className="mb-2 flex-row items-center gap-3 rounded-control bg-surface px-3.5 py-2.5">
      <Icon name="check-circle" tone="ok" />
      <View className="flex-1">
        <Text className="text-body font-bold text-ink">Compra finalizada</Text>
        <Text className="text-caption text-muted">Reabra para mudar algo.</Text>
      </View>
    </View>
  );
}

function MissingBanner({ data, month, id, finished }: { data: Data; month: MonthKey; id: string; finished: boolean }) {
  const count = findMissing(data, month).items.length;
  if (!count) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/faltou?mes=${month}&ver=${month}&compra=${id}`)}
      className="mb-2 min-h-[52px] flex-row items-center justify-between gap-2 rounded-control border-2 border-dashed border-missing bg-missing-soft px-3.5 py-2">
      <Text className="flex-1 text-body text-ink">
        <Text className="font-bold text-missing">{plural(count, 'coisa do costume', 'coisas do costume')}</Text>
        {finished
          ? count === 1 ? ' ficou de fora' : ' ficaram de fora'
          : count === 1 ? ' ainda não entrou' : ' ainda não entraram'}
      </Text>
      <Icon name="chevron-right" size={18} />
    </Pressable>
  );
}
