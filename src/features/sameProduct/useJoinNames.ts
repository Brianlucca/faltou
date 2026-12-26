import { useState } from 'react';

import { joinPair, separateName } from '@/domain/equivalence';
import type { ProductName } from '@/domain/prices';
import type { Choice } from '@/domain/similar';
import type { Data } from '@/domain/types';
import { useUndo } from '@/shared/hooks/useUndo';

import { useSamePicker } from './SamePickerSheet';
import { useChangePairs } from './useAnswer';

export function useJoinNames(name: string, key: string, choices: Choice[]) {
  const [picking, setPicking] = useState(false);
  const changePairs = useChangePairs();
  const { notice, show } = useUndo();

  const save = async (done: string, change: (current: Data) => Data) => {
    try {
      const { message, undo } = await changePairs(done, change);
      show(message, undo);
    } catch {
      show('Não consegui salvar no aparelho', async () => undefined);
    }
  };
  const back = () => setPicking(false);
  const separate = (other: ProductName) => save('Separados', (current) => separateName(current, other.key));
  const join = (other: Choice) => {
    back();
    return save('Juntei os dois', (current) => joinPair(current, key, other.key));
  };

  const picker = useSamePicker({ name, choices, onPick: join, onClose: back, back: true });
  const pick = () => {
    picker.reset();
    setPicking(true);
  };

  return { picking, pick, back, picker, separate, notice };
}
