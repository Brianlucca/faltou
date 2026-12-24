import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { addItems, addPurchase, createItem, createPurchase, emptyPurchase, isFinished, openPurchase, purchaseName, purchasesOf, reopenPurchase, replaceItems, undoReplace } from '@/domain/data';
import { formatCents, lineCents, totalCents } from '@/domain/money';
import { monthKeyOf, monthName, previousMonth } from '@/domain/month';
import type { Receipt } from '@/domain/parseReceipt';
import type { Data, ItemDraft, MonthKey, Purchase } from '@/domain/types';
import { useData } from '@/storage/useData';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { monthTitle, plural } from '@/shared/lib/format';
import { Header } from '@/shared/ui/Header';
import { showHomeUndo } from '@/shared/hooks/homeUndo';
import { Icon } from '@/shared/ui/Icon';
import { ItemSheet } from '@/features/purchase/ItemSheet';
import { Screen } from '@/shared/ui/Screen';
import { toDraft } from '@/features/purchase/useItemDraft';
import { ReplaceDialog } from './ReplaceDialog';
import { ReviewRow, type Row } from './ReviewRow';

export type ReviewDraft = { rows: Row[]; month: MonthKey; purchaseId: string | null };

function defaultTarget(data: Data, month: MonthKey): string | null {
  return openPurchase(data, month)?.id ?? null;
}

export function newReview(data: Data, receipt: Receipt, month: MonthKey, current?: Purchase): ReviewDraft {
  const rows = receipt.items.map((item) => ({
    ...toDraft(item),
    doubtful: item.doubtful,
    checked: true,
    printedCents: item.totalCents,
  }));
  const target = receipt.month ?? month;
  const keep = current && current.month === target && !isFinished(current);
  return { rows, month: target, purchaseId: keep ? current.id : defaultTarget(data, target) };
}

type Props = {
  data: Data;
  receipt: Receipt;
  month: MonthKey;
  purchaseId?: string;
  draft: ReviewDraft;
  onDraft: Dispatch<SetStateAction<ReviewDraft>>;
  onSaved: (purchaseId: string) => void;
  onBack: () => void;
};

