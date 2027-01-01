import { useState } from 'react';

import { updateItem } from '@/domain/data';
import { totalCents } from '@/domain/money';
import type { Label } from '@/domain/parseLabel';
import type { Data, Item, ItemDraft, Purchase } from '@/domain/types';
import { rememberBarcode } from '@/services/barcode';
import { useData } from '@/storage/useData';
import { AisleCamera } from '@/features/scanner/AisleCamera';
import { FinishSheet } from './FinishSheet';
import { ItemSheet } from './ItemSheet';
import { LabelSheet } from './LabelSheet';
import { Sheet } from '@/shared/ui/Sheet';
import { EMPTY_DRAFT, toDraft } from './useItemDraft';
import type { useItemActions } from './useItemActions';

export type SheetState =
  | { kind: 'add'; code?: string; name?: string; entryId?: string }
  | { kind: 'scan'; entryId?: string }
  | { kind: 'label'; label: Label; photo: string; entryId?: string }
  | { kind: 'edit'; item: Item }
  | { kind: 'finish' }
  | null;

type Props = {
  data: Data;
  purchase: Purchase;
  state: SheetState;
  onChange: (state: SheetState) => void;
  actions: ReturnType<typeof useItemActions>;
  reminder?: string;
  onReminder?: () => void;
  onMissing: () => void;
};

export function MonthSheets({ data, purchase, state, onChange, actions, reminder, onReminder, onMissing }: Props) {
  const { update } = useData();
  const [failed, setFailed] = useState(false);
  const { id, items } = purchase;
  const close = () => {
    setFailed(false);
    onChange(null);
  };

  if (!state) return null;

  const leaveTo = (go: () => void) => () => {
    close();
    go();
  };

  if (state.kind === 'finish') {
    return <FinishSheet data={data} purchase={purchase} onClose={close} onMissing={leaveTo(onMissing)} />;
  }

  if (state.kind === 'scan') {
    return (
      <Sheet full onClose={close}>
        <AisleCamera
          onLabel={(label, photo) => onChange({ kind: 'label', label, photo, entryId: state.entryId })}
          onBarcode={(code, name) => onChange({ kind: 'add', code, name, entryId: state.entryId })}
          onType={() => onChange({ kind: 'add', entryId: state.entryId })}
          onClose={close}
        />
      </Sheet>
    );
  }

  if (state.kind === 'edit') {
    const { item } = state;
    const save = async (draft: ItemDraft) => {
      await update((current) => updateItem(current, id, { ...item, ...draft }));
      close();
    };
    const remove = async () => {
      const index = items.findIndex((current) => current.id === item.id);
      if (!(await actions.remove(item, index))) return setFailed(true);
      close();
    };
    return (
      <ItemSheet
        mode="edit"
        title="Editar item"
        purchaseId={id}
        note={failed ? 'Não consegui excluir. Tente de novo.' : undefined}
        data={data}
        total={totalCents(items)}
        initial={toDraft(item)}
        onSave={save}
        onDelete={remove}
        onClose={close}
      />
    );
  }

  if (state.kind === 'label') {
    const add = async (draft: ItemDraft) => {
      await actions.add(draft, state.entryId);
      close();
    };
    return (
      <LabelSheet
        key={state.photo}
        data={data}
        purchaseId={id}
        label={state.label}
        photo={state.photo}
        total={totalCents(items)}
        onSave={add}
        onRetake={() => onChange({ kind: 'scan', entryId: state.entryId })}
        onClose={close}
      />
    );
  }

  const { code, name, entryId } = state;
  const save = async (draft: ItemDraft) => {
    await actions.add(draft, entryId);
    if (code === undefined) {
      if (entryId) onChange({ kind: 'add' });
      return;
    }
    rememberBarcode(code, draft.name).catch(() => undefined);
    close();
  };
  const scanned = code !== undefined;

  return (
    <ItemSheet
      key={code ?? 'typed'}
      mode="add"
      purchaseId={id}
      keepOpen={!scanned}
      title={scanned ? 'Falta o preço' : undefined}
      note={scanned ? (name ? 'Código lido. Confira o nome:' : 'Código novo. Diga o nome uma vez.') : reminder}
      onNote={!scanned && onReminder ? leaveTo(onReminder) : undefined}
      data={data}
      initial={{ ...EMPTY_DRAFT, name: name ?? '' }}
      total={totalCents(items)}
      notice={actions.notice}
      onCamera={() => onChange({ kind: 'scan', entryId })}
      onSave={save}
      onClose={close}
    />
  );
}
