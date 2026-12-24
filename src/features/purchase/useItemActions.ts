import { addItems, addPurchase, createItem, removeItem, restoreItem } from '@/domain/data';
import type { Item, ItemDraft, Purchase } from '@/domain/types';
import { useData } from '@/storage/useData';
import { useUndo } from '@/shared/hooks/useUndo';

export function useItemActions(purchaseId: string, fresh?: Omit<Purchase, 'number'>) {
  const { update } = useData();
  const { notice, show } = useUndo();

  const add = async (draft: ItemDraft) => {
    const item = createItem(draft);
    await update((data) => addItems(fresh ? addPurchase(data, fresh) : data, purchaseId, [item]));
    show(`${item.name} adicionado`, () => update((data) => removeItem(data, purchaseId, item.id)));
  };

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
