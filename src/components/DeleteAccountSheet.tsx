import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth, type User } from '../services/auth';
import { AlertBox } from './Alert';
import { Button } from './Button';
import { Field } from './Field';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

type Props = { user: User; onClose: () => void; onDeleted: () => void };

export function DeleteAccountSheet({ user, onClose, onDeleted }: Props) {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const usesPassword = user.methods.includes('password');
  const usesGoogle = user.methods.includes('google');

  const remove = async () => {
    if (usesPassword && !usesGoogle && !password) return setError('Digite a senha para excluir a conta');
    setBusy(true);
    setError(null);
    try {
      if (await deleteAccount(password || undefined)) onDeleted();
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
      {usesPassword ? (
        <>
          <Field
            label="Sua senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password"
          />
          {usesGoogle && <Text className="text-caption text-muted">Ou deixe em branco para confirmar com o Google.</Text>}
        </>
      ) : (
        <Text className="text-caption text-muted">O Google vai pedir para você confirmar quem é.</Text>
      )}
    </Sheet>
  );
}
