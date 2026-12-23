import { useState } from 'react';
import { Text } from 'react-native';

import { reopenPurchase } from '../domain/data';
import { useData } from '../storage/useData';
import { Button } from './Button';
import { plural } from './format';
import { PriceTag } from './PriceTag';

export function FinishedFooter({ id, count, cents }: { id: string; count: number; cents: number }) {
  const { update } = useData();
  const [failed, setFailed] = useState(false);
  const reopen = () => update((data) => reopenPurchase(data, id)).catch(() => setFailed(true));

  return (
    <>
      {failed && <Text className="text-caption text-missing">Não consegui salvar no aparelho. Tente de novo.</Text>}
      <PriceTag caption={`${plural(count, 'item', 'itens')} · fechada`} cents={cents} />
      <Button label="Reabrir compra" variant="ghost" onPress={reopen} />
    </>
  );
}
