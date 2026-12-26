import { answerPair, revertPairs } from '@/domain/equivalence';
import type { Suggestion } from '@/domain/similar';
import type { Data } from '@/domain/types';
import { useData } from '@/storage/useData';

export type Change = { message: string; undo: () => Promise<void> };

export function useChangePairs() {
  const { update } = useData();

  return async (message: string, change: (data: Data) => Data): Promise<Change> => {
    let before: Data | undefined;
    let after: Data | undefined;
    await update((current) => {
      before = current;
      after = change(current);
      return after;
    });
    return { message, undo: () => update((current) => revertPairs(current, before!, after!)) };
  };
}

export function useAnswer() {
  const changePairs = useChangePairs();

  return ({ first, second }: Suggestion, same: boolean) =>
    changePairs(same ? 'Juntei os dois' : 'Marcados como diferentes', (current) =>
      answerPair(current, first.key, second.key, same),
    );
}
