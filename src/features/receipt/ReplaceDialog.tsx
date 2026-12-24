import { purchaseName } from '@/domain/data';
import { formatCents, totalCents } from '@/domain/money';
import type { Purchase } from '@/domain/types';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { plural } from '@/shared/lib/format';
import type { Row } from './ReviewRow';

type Props = {
  purchase: Purchase;
  incoming: Row[];
  onReplace: () => void;
  onAdd: () => void;
  onClose: () => void;
};

export function ReplaceDialog({ purchase, incoming, onReplace, onAdd, onClose }: Props) {
  const noted = plural(purchase.items.length, 'item anotado', 'itens anotados');
  const message =
    `${purchaseName(purchase)} já tem ${noted} (${formatCents(totalCents(purchase.items))}). ` +
    `Ao trocar, ${purchase.items.length === 1 ? 'ele sai' : 'eles saem'} e ${incoming.length === 1 ? 'fica' : 'ficam'} ${plural(incoming.length, 'item', 'itens')} do cupom (${formatCents(totalCents(incoming))}).`;

  return (
    <Dialog title="Está tudo certo?" message={message} onClose={onClose}>
      <Button label="Trocar pelo cupom" onPress={onReplace} />
      <Button label="Somar aos que já tenho" variant="ghost" onPress={onAdd} />
      <Button label="Voltar e corrigir" variant="ghost" onPress={onClose} />
    </Dialog>
  );
}
