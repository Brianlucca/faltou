import { useState } from 'react';

import type { ItemDraft, Unit } from '../domain/types';

export const EMPTY_DRAFT: ItemDraft = { name: '', quantityMilli: 1000, unit: 'un', unitCents: null };

const SUBUNITS: Unit[] = ['g', 'mL'];

export function toDraft({ name, quantityMilli, unit, unitCents }: ItemDraft): ItemDraft {
  return { name, quantityMilli, unit, unitCents };
}

function withUnit(draft: ItemDraft, unit: Unit): ItemDraft {
  const sub = SUBUNITS.includes(unit);
  if (sub === SUBUNITS.includes(draft.unit)) return { ...draft, unit };
  return { ...draft, unit, quantityMilli: sub ? 500_000 : 1000 };
}

export function useItemDraft(initial: ItemDraft) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  return {
    draft,
    patch: (change: Partial<ItemDraft>) => setDraft((current) => ({ ...current, ...change })),
    setUnit: (unit: Unit) => setDraft((current) => withUnit(current, unit)),
    reset: (next: ItemDraft = EMPTY_DRAFT) => setDraft(toDraft(next)),
  };
}
