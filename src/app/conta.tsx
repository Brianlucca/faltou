import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { AlertBox } from '../components/Alert';
import { Button } from '../components/Button';
import { DeleteAccountSheet } from '../components/DeleteAccountSheet';
import { Dialog } from '../components/Dialog';
import { Field } from '../components/Field';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import { SyncLine } from '../components/SyncLine';
import { useKeyboardVisible } from '../components/useKeyboardVisible';
import { useAuth, type User } from '../services/auth';
import { useSyncStatus } from '../services/syncStatus';

export default function Account() {
  const { configured, user, providers, signIn, signUp, signInWithGoogle, signOut } = useAuth();
  const { deletionPending } = useSyncStatus();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const keyboard = useKeyboardVisible();

  if (!configured) return <Redirect href="/" />;

  const run = async (action: () => Promise<unknown>) => {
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
          <Button label="Sair da conta" variant="ghost" disabled={busy} onPress={() => run(signOut)} />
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
          <SignedIn user={user} deletionPending={deletionPending} onDelete={() => setDeleting(true)} />
        ) : (
          <>
            {!keyboard && (
              <Text className="text-body text-muted">Entre para guardar uma cópia das compras na nuvem. O app funciona sem conta.</Text>
            )}
            {providers.includes('google') && (
              <>
                <Button label="Entrar com Google" icon="log-in" variant="ghost" disabled={busy} onPress={() => run(signInWithGoogle)} />
                <Text className="text-center text-caption text-muted">ou com e-mail</Text>
              </>
            )}
            <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="password" />
          </>
        )}
      </ScrollView>
      {deleting && user && (
        <DeleteAccountSheet
          user={user}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            setDeleting(false);
            setDeleted(true);
          }}
        />
      )}
      {deleted && (
        <Dialog
          title="Conta excluída"
          message="A cópia na nuvem foi apagada. Suas compras continuam neste aparelho."
          onClose={() => setDeleted(false)}>
          <Button label="Entendi" onPress={() => setDeleted(false)} />
        </Dialog>
      )}
    </Screen>
  );
}

function SignedIn({ user, deletionPending, onDelete }: { user: User; deletionPending: boolean; onDelete: () => void }) {
  return (
    <>
      {deletionPending && (
        <AlertBox
          title="A exclusão não terminou"
          message="Parte da cópia na nuvem pode já ter sido apagada. Toque em Excluir conta para terminar."
        />
      )}
      <View className="gap-2 rounded-card bg-surface p-4">
        <View>
          <Text className="text-caption text-muted">Conectado como</Text>
          <Text className="text-item font-semibold text-ink">{user.email}</Text>
        </View>
        <SyncLine />
        <Text className="text-caption text-muted">Ao sair, as compras continuam neste aparelho.</Text>
      </View>
      <Button label="Excluir conta" icon="user-x" variant="danger" className="mt-4" onPress={onDelete} />
    </>
  );
}
