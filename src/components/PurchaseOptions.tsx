import { useState } from 'react';
import { Text, View } from 'react-native';

import { isFinished, purchaseName, removePurchase, renamePurchase, restorePurchase, setBudget } from '../domain/data';
import { formatCents, totalCents } from '../domain/money';
import { monthName } from '../domain/month';
import { purchaseText } from '../domain/share';
import type { Purchase } from '../domain/types';
import { shareText } from '../services/share';
import { useData } from '../storage/useData';
import { AmountSheet } from './AmountSheet';
import { budgetText, leftoverText } from './amountText';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Field } from './Field';
import { plural } from './format';
import { showHomeUndo } from './homeUndo';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

type Step = 'menu' | 'budget' | 'confirm';

export function PurchaseOptions({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const { update } = useData();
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
  const remove = async () => {
    try {
      await update((data) => removePurchase(data, id));
      showHomeUndo(`${purchaseName(purchase)} excluída`, () => update((data) => restorePurchase(data, purchase)));
    } catch {
      setError('Não consegui excluir. Nada foi apagado.');
      setStep('menu');
    }
  };
  const share = () => shareText(purchaseText(purchase)).catch(() => setError('Não consegui compartilhar aqui.'));

  if (step === 'confirm') {
    return (
      <Dialog
        title={`Excluir ${purchaseName(purchase)}?`}
        message={`${plural(items.length, 'item', 'itens')} (${formatCents(totalCents(items))}) da compra de ${monthName(month)}. As outras compras ficam.`}
        onClose={() => setStep('menu')}>
        <Button label="Excluir compra" icon="trash-2" variant="destroy" onPress={remove} />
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
        label="Nome (opcional)"
        value={name}
        onChangeText={setName}
        placeholder={`Compra ${purchase.number}`}
        maxLength={40}
        returnKeyType="done"
      />
      {error && <Text className="text-caption text-missing">{error}</Text>}
      <Button label="Salvar nome" onPress={rename} />
      <Button label={(isFinished(purchase) && leftoverText(purchase)) || budgetText(purchase)} icon="target" variant="ghost" onPress={() => setStep('budget')} />
      {items.length > 0 && <Button label="Compartilhar resumo" icon="share-2" variant="ghost" onPress={share} />}
      <Button label="Excluir compra" icon="trash-2" variant="danger" onPress={() => setStep('confirm')} />
    </Sheet>
  );
}
