import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AmountSheet } from '@/features/purchase/AmountSheet';
import { budgetText } from '@/features/purchase/amountText';
import { Button } from '@/shared/ui/Button';
import { DataGate } from '@/shared/ui/DataGate';
import { Dialog } from '@/shared/ui/Dialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { FinishedFooter } from '@/features/purchase/FinishedFooter';
import { listNames, monthTitle, plural, shortDate } from '@/shared/lib/format';
import { Header } from '@/shared/ui/Header';
import { useHomeUndo } from '@/shared/hooks/homeUndo';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { ItemRow } from '@/features/purchase/ItemRow';
import { MonthSheets, type SheetState } from '@/features/purchase/MonthSheets';
import { PendingList } from '@/features/purchase/PendingList';
import { PendingReceipt } from '@/features/receipt/PendingReceipt';
import { PriceTag } from '@/shared/ui/PriceTag';
import { PurchaseOptions } from '@/features/purchase/PurchaseOptions';
import { Screen } from '@/shared/ui/Screen';
import { SideAction } from '@/shared/ui/SideAction';
import { SwipeRow } from '@/shared/ui/SwipeRow';
import { Toast } from '@/shared/ui/Toast';
import { useItemActions } from '@/features/purchase/useItemActions';
import { usePendingReceipt } from '@/features/receipt/usePendingReceipt';
import { usePurchaseParam } from '@/features/purchase/usePurchaseParam';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { isFinished, purchaseName, setBudget } from '@/domain/data';
import { listEntries } from '@/domain/list';
import { findMissing } from '@/domain/missing';
import { totalCents, unpricedCount } from '@/domain/money';
import { monthKeyOf } from '@/domain/month';
import type { Data, MonthKey, Purchase } from '@/domain/types';
import { nudgeAt } from '@/domain/usual';
import { useKeepAwakeWhile } from '@/services/keepAwake';
import { useData } from '@/storage/useData';

const warned = new Set<string>();

export default function PurchaseRoute() {
  return <DataGate>{(data) => <PurchaseGate data={data} />}</DataGate>;
}

