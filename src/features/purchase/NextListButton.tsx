import { useState } from 'react';
import { Text } from 'react-native';

import { addNames, alreadyListed, changedEntries, revertList } from '@/domain/list';
import type { Data, Purchase } from '@/domain/types';
import { showHomeUndo } from '@/shared/hooks/homeUndo';
import { displayName } from '@/shared/lib/displayName';
import { Button } from '@/shared/ui/Button';
import { SmallButton } from '@/shared/ui/SmallButton';
import { useData } from '@/storage/useData';
import { addedText } from './nextListText';

type Props = { purchase: Purchase; compact?: boolean };

export function NextListButton({ purchase, compact }: Props) {
  const { update } = useData();
  const [message, setMessage] = useState<string | null>(null);

  const use = async () => {
    const names = purchase.items.map((item) => displayName(item.name));
    let undo: ((current: Data) => Data) | undefined;
    let added = 0;
    let skipped: string[] = [];
    try {
      await update((before) => {
        const after = addNames(before, names);
        added = changedEntries(before, after).length;
        skipped = alreadyListed(before, names);
        undo = (current) => revertList(current, before, after);
        return after;
      });
    } catch {
      return setMessage('Não consegui salvar no aparelho. Tente de novo.');
    }
    if (!added) return setMessage('Esses itens já estão na Lista.');
    setMessage(null);
    showHomeUndo(addedText(added, skipped), () => update(undo!));
  };

  return (
    <>
      {message && (
        <Text accessibilityLiveRegion="polite" className="text-caption text-muted">
          {message}
        </Text>
      )}
      {compact ? (
        <SmallButton label="Usar como lista do mês que vem" icon="edit-3" onPress={use} />
      ) : (
        <Button label="Usar como lista do mês que vem" icon="edit-3" onPress={use} />
      )}
    </>
  );
}
