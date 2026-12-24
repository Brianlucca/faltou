import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth } from '@/services/auth';
import { AlertBox } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Field } from '@/shared/ui/Field';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';

type Props = { onClose: () => void; onDeleted: () => void };

export function DeleteAccountSheet({ onClose, onDeleted }: Props) {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!password) return setError('Digite a senha para excluir a conta');
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não consegui excluir a conta');
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <View className="flex-row items-center justify-between gap-2">
      <Text accessibilityRole="header" className="flex-1 text-heading font-extrabold text-ink">
        Excluir conta?
      </Text>
      <IconButton name="x" label="Fechar" onPress={onClose} />
    </View>
  );
  const footer = (
    <>
      {error && <AlertBox title={error} />}
      <Button label={busy ? 'Excluindo…' : 'Excluir minha conta'} variant="destroy" disabled={busy} onPress={remove} />
      <Button label="Cancelar" variant="ghost" disabled={busy} onPress={onClose} />
    </>
  );

  return (
    <Sheet onClose={onClose} header={header} footer={footer}>
      <Text className="text-body text-ink">
        <Text className="font-bold">Apaga a conta e a cópia na nuvem</Text> (compras e lista). Não dá para desfazer.
      </Text>
      <Text className="text-body text-ink">
        <Text className="font-bold">Neste aparelho nada muda:</Text> suas compras continuam aqui.
      </Text>
      <Field
        label="Sua senha"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
      />
    </Sheet>
  );
}