function PurchaseGate({ data }: { data: Data }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const purchase = usePurchaseParam(data);
  const found = purchase?.id;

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
  const [budgeting, setBudgeting] = useState(false);
  const actions = useItemActions(purchase.id);
  const swapUndo = useHomeUndo();
  const { update } = useData();
  const { id, month, items } = purchase;
  const finished = isFinished(purchase);
  const sheet: SheetState = finished ? null : (chosen ?? (adicionar ? { kind: 'add' } : null));
  const refresh = useRefresh();
  const [dismissed, setDismissed] = useState(() => warned.has(id));
  const focused = useIsFocused();
  const missing = finished || month !== monthKeyOf(new Date()) ? [] : findMissing(data, month).items;
  const due = missing.length > 0 && items.length >= nudgeAt(data, month);
  const shoppingNow = !finished && month === monthKeyOf(new Date());
  const pending = shoppingNow ? listEntries(data).filter((entry) => !entry.done) : [];
  const receipt = usePendingReceipt(id);
  const warning = focused && due && !sheet && !options && !budgeting && !dismissed;
  const dismissWarning = () => {
    warned.add(id);
    setDismissed(true);
  };
  const keepAwake = useKeepAwakeWhile(shoppingNow && focused);
  const noteTouch = () => {
    keepAwake();
    return false;
  };

  const changeSheet = (next: SheetState) => {
    if (adicionar) router.setParams({ adicionar: undefined });
    if (due && sheet?.kind === 'finish' && !next) dismissWarning();
    setSheet(next);
  };
  const openReceipt = () => router.push(`/cupom?id=${id}`);
  const unpriced = unpricedCount(items);
  const count = items.length ? plural(items.length, 'item', 'itens') : 'nenhum item';

  return (
    <View className="flex-1" onStartShouldSetResponderCapture={noteTouch}>
      <Screen
        header={
          <Header
            title={purchaseName(purchase)}
            subtitle={`${monthTitle(month)} ${month.slice(0, 4)}${finished ? ` · finalizada em ${shortDate(purchase.finished!.at)}` : ''}`}
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            right={
              <View className="flex-row gap-1">
                {!finished && (
                  <SideAction
                    icon="maximize"
                    label="Cupom"
                    accessibilityLabel="Ler QR do cupom fiscal"
                    onPress={openReceipt}
                    className="min-w-touch"
                    plain
                  />
                )}
                <IconButton name="more-horizontal" label="Opções da compra" onPress={() => setOptions(true)} />
              </View>
            }
          />
        }
        footer={
          finished ? (
            <>
              <Toast notice={swapUndo} />
              <FinishedFooter purchase={purchase} />
            </>
          ) : (
            <>
              {!sheet && <Toast notice={actions.notice ?? swapUndo} />}
              <PriceTag
                caption={unpriced ? `${count} · ${unpriced} sem preço` : count}
                cents={totalCents(items)}
                detail={budgetText(purchase)}
                hint="Mudar o orçamento"
                onPress={() => setBudgeting(true)}
              />
              <View className="flex-row gap-2.5">
                <Button label="Adicionar item" icon="plus" className="flex-1" onPress={() => changeSheet({ kind: 'add' })} />
                <SideAction
                  icon="camera"
                  label="Câmera"
                  accessibilityLabel="Ler etiqueta ou código de barras com a câmera"
                  onPress={() => changeSheet({ kind: 'scan' })}
                />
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
        {due && (
          <View className="px-4">
            <MissingBanner data={data} month={month} id={id} finished={false} />
          </View>
        )}
        {receipt.url && (
          <PendingReceipt
            finished={finished}
            onImport={() => router.push(`/cupom?id=${id}&retomar=1`)}
            onDiscard={receipt.discard}
          />
        )}
        <PendingList entries={pending} onPick={(name) => changeSheet({ kind: 'add', name })} />
        {items.length === 0 ? (
          <EmptyState
            icon="shopping-cart"
            title="Carrinho vazio"
            message="Adicione item por item, ou leia o QR do cupom depois de pagar."
            refreshControl={refresh}>
            {!finished && <Button label="Ler QR do cupom" icon="maximize" variant="ghost" className="self-stretch" onPress={openReceipt} />}
          </EmptyState>
        ) : (
          <ScrollView refreshControl={refresh} contentContainerClassName="px-4 pb-2">
            {finished && <FinishedNotice />}
            {finished && <MissingBanner data={data} month={month} id={id} finished />}
            <LayoutAnimationConfig skipEntering>
              {items.map((item) => (
                <SwipeRow key={item.id} onDelete={finished ? undefined : () => actions.remove(item, items.indexOf(item))}>
                  <ItemRow item={item} onPress={finished ? undefined : () => changeSheet({ kind: 'edit', item })} />
                </SwipeRow>
              ))}
            </LayoutAnimationConfig>
          </ScrollView>
        )}
        <MonthSheets
          data={data}
          purchase={purchase}
          state={sheet}
          onChange={changeSheet}
          actions={actions}
          reminder={due ? `Ainda falta do costume: ${listNames(missing.map((item) => item.name), 2)}` : undefined}
        />
        {warning && (
          <Dialog
            title="Não esqueceu nada?"
            message={`${plural(missing.length, 'coisa do costume ainda não entrou', 'coisas do costume ainda não entraram')}: ${listNames(missing.map((item) => item.name))}.`}
            onClose={dismissWarning}>
            <Button
              label="Ver o que falta"
              onPress={() => {
                dismissWarning();
                router.push(`/faltou?mes=${month}&ver=${month}&compra=${id}`);
              }}
            />
            <Button label="Continuar comprando" variant="ghost" onPress={dismissWarning} />
          </Dialog>
        )}
        {budgeting && (
          <AmountSheet
            title="Orçamento"
            label="Quero gastar até"
            note="Eu aviso quanto ainda sobra, ou quanto passou."
            initial={purchase.budget?.cents ?? null}
            onSave={(cents) => update((current) => setBudget(current, id, cents))}
            onClose={() => setBudgeting(false)}
          />
        )}
        {options && <PurchaseOptions purchase={purchase} onClose={() => setOptions(false)} />}
      </Screen>
    </View>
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
      <Text maxFontSizeMultiplier={1.4} className="flex-1 text-body text-ink">
        <Text className="font-bold text-missing">{plural(count, 'coisa do costume', 'coisas do costume')}</Text>
        {finished
          ? count === 1 ? ' ficou de fora' : ' ficaram de fora'
          : count === 1 ? ' ainda não entrou' : ' ainda não entraram'}
      </Text>
      <Icon name="chevron-right" size={18} />
    </Pressable>
  );
}
