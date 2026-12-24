import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { useRefresh } from '../components/useRefresh';
import { monthTitle, plural, shortMonth } from '../components/format';
import { Header } from '../components/Header';
import { ItemSheet } from '../components/ItemSheet';
import { MissingCard } from '../components/MissingCard';
import { PriceTag } from '../components/PriceTag';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { Toast } from '../components/Toast';
import { useItemActions } from '../components/useItemActions';
import { useMonthParam } from '../components/useMonthParam';
import { addPurchase, createPurchase, isFinished, monthItems, openPurchase, purchaseName, purchasesOf } from '../domain/data';
import { addEntry, listEntries, removeEntry, setEntryDone } from '../domain/list';
import { findMissing, type MissingItem } from '../domain/missing';
import { formatCents, lineCents, totalCents } from '../domain/money';
import { monthName, previousMonth } from '../domain/month';
import { itemKey } from '../domain/normalize';
import type { Data, MonthKey } from '../domain/types';
import { useData } from '../storage/useData';

export default function MissingRoute() {
  const month = useMonthParam();
  return <DataGate>{(data) => <MissingScreen data={data} month={month} />}</DataGate>;
}

function compared(months: MonthKey[]): string {
  const names = [...months].sort().map(shortMonth);
  const last = names.pop();
  return `comparado a ${names.length ? `${names.join(', ')} e ${last}` : last}`;
}

function MissingScreen({ data, month }: { data: Data; month: MonthKey }) {
  const { ver, compra } = useLocalSearchParams<{ ver?: string; compra?: string }>();
  const previous = previousMonth(month);
  const [target, setTarget] = useState<MonthKey>(ver === previous ? previous : month);
  const [taking, setTaking] = useState<MissingItem | null>(null);
  const [failed, setFailed] = useState(false);
  const { dismissMissing, restoreMissing, update } = useData();
  const refresh = useRefresh();
  const [chosen, setChosen] = useState<string | null>(null);
  const [first] = useState(() => createPurchase(month));
  const open = purchasesOf(data, month).filter((purchase) => !isFinished(purchase));
  const asked = data.purchases[chosen ?? compra ?? ''];
  const receiver =
    chosen === first.id
      ? data.purchases[first.id]
      : asked?.month === month && !isFinished(asked)
        ? asked
        : openPurchase(data, month);
  const fresh = receiver ? undefined : first;
  const receiverId = receiver?.id ?? first.id;
  const receiverName = purchaseName(receiver ?? addPurchase(data, first).purchases[first.id]!);
  const actions = useItemActions(receiverId, fresh);
  const { items, monthsUsed } = findMissing(data, target);
  const isCurrent = target === month;
  const back = () => (receiver ? router.dismissTo(`/compra?id=${receiver.id}`) : router.back());
  const noRecord = !isCurrent && !monthItems(data, target).length;
  const total = totalCents(monthItems(data, month));

  const skip = async (item: MissingItem) => {
    try {
      await dismissMissing(month, item.key);
      setFailed(false);
      actions.show(`${item.name}: fora deste mês`, () => restoreMissing(month, item.key));
    } catch {
      setFailed(true);
    }
  };

  const entries = listEntries(data);
  const listed = new Set(entries.filter((entry) => !entry.done).map((entry) => entry.id));

  const putOnList = async (item: MissingItem) => {
    const id = itemKey(item.name);
    const wasDone = entries.some((entry) => entry.id === id);
    try {
      await update((current) => addEntry(current, item.name));
      setFailed(false);
      actions.show(`${item.name} na lista`, () =>
        update((current) => (wasDone ? setEntryDone(current, id, true) : removeEntry(current, id))),
      );
    } catch {
      setFailed(true);
    }
  };

  const empty = noRecord
    ? { title: 'Sem registro', message: `Não há compra em ${monthName(target)}.` }
    : !monthsUsed.length
      ? { title: 'Ainda não sei seu costume', message: 'A partir do segundo mês eu aviso o que ficou de fora.' }
      : !items.length
        ? { title: 'Nada faltando', message: `O costume está todo em ${monthName(target)}.` }
        : null;
  const estimate = items.reduce((sum, item) => sum + lineCents(item), 0);

  return (
    <Screen
      header={
        <Header
          title="Faltou"
          subtitle={monthsUsed.length ? compared(monthsUsed) : undefined}
          onBack={() => router.back()}
        />
      }
      footer={
        <>
          {!taking && <Toast notice={actions.notice} />}
          {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
          {!empty && isCurrent && (
            <View className="gap-1.5">
              <Text className="text-caption text-muted">
                “Peguei” adiciona em {receiverName}
                {fresh ? ', uma compra nova' : ''}.{open.length > 0 ? ' Toque para trocar:' : ''}
              </Text>
              {open.length > 0 && (
                <View className="flex-row flex-wrap gap-2">
                  {open.map((purchase) => (
                    <Chip
                      key={purchase.id}
                      label={purchaseName(purchase)}
                      selected={purchase.id === receiver?.id}
                      onPress={() => setChosen(purchase.id)}
                    />
                  ))}
                  {!data.purchases[first.id] && (
                    <Chip label="Nova compra" selected={!receiver} onPress={() => setChosen(first.id)} />
                  )}
                </View>
              )}
            </View>
          )}
          {empty ? (
            <Button label="Voltar à compra" onPress={back} />
          ) : (
            <PriceTag caption={`${monthName(month)} até agora`} cents={total} />
          )}
        </>
      }>
      <View className="px-4 pb-3">
        <Segmented
          value={target}
          onChange={setTarget}
          options={[previous, month].map((key) => ({ value: key, label: monthTitle(key) }))}
        />
      </View>
      {empty ? (
        <EmptyState icon="check" title={empty.title} message={empty.message} refreshControl={refresh} />
      ) : (
        <ScrollView refreshControl={refresh} contentContainerClassName="gap-2.5 px-4 pb-2">
          <Text className="text-body text-ink">
            <Text className="font-bold text-missing">{plural(items.length, 'item', 'itens')}</Text> do costume{' '}
            {items.length === 1 ? 'não está' : 'não estão'} em {monthName(target)}. Juntos, cerca de{' '}
            <Text className="font-bold">{formatCents(estimate)}</Text>.
          </Text>
          {monthsUsed.length === 1 && (
            <Text className="text-caption text-muted">Só há um mês antes, então mostro tudo dele.</Text>
          )}
          {items.map((item) => (
            <MissingCard
              key={item.key}
              item={item}
              months={monthsUsed.length}
              listed={listed.has(itemKey(item.name))}
              onList={() => putOnList(item)}
              onSkip={isCurrent ? () => skip(item) : undefined}
              onTake={isCurrent ? () => setTaking(item) : undefined}
            />
          ))}
        </ScrollView>
      )}
      {taking && (
        <ItemSheet
          mode="add"
          purchaseId={receiverId}
          title={`Adicionar em ${receiverName}`}
          data={data}
          initial={taking}
          total={total}
          onClose={() => setTaking(null)}
          onSave={async (draft) => {
            await actions.add(draft);
            setTaking(null);
          }}
        />
      )}
    </Screen>
  );
}