export function ReviewStep({ data, receipt, month, purchaseId, draft: { rows, month: target, purchaseId: chosen }, onDraft, onSaved, onBack }: Props) {
  const { update } = useData();
  const [editing, setEditing] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const saving = useRef(false);
  const checked = rows.filter((row) => row.checked);
  const selected = chosen === null ? undefined : data.purchases[chosen];
  const locked = isFinished(selected);
  const reopen = () => update((current) => reopenPurchase(current, chosen!)).catch(() => setFailed(true));
  const today = monthKeyOf(new Date());
  const months = [...new Set([receipt.month ?? month, month, today, previousMonth(today)])];

  const change = (index: number, patch: Partial<Row>) =>
    onDraft((current) => ({ ...current, rows: current.rows.map((row, i) => (i === index ? { ...row, ...patch } : row)) }));
  const setTarget = (next: MonthKey) => {
    const asked = purchaseId ? data.purchases[purchaseId] : undefined;
    const id = asked?.month === next ? asked.id : defaultTarget(data, next);
    onDraft((current) => ({ ...current, month: next, purchaseId: id }));
  };
  const choose = (id: string | null) => onDraft((current) => ({ ...current, purchaseId: id }));

  const save = async (replace = false) => {
    setAsking(false);
    if (saving.current) return;
    saving.current = true;
    const items = checked.map((row) => createItem(toDraft(row)));
    const reused = selected ?? emptyPurchase(data, target);
    const created = reused ? null : createPurchase(target);
    const id = reused?.id ?? created!.id;
    try {
      await update((current) => {
        const next = created ? addPurchase(current, created) : current;
        return replace ? replaceItems(next, id, items) : addItems(next, id, items);
      });
      if (replace) offerUndo(id, reused!, items.map((item) => item.id));
      onSaved(id);
    } catch {
      saving.current = false;
      setFailed(true);
    }
  };

  const offerUndo = (id: string, before: Purchase, imported: string[]) =>
    showHomeUndo('Itens trocados pelos do cupom', () => update((current) => undoReplace(current, id, before.items, imported)));
  const confirm = () => (selected?.items.length ? setAsking(true) : save());

  const correct = async (draft: ItemDraft) => {
    change(editing!, { ...draft, doubtful: false, printedCents: null });
    setEditing(null);
  };

  return (
    <Screen
      solidFooter
      header={<Header title="Revisar itens" subtitle={`cupom → ${monthTitle(target)}`} onBack={onBack} />}
      footer={
        <>
          <SumCheck rows={checked} expected={receipt.totalCents} />
          {failed && <AlertBox title="Não consegui salvar no aparelho" message="Os itens continuam aqui. Tente de novo." />}
          {locked ? (
            <>
              <Text className="text-caption text-ink">
                {purchaseName(selected!)} de {monthName(target)} está finalizada. Reabra para adicionar, ou escolha outra compra.
              </Text>
              <Button label={`Reabrir ${purchaseName(selected!)}`} onPress={reopen} />
            </>
          ) : (
            <Button
              label={`Adicionar ${plural(checked.length, 'item', 'itens')} · ${formatCents(totalCents(checked))}`}
              disabled={!checked.length}
              onPress={confirm}
            />
          )}
        </>
      }>
      <ScrollView contentContainerClassName="px-4 pb-4">
        <Text className="mb-3 text-body text-ink">Algo veio errado? Toque no item (no lápis) para corrigir. Nada é somado antes de você confirmar.</Text>
        <View className="mb-2 flex-row flex-wrap gap-2">
          {months.map((key) => (
            <Chip key={key} label={`${monthTitle(key)} ${key.slice(0, 4)}`} selected={key === target} onPress={() => setTarget(key)} />
          ))}
        </View>
        <View className="mb-2 flex-row flex-wrap gap-2">
          {purchasesOf(data, target).map((purchase) => (
            <Chip key={purchase.id} label={purchaseName(purchase)} selected={purchase.id === chosen} onPress={() => choose(purchase.id)} />
          ))}
          <Chip label="Nova compra" selected={!selected} onPress={() => choose(null)} />
        </View>
        {rows.map((row, index) => (
          <ReviewRow
            key={index}
            row={row}
            onToggle={() => change(index, { checked: !row.checked })}
            onEdit={() => setEditing(index)}
          />
        ))}
      </ScrollView>
      {asking && selected && (
        <ReplaceDialog
          purchase={selected}
          incoming={checked}
          onReplace={() => save(true)}
          onAdd={() => save()}
          onClose={() => setAsking(false)}
        />
      )}
      {editing !== null && (
        <ItemSheet
          mode="edit"
          title="Corrigir linha"
          data={data}
          initial={rows[editing]}
          onSave={correct}
          onClose={() => setEditing(null)}
        />
      )}
    </Screen>
  );
}

function SumCheck({ rows, expected }: { rows: Row[]; expected: number | null }) {
  const sum = rows.reduce((total, row) => total + (row.printedCents ?? lineCents(row)), 0);
  const read = `${plural(rows.length, 'item marcado soma', 'itens marcados somam')} ${formatCents(sum)}`;

  if (expected === null) {
    return <Text className="text-caption text-muted">{read}. Não achei o total do cupom: confira.</Text>;
  }
  const difference = Math.abs(expected - sum);
  if (difference) {
    return (
      <Text className="text-caption font-semibold text-missing">
        {read}. Diferença de {formatCents(difference)} para o total do cupom.
      </Text>
    );
  }
  return (
    <View className="flex-row items-center gap-2">
      <Icon name="check" tone="ok" />
      <Text className="flex-1 text-caption font-semibold text-ok">{read}, igual ao cupom</Text>
    </View>
  );
}
