import { addItems, addPurchase, createItem, removeItem } from '../domain/data';
import type { ItemDraft, Purchase } from '../domain/types';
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

  return { add, notice, show };
}
