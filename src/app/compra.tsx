import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AmountSheet } from '@/features/purchase/AmountSheet';
import { budgetText } from '@/features/purchase/amountText';
import { Button } from '@/shared/ui/Button';
import { DataGate } from '@/shared/ui/DataGate';
import { EmptyState } from '@/shared/ui/EmptyState';
import { FinishedFooter } from '@/features/purchase/FinishedFooter';
import { listNames, monthTitle, plural, shortDate } from '@/shared/lib/format';
import { displayName } from '@/shared/lib/displayName';
import { Header } from '@/shared/ui/Header';
import { useHomeUndo } from '@/shared/hooks/homeUndo';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { ItemRow } from '@/features/purchase/ItemRow';
import { MarketSheet } from '@/features/purchase/MarketSheet';
import { MonthSheets, type SheetState } from '@/features/purchase/MonthSheets';
import { PendingList } from '@/features/purchase/PendingList';
import { PendingReceipt } from '@/features/receipt/PendingReceipt';
import { PriceTag } from '@/shared/ui/PriceTag';
import { PurchaseOptions } from '@/features/purchase/PurchaseOptions';
import { Screen } from '@/shared/ui/Screen';
import { SideAction } from '@/shared/ui/SideAction';
import { SwipeHint } from '@/shared/ui/SwipeHint';
import { SwipeRow } from '@/shared/ui/SwipeRow';
import { Toast } from '@/shared/ui/Toast';
import { useItemActions } from '@/features/purchase/useItemActions';
import { usePendingReceipt } from '@/features/receipt/usePendingReceipt';
import { usePurchaseParam } from '@/features/purchase/usePurchaseParam';
import { useRefresh } from '@/shared/hooks/useRefresh';
import { useSwipeHint } from '@/shared/hooks/useSwipeHint';
import { isFinished, purchaseName, setBudget } from '@/domain/data';
import { itemKeys } from '@/domain/equivalence';
import { listEntries } from '@/domain/list';
import { findMissing } from '@/domain/missing';
import { cheaperByItem, priceChanges } from '@/domain/prices';
import { totalCents, unpricedCount } from '@/domain/money';
import { monthKeyOf } from '@/domain/month';
import { similarBought } from '@/domain/similar';
import { MissingBanner } from '@/features/missing/MissingBanner';
import { similarHint } from '@/features/missing/similarText';
import type { Data, Purchase } from '@/domain/types';
import { nudgeDue } from '@/domain/usual';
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
  const [options, setOptions] = useState<'menu' | 'market' | null>(null);
  const [budgeting, setBudgeting] = useState(false);
  const actions = useItemActions(purchase.id);
  const swapUndo = useHomeUndo();
  const { update } = useData();
  const { id, month, items } = purchase;
  const finished = isFinished(purchase);
  const requested: SheetState = chosen ?? (adicionar ? { kind: 'add' } : null);
  const sheet = finished && requested?.kind !== 'finish' ? null : requested;
  const refresh = useRefresh();
  const hint = useSwipeHint();
  const [dismissed, setDismissed] = useState(() => warned.has(id));
  const focused = useIsFocused();
  const checksMissing = finished || month === monthKeyOf(new Date());
  const missing = useMemo(() => (checksMissing ? findMissing(data, month).items : []), [data, month, checksMissing]);
  const matches = useMemo(() => (missing.length ? similarBought(data, month, missing) : null), [data, month, missing]);
  const similar = matches?.size ?? 0;
  const changes = useMemo(() => priceChanges(data, id), [data, id]);
  const cheaper = useMemo(() => cheaperByItem(data, id), [data, id]);
  const shoppingNow = !finished && month === monthKeyOf(new Date());
  const names = itemKeys(data);
  const inCart = new Set(items.map((item) => names.of(item.name)));
  const pending = shoppingNow ? listEntries(data).filter((entry) => !entry.done && !inCart.has(names.of(entry.name))) : [];
  const receipt = usePendingReceipt(id);
  const warning = !finished && !dismissed && nudgeDue(missing.length, items.length);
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
    setSheet(next);
  };
  const openMissing = () => {
    router.push(`/faltou?mes=${month}&ver=${month}&compra=${id}`);
  };
  const openReceipt = () => router.push(`/cupom?id=${id}`);
  const unpriced = unpricedCount(items);
  const subtitle = `${monthTitle(month)} ${month.slice(0, 4)}${finished ? ` · finalizada em ${shortDate(purchase.finished!.at)}` : ''}`;
  const count = items.length ? plural(items.length, 'item', 'itens') : 'nenhum item';

  return (
    <View className="flex-1" onStartShouldSetResponderCapture={noteTouch}>
      <Screen
        header={
          <Header
            title={purchaseName(purchase)}
            subtitle={purchase.name ? subtitle : undefined}
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            below={!purchase.name && <MarketPrompt subtitle={subtitle} onPress={() => setOptions('market')} />}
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
                <IconButton name="more-horizontal" label="Opções da compra" onPress={() => setOptions('menu')} />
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
        {warning && (
          <View className="px-4">
            <MissingBanner count={missing.length} similar={similar} onPress={openMissing} onDismiss={dismissWarning} />
          </View>
        )}
        {receipt.url && (
          <PendingReceipt
            finished={finished}
            onImport={() => router.push(`/cupom?id=${id}&retomar=1`)}
            onDiscard={receipt.discard}
          />
        )}
        <PendingList entries={pending} onPick={({ id, name }) => changeSheet({ kind: 'add', name, entryId: id })} />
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
            {finished && <MissingBanner count={missing.length} similar={similar} finished onPress={openMissing} />}
            {!finished && hint.visible && <SwipeHint onDismiss={hint.dismiss} />}
            <LayoutAnimationConfig skipEntering>
              {items.map((item, index) => {
                const remove = finished ? undefined : () => actions.remove(item, items.indexOf(item));
                const edit = finished ? undefined : () => changeSheet({ kind: 'edit', item });
                return (
                  <SwipeRow
                    key={item.id}
                    onDelete={remove}
                    onEdit={edit}
                    peek={!finished && !sheet && index === 0 && hint.peek}
                    onPeeked={hint.onPeeked}>
                    <ItemRow item={item} change={changes.get(item.id)} cheaper={cheaper.get(item.id)} onPress={edit} onDelete={remove} />
                  </SwipeRow>
                );
              })}
            </LayoutAnimationConfig>
          </ScrollView>
        )}
        <MonthSheets
          data={data}
          purchase={purchase}
          state={sheet}
          onChange={changeSheet}
          actions={actions}
          reminder={
            warning
              ? `Ainda falta do costume: ${listNames(missing.map((item) => displayName(item.name)), 2)}${matches?.size ? ` · ${similarHint(missing, matches)}` : ''}`
              : undefined
          }
          onReminder={similar ? openMissing : undefined}
          onMissing={openMissing}
        />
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
        {options === 'menu' && <PurchaseOptions purchase={purchase} onClose={() => setOptions(null)} />}
        {options === 'market' && <MarketSheet purchase={purchase} onClose={() => setOptions(null)} />}
      </Screen>
    </View>
  );
}

function MarketPrompt({ subtitle, onPress }: { subtitle: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-touch self-start pr-3 active:opacity-70">
      <Text className="text-caption text-muted">{subtitle}</Text>
      <View className="flex-row items-center gap-1.5">
        <Icon name="edit-2" tone="primary" size={14} />
        <Text className="text-caption font-bold text-primary">Qual mercado?</Text>
      </View>
    </Pressable>
  );
}

function FinishedNotice() {
  return (
    <View className="mb-2 flex-row items-center gap-3 rounded-control bg-surface px-3.5 py-2.5">
      <Icon name="check-circle" tone="ok" />
      <View className="flex-1">
        <Text className="text-body font-bold text-ink">Compra finalizada</Text>
        <Text className="text-caption text-muted">Para mudar algo, reabra no menu “…”.</Text>
      </View>
    </View>
  );
}
