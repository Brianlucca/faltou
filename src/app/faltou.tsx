import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { Button } from '@/shared/ui/Button';
import { DataGate } from '@/shared/ui/DataGate';
import { Dialog } from '@/shared/ui/Dialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { monthTitle, shortMonth } from '@/shared/lib/format';
import { Header } from '@/shared/ui/Header';
import { ItemSheet } from '@/features/purchase/ItemSheet';
import { MissingRow } from '@/features/missing/MissingRow';
import { MISSING_HELP } from '@/features/missing/missingHelp';
import { TargetPicker } from '@/features/missing/TargetPicker';
import { HelpButton } from '@/shared/ui/HelpButton';
import { SamePickerSheet } from '@/features/sameProduct/SamePickerSheet';
import { SameProductSheet } from '@/features/sameProduct/SameProductSheet';
import { useChangePairs } from '@/features/sameProduct/useAnswer';
import { PriceTag } from '@/shared/ui/PriceTag';
import { Screen } from '@/shared/ui/Screen';
import { SwipeHint } from '@/shared/ui/SwipeHint';
import { SwipeRow } from '@/shared/ui/SwipeRow';
import { Segmented } from '@/shared/ui/Segmented';
import { Toast } from '@/shared/ui/Toast';
import { useItemActions } from '@/features/purchase/useItemActions';
import { useMonthParam } from '@/shared/hooks/useMonthParam';
import { useSwipeHint } from '@/shared/hooks/useSwipeHint';
import { addPurchase, createPurchase, isFinished, monthItems, openPurchase, purchaseName, purchasesOf } from '@/domain/data';
import { itemKeys, joinPair } from '@/domain/equivalence';
import { addNames, listEntries, revertList } from '@/domain/list';
import { findMissing, type MissingItem } from '@/domain/missing';
import { formatCents, lineCents, totalCents } from '@/domain/money';
import { monthName, previousMonth } from '@/domain/month';
import { sameChoices, similarBought, type Choice, type Suggestion } from '@/domain/similar';
import type { Data, MonthKey, Purchase } from '@/domain/types';
import { MISSING_SWIPE_HINT_KEY } from '@/storage/swipeHint';
import { useData } from '@/storage/useData';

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
  const [askedPair, setAsked] = useState<Suggestion | null>(null);
  const [joining, setJoining] = useState<MissingItem | null>(null);
  const changePairs = useChangePairs();
  const { dismissMissing, restoreMissing, update } = useData();
  const refresh = useRefresh();
  const hint = useSwipeHint(MISSING_SWIPE_HINT_KEY);
  const [chosen, setChosen] = useState<string | null>(null);
  const [first] = useState(() => createPurchase(month));
  const purchases = purchasesOf(data, month);
  const [reopenAsk, setReopenAsk] = useState<Purchase | null>(null);
  const asked = data.purchases[chosen ?? compra ?? ''];
  const receiver =
    chosen === first.id
      ? data.purchases[first.id]
      : asked?.month === month && (chosen !== null || !isFinished(asked))
        ? asked
        : openPurchase(data, month);
  const fresh = receiver ? undefined : first;
  const receiverId = receiver?.id ?? first.id;
  const receiverName = purchaseName(receiver ?? addPurchase(data, first).purchases[first.id]!);
  const reopening = isFinished(receiver);
  const actions = useItemActions(receiverId, fresh, reopening);
  const { items, monthsUsed } = useMemo(() => findMissing(data, target), [data, target]);
  const isCurrent = target === month;
  const back = () => (receiver ? router.dismissTo(`/compra?id=${receiver.id}`) : router.back());
  const noRecord = !isCurrent && !monthItems(data, target).length;
  const total = totalCents(monthItems(data, month));

  const skip = async (item: MissingItem) => {
    try {
      await dismissMissing(month, item.key);
      setFailed(false);
      actions.show(`${item.name}: fora deste mês`, () => restoreMissing(month, item.key));
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  };

  const entries = listEntries(data);
  const keys = itemKeys(data);
  const listed = new Set(entries.filter((entry) => !entry.done).map((entry) => keys.canon(entry.id)));
  const bought = new Set(monthItems(data, target).map((item) => keys.of(item.name)));
  const similar = useMemo(() => similarBought(data, target, items), [data, target, items]);
  const choicesFor = useMemo(() => sameChoices(data), [data]);
  const boughtFirst = ({ key }: MissingItem) =>
    choicesFor(key).sort((a, b) => Number(bought.has(keys.canon(b.key))) - Number(bought.has(keys.canon(a.key))));

  const putOnList = async (item: MissingItem) => {
    let undo: ((current: Data) => Data) | undefined;
    try {
      await update((before) => {
        const after = addNames(before, [item.name]);
        undo = (current) => revertList(current, before, after);
        return after;
      });
      setFailed(false);
      actions.show(`${item.name} na lista`, () => update(undo!));
    } catch {
      setFailed(true);
    }
  };

  const join = async (item: MissingItem, other: Choice) => {
    setJoining(null);
    try {
      const { message, undo } = await changePairs('Juntei os dois', (current) => joinPair(current, item.key, other.key));
      setFailed(false);
      actions.show(message, undo);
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
          right={<HelpButton title="Entenda o Faltou" topics={MISSING_HELP} />}
        />
      }
      footer={
        <>
          {!taking && <Toast notice={actions.notice} />}
          {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
          {empty ? (
            <Button label="Voltar à compra" onPress={back} />
          ) : (
            <PriceTag compact caption={`${monthName(month)} até agora`} cents={total} />
          )}
          {!empty && isCurrent && (
            <TargetPicker
              name={receiverName}
              reopening={reopening}
              fresh={Boolean(fresh)}
              options={[...purchases]
                .reverse()
                .map((purchase) => ({ id: purchase.id, label: purchaseName(purchase), finished: isFinished(purchase) }))}
              selected={receiver?.id}
              onPick={(id) => {
                const purchase = data.purchases[id];
                if (purchase && isFinished(purchase) && id !== receiver?.id) setReopenAsk(purchase);
                else setChosen(id);
              }}
              onNew={data.purchases[first.id] ? undefined : () => setChosen(first.id)}
            />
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
        <ScrollView refreshControl={refresh} contentContainerClassName="gap-2 px-4 pb-2">
          <View accessible className="flex-row flex-wrap items-baseline justify-between gap-x-3">
            <Text className="text-item font-extrabold text-missing">
              {items.length === 1 ? 'Falta 1 item' : `Faltam ${items.length} itens`}
            </Text>
            <Text className="text-caption tabular-nums text-muted">cerca de {formatCents(estimate)}</Text>
          </View>
          {isCurrent && hint.visible && (
            <SwipeHint
              text="Arraste: ← este mês não"
              label="Dica: arraste um item para a esquerda para deixar fora deste mês"
              onDismiss={hint.dismiss}
            />
          )}
          <View>
            <LayoutAnimationConfig skipEntering>
              {items.map((item, index) => {
                const match = similar.get(item.key);
                return (
                  <SwipeRow
                    key={item.key}
                    onDelete={isCurrent ? () => skip(item) : undefined}
                    deleteLabel="Este mês não"
                    deleteIcon="slash"
                    peek={isCurrent && !taking && index === 0 && hint.peek}
                    onPeeked={hint.onPeeked}>
                    <MissingRow
                      item={item}
                      months={monthsUsed.length}
                      listed={listed.has(item.key)}
                      onList={() => putOnList(item)}
                      onSkip={isCurrent ? () => skip(item) : undefined}
                      onTake={isCurrent ? () => setTaking(item) : undefined}
                      similar={match?.name}
                      onSimilar={() => match && setAsked(match.suggestion)}
                      onSame={choicesFor(item.key).length ? () => setJoining(item) : undefined}
                    />
                  </SwipeRow>
                );
              })}
            </LayoutAnimationConfig>
          </View>
        </ScrollView>
      )}
      {reopenAsk && (
        <Dialog
          title={`Reabrir ${purchaseName(reopenAsk)}?`}
          message="Está finalizada e reabre quando o item for adicionado. Depois, finalize de novo."
          onClose={() => setReopenAsk(null)}>
          <Button
            label="Reabrir e usar"
            onPress={() => {
              setChosen(reopenAsk.id);
              setReopenAsk(null);
            }}
          />
          <Button label="Cancelar" variant="ghost" onPress={() => setReopenAsk(null)} />
        </Dialog>
      )}
      {joining && (
        <SamePickerSheet
          name={joining.name}
          choices={boughtFirst(joining)}
          onPick={(other) => join(joining, other)}
          onClose={() => setJoining(null)}
        />
      )}
      {askedPair && (
        <SameProductSheet
          suggestions={[askedPair]}
          onClose={() => setAsked(null)}
          onAnswered={(change) => {
            setAsked(null);
            actions.show(change.message, change.undo);
          }}
        />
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
