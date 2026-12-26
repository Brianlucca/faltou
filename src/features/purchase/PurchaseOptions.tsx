import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  hidePurchase,
  isFinished,
  purchaseName,
  removePurchase,
  renamePurchase,
  reopenPurchase,
  restorePurchase,
  setBudget,
  unhidePurchase,
} from '@/domain/data';
import { formatCents, totalCents } from '@/domain/money';
import { monthName } from '@/domain/month';
import { purchaseText } from '@/domain/share';
import type { Purchase } from '@/domain/types';
import { useAuth } from '@/services/auth';
import { shareText } from '@/services/share';
import { useData } from '@/storage/useData';
import { AmountSheet } from './AmountSheet';
import { budgetText, leftoverText } from './amountText';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { Field } from '@/shared/ui/Field';
import { plural } from '@/shared/lib/format';
import { showHomeUndo } from '@/shared/hooks/homeUndo';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';

type Step = 'menu' | 'budget' | 'confirm';

type Props = { purchase: Purchase; onClose: () => void };

export function PurchaseOptions({ purchase, onClose }: Props) {
  const { update } = useData();
  const { user } = useAuth();
  const [name, setName] = useState(purchase.name ?? '');
  const [step, setStep] = useState<Step>('menu');
  const [error, setError] = useState<string | null>(null);
  const { id, items, month } = purchase;

  const rename = async () => {
    try {
      await update((data) => renamePurchase(data, id, name));
      onClose();
    } catch {
      setError('Não consegui salvar no aparelho. Tente de novo.');
    }
  };
  const remove = async (everywhere: boolean) => {
    const drop = everywhere ? removePurchase : hidePurchase;
    const undo = everywhere ? restorePurchase : unhidePurchase;
    try {
      await update((data) => drop(data, id));
      showHomeUndo(`${purchaseName(purchase)} excluída`, () => update((data) => undo(data, purchase)));
    } catch {
      setError('Não consegui excluir. Nada foi apagado.');
      setStep('menu');
    }
  };
  const reopen = () =>
    update((data) => reopenPurchase(data, id))
      .then(onClose)
      .catch(() => setError('Não consegui salvar no aparelho. Tente de novo.'));
  const share = () => shareText(purchaseText(purchase)).catch(() => setError('Não consegui compartilhar aqui.'));

  if (step === 'confirm') {
    return (
      <Dialog
        title={`Excluir ${purchaseName(purchase)}?`}
        message={`${plural(items.length, 'item', 'itens')} (${formatCents(totalCents(items))}) da compra de ${monthName(month)}. As outras compras ficam.${user ? ' De onde excluir?' : ''}`}
        onClose={() => setStep('menu')}>
        {user ? (
          <>
            <Button label="Só deste celular" icon="trash-2" variant="danger" onPress={() => remove(false)} />
            <Button label="Do celular e da nuvem" icon="trash-2" variant="destroy" onPress={() => remove(true)} />
          </>
        ) : (
          <Button label="Excluir compra" icon="trash-2" variant="destroy" onPress={() => remove(false)} />
        )}
        <Button label="Cancelar" variant="ghost" onPress={() => setStep('menu')} />
      </Dialog>
    );
  }

  if (step === 'budget') {
    return (
      <AmountSheet
        title="Orçamento"
        label="Quero gastar até"
        note="Eu aviso quanto ainda sobra, ou quanto passou."
        initial={purchase.budget?.cents ?? null}
        onSave={(cents) => update((data) => setBudget(data, id, cents))}
        onClose={() => setStep('menu')}
      />
    );
  }

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        Opções da compra
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );

  return (
    <Sheet onClose={onClose} header={header}>
      <Field
        label="Nome do mercado (opcional)"
        value={name}
        onChangeText={setName}
        placeholder="Ex.: mercado do bairro"
        maxLength={40}
        returnKeyType="done"
      />
      {error && <Text className="text-caption text-missing">{error}</Text>}
      <Button label="Salvar nome" onPress={rename} />
      <Button label={(isFinished(purchase) && leftoverText(purchase)) || budgetText(purchase)} icon="target" variant="ghost" onPress={() => setStep('budget')} />
      {items.length > 0 && <Button label="Compartilhar resumo" icon="share-2" variant="ghost" onPress={share} />}
      {isFinished(purchase) && <Button label="Reabrir compra" icon="rotate-ccw" variant="ghost" onPress={reopen} />}
      <Button label="Excluir compra" icon="trash-2" variant="danger" onPress={() => setStep('confirm')} />
    </Sheet>
  );
}
