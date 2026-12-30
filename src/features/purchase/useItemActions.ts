import { addItems, addPurchase, createItem, removeItem, reopenPurchase, restoreItem, setFinished } from '@/domain/data';
import { tickedBy, tickEntry } from '@/domain/list';
import type { Item, ItemDraft, Purchase } from '@/domain/types';
import { displayName } from '@/shared/lib/displayName';
import { useData } from '@/storage/useData';
import { useUndo } from '@/shared/hooks/useUndo';

export function useItemActions(purchaseId: string, fresh?: Omit<Purchase, 'number'>, reopen = false) {
  const { update } = useData();
  const { notice, show } = useUndo();

  const add = async (draft: ItemDraft, entryId?: string) => {
    const item = createItem(draft);
    await update((data) => {
      const base = fresh ? addPurchase(data, fresh) : data;
      const added = addItems(reopen ? reopenPurchase(base, purchaseId) : base, purchaseId, [item]);
      return entryId ? tickEntry(added, entryId, item.id) : added;
    });
    show(`${displayName(item.name)} adicionado`, () =>
      update((data) => {
        const removed = removeItem(data, purchaseId, item.id);
        return reopen ? setFinished(removed, purchaseId, true) : removed;
      }),
    );
  };

  const remove = async (item: Item, index: number) => {
    let ticked: string[] = [];
    try {
      await update((data) => {
        ticked = tickedBy(data, item.id);
        return removeItem(data, purchaseId, item.id);
      });
    } catch {
      return false;
    }
    show(`${displayName(item.name)} excluído`, () => update((data) => restoreItem(data, purchaseId, item, index, ticked)));
    return true;
  };

  return { add, remove, notice, show };
}
