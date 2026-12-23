import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { AlertBox } from '../components/Alert';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import { useKeyboardVisible } from '../components/useKeyboardVisible';
import { useAuth } from '../services/auth';

export default function Account() {
  const { configured, user, signIn, signUp, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const keyboard = useKeyboardVisible();

  if (!configured) return <Redirect href="/" />;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setPassword('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Não consegui entrar agora');
    } finally {
      setBusy(false);
    }
  };
  const submit = (action: typeof signIn) => () => {
    if (!email.trim() || !password) return setError('Preencha e-mail e senha');
    run(() => action(email, password));
  };

  return (
    <Screen
      header={<Header title="Conta" onBack={() => router.back()} />}
      footer={
        user ? (
          <Button label="Sair" variant="ghost" disabled={busy} onPress={() => run(signOut)} />
        ) : (
          <>
            <Button label="Entrar" disabled={busy} onPress={submit(signIn)} />
            {!keyboard && <Button label="Criar conta" variant="ghost" disabled={busy} onPress={submit(signUp)} />}
          </>
        )
      }>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-4 pb-4">
        {error && (
          <AlertBox
            title={error}
            message={
              error === 'Cadastro desativado'
                ? 'Criar conta está desligado por enquanto. Suas compras ficam salvas no aparelho.'
                : undefined
            }
          />
        )}
        {user ? (
          <Text className="text-body text-ink">
            Você entrou como <Text className="font-bold">{user.email}</Text>. Suas compras são copiadas para a sua conta quando há internet.
          </Text>
        ) : (
          <>
            {!keyboard && (
              <Text className="text-body text-muted">Entre para guardar uma cópia das compras na nuvem. O app funciona sem conta.</Text>
            )}
            <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="password" />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
