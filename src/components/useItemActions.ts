import { addItems, addPurchase, createItem, removeItem, restoreItem } from '../domain/data';
import type { Item, ItemDraft, Purchase } from '../domain/types';
import { useData } from '../storage/useData';
import { useUndo } from './useUndo';

/** `fresh` é a compra ainda não salva: nasce junto com o primeiro item. */
export function useItemActions(purchaseId: string, fresh?: Omit<Purchase, 'number'>) {
  const { update } = useData();
  const { notice, show } = useUndo();

  const add = async (draft: ItemDraft) => {
    const item = createItem(draft);
    await update((data) => addItems(fresh ? addPurchase(data, fresh) : data, purchaseId, [item]));
    show(`${item.name} adicionado`, () => update((data) => removeItem(data, purchaseId, item.id)));
  };

  /** `false` se não salvou: nada foi apagado. */
  const remove = async (item: Item, index: number) => {
    try {
      await update((data) => removeItem(data, purchaseId, item.id));
    } catch {
      return false;
    }
    show(`${item.name} excluído`, () => update((data) => restoreItem(data, purchaseId, item, index)));
    return true;
  };

  return { add, remove, notice, show };
}
