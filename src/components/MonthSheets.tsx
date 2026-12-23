import { useState } from 'react';

import { removeItem, restoreItem, updateItem } from '../domain/data';
import { totalCents } from '../domain/money';
import type { Label } from '../domain/parseLabel';
import type { Data, Item, ItemDraft, Purchase } from '../domain/types';
import { rememberBarcode } from '../services/barcode';
import { useData } from '../storage/useData';
import { AisleCamera } from './AisleCamera';
import { FinishSheet } from './FinishSheet';
import { ItemSheet } from './ItemSheet';
import { LabelSheet } from './LabelSheet';
import { Sheet } from './Sheet';
import { EMPTY_DRAFT, toDraft } from './useItemDraft';
import type { useItemActions } from './useItemActions';

export type SheetState =
  | { kind: 'add'; code?: string; name?: string }
  | { kind: 'scan' }
  | { kind: 'label'; label: Label; photo: string }
  | { kind: 'edit'; item: Item }
  | { kind: 'finish' }
  | null;

type Props = {
  data: Data;
  purchase: Purchase;
  state: SheetState;
  onChange: (state: SheetState) => void;
  actions: ReturnType<typeof useItemActions>;
};

export function MonthSheets({ data, purchase, state, onChange, actions }: Props) {
  const { update } = useData();
  const [failed, setFailed] = useState(false);
  const { id, items } = purchase;
  const close = () => {
    setFailed(false);
    onChange(null);
  };

  if (!state) return null;

  if (state.kind === 'finish') return <FinishSheet data={data} purchase={purchase} onClose={close} />;

  if (state.kind === 'scan') {
    return (
      <Sheet full onClose={close}>
        <AisleCamera
          onLabel={(label, photo) => onChange({ kind: 'label', label, photo })}
          onBarcode={(code, name) => onChange({ kind: 'add', code, name })}
          onType={() => onChange({ kind: 'add' })}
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
      try {
        await update((current) => removeItem(current, id, item.id));
      } catch {
        return setFailed(true);
      }
      actions.show(`${item.name} excluído`, () => update((current) => restoreItem(current, id, item, index)));
      close();
    };
    return (
      <ItemSheet
        mode="edit"
        title="Editar item"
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
      await actions.add(draft);
      close();
    };
    return (
      <LabelSheet
        key={state.photo}
        data={data}
        label={state.label}
        photo={state.photo}
        total={totalCents(items)}
        onSave={add}
        onRetake={() => onChange({ kind: 'scan' })}
        onClose={close}
      />
    );
  }

  const { code, name } = state;
  const save = async (draft: ItemDraft) => {
    await actions.add(draft);
    if (code === undefined) return;
    rememberBarcode(code, draft.name).catch(() => undefined);
    close();
  };
  const scanned = code !== undefined;

  return (
    <ItemSheet
      key={code ?? 'typed'}
      mode="add"
      keepOpen={!scanned}
      title={scanned ? 'Falta o preço' : undefined}
      note={scanned ? (name ? 'Código lido. Confira o nome:' : 'Código novo. Diga o nome uma vez.') : undefined}
      data={data}
      initial={{ ...EMPTY_DRAFT, name: name ?? '' }}
      total={totalCents(items)}
      notice={actions.notice}
      onCamera={() => onChange({ kind: 'scan' })}
      onSave={save}
      onClose={close}
    />
  );
}
